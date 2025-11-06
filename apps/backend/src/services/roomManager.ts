import Redlock from 'redlock';
import type { RedisClient } from '../lib/redis';
import { getRedisClient } from '../lib/redis';
import type {
  PlayerState,
  RoomStatePayload,
  RoomTimerState,
  RoomTimelineEvent,
} from '@fairpath/shared';

const SNAPSHOT_PREFIX = 'room:snapshot:';
const LOCK_PREFIX = 'room:lock:';
const DEFAULT_SNAPSHOT_TTL_SECONDS = Number(
  process.env.ROOM_SNAPSHOT_TTL_SEC ?? 60 * 60 * 6,
);
const DEFAULT_LOCK_TTL_SECONDS = Number(process.env.ROOM_LOCK_TTL_SEC ?? 5);
const DEFAULT_TIMELINE_LIMIT = Number(process.env.ROOM_TIMELINE_LIMIT ?? 100);

export interface RoomSnapshot {
  state: RoomStatePayload;
  version: number;
  persistedAt: string;
}

export interface RoomManagerOptions {
  redis?: RedisClient | null;
  snapshotTTLSeconds?: number;
  lockTTLSeconds?: number;
  timelineLimit?: number;
  maintenanceIntervalMs?: number;
}

type MemoryEntry = {
  snapshot: RoomSnapshot;
  expiresAt: number;
};

type TimerEntry = {
  id: string;
  roomId: string;
  timerId: string;
  expiresAt: number;
  startedAt: number;
  timeout: NodeJS.Timeout;
  callback: () => Promise<void> | void;
};

export class RoomManager {
  private readonly redis: RedisClient | null;

  private readonly redlock: Redlock | null;

  private readonly snapshotTTLSeconds: number;

  private readonly lockTTLms: number;

  private readonly timelineLimit: number;

  private readonly memoryStore = new Map<string, MemoryEntry>();

  private readonly localLocks = new Map<string, Promise<void>>();

  private readonly timers = new Map<string, Map<string, TimerEntry>>();

  private readonly timelineStore = new Map<string, RoomTimelineEvent[]>();

  private readonly maintenanceIntervalMs: number;

  private maintenanceTimer: NodeJS.Timeout | null = null;

  private readonly spectators = new Map<string, Map<string, PlayerState>>();

  constructor(options: RoomManagerOptions = {}) {
    this.redis = options.redis ?? getRedisClient();
    this.snapshotTTLSeconds =
      options.snapshotTTLSeconds ?? DEFAULT_SNAPSHOT_TTL_SECONDS;
    this.lockTTLms =
      (options.lockTTLSeconds ?? DEFAULT_LOCK_TTL_SECONDS) * 1000;
    this.timelineLimit = options.timelineLimit ?? DEFAULT_TIMELINE_LIMIT;
    this.maintenanceIntervalMs = options.maintenanceIntervalMs ?? 60_000;
    this.redlock = this.redis
      ? new Redlock([this.redis], {
          retryCount: 3,
          retryDelay: 75,
          retryJitter: 25,
        })
      : null;

    if (this.maintenanceIntervalMs > 0) {
      this.maintenanceTimer = setInterval(() => {
        try {
          this.pruneInactiveRooms();
        } catch (error) {
          if (process.env.NODE_ENV !== 'production') {
            console.error('[roomManager] maintenance cycle failed', error);
          }
        }
      }, this.maintenanceIntervalMs);
      if (typeof this.maintenanceTimer.unref === 'function') {
        this.maintenanceTimer.unref();
      }
    }
  }

  async getSnapshot(roomId: string): Promise<RoomSnapshot | null> {
    const now = Date.now();
    const memoryEntry = this.memoryStore.get(roomId);
    if (memoryEntry && memoryEntry.expiresAt > now) {
      return memoryEntry.snapshot;
    }

    if (memoryEntry && memoryEntry.expiresAt <= now) {
      this.memoryStore.delete(roomId);
    }

    if (!this.redis) {
      return memoryEntry?.snapshot ?? null;
    }

    const raw = await this.redis.get(this.snapshotKey(roomId));
    if (!raw) {
      return memoryEntry?.snapshot ?? null;
    }

    try {
      const snapshot = JSON.parse(raw) as RoomSnapshot;
      const preparedSnapshot = this.prepareSnapshot(roomId, snapshot);
      this.cacheInMemory(roomId, preparedSnapshot, this.snapshotTTLSeconds);
      return preparedSnapshot;
    } catch (error) {
      if (process.env.NODE_ENV !== 'production') {
        console.error(
          `[roomManager] failed to parse snapshot for ${roomId}`,
          error,
        );
      }
      return memoryEntry?.snapshot ?? null;
    }
  }

  async ensureSnapshot(
    roomId: string,
    initializer: () => Promise<RoomStatePayload>,
  ): Promise<RoomSnapshot> {
    return this.withLock(roomId, async () => {
      const existing = await this.getSnapshot(roomId);
      if (existing) {
        return existing;
      }
      const state = await initializer();
      return this.saveSnapshot(roomId, state, { baseVersion: 0 });
    });
  }

  async saveSnapshot(
    roomId: string,
    state: RoomStatePayload,
    options: { baseVersion?: number; ttlSeconds?: number } = {},
  ): Promise<RoomSnapshot> {
    const ttlSeconds = options.ttlSeconds ?? this.snapshotTTLSeconds;
    const persistedAt = new Date().toISOString();
    const baseVersion =
      options.baseVersion ?? (await this.getSnapshot(roomId))?.version ?? 0;
    const preparedState = this.prepareState(roomId, state);
    const snapshot: RoomSnapshot = {
      state: preparedState,
      version: baseVersion + 1,
      persistedAt,
    };

    this.cacheInMemory(roomId, snapshot, ttlSeconds);

    if (this.redis) {
      await this.redis.set(
        this.snapshotKey(roomId),
        JSON.stringify(snapshot),
        'EX',
        ttlSeconds,
      );
    }

    return snapshot;
  }

  async deleteSnapshot(roomId: string): Promise<void> {
    this.memoryStore.delete(roomId);
    this.timelineStore.delete(roomId);
    this.spectators.delete(roomId);
    if (this.redis) {
      await this.redis.del(this.snapshotKey(roomId));
    }
    this.clearAllTimers(roomId);
  }

  dispose(): void {
    if (this.maintenanceTimer) {
      clearInterval(this.maintenanceTimer);
      this.maintenanceTimer = null;
    }
    for (const roomId of this.memoryStore.keys()) {
      this.clearAllTimers(roomId);
    }
    this.memoryStore.clear();
    this.timelineStore.clear();
    this.spectators.clear();
  }

  async withLock<T>(roomId: string, task: () => Promise<T>): Promise<T> {
    if (this.redlock) {
      return this.redlock.using(
        [this.lockKey(roomId)],
        this.lockTTLms,
        async () => task(),
      );
    }
    return this.runLocalMutex(roomId, task);
  }

  scheduleTimer(
    roomId: string,
    timerId: keyof RoomTimerState | string,
    delayMs: number,
    callback: () => Promise<void> | void,
  ): void {
    this.clearTimer(roomId, timerId);
    const startedAt = Date.now();
    const expiresAt = startedAt + delayMs;
    const timeout = setTimeout(async () => {
      try {
        await callback();
      } finally {
        this.removeTimer(roomId, timerId);
      }
    }, delayMs);

    const entry: TimerEntry = {
      id: `${roomId}:${timerId}`,
      roomId,
      timerId: String(timerId),
      expiresAt,
      startedAt,
      timeout,
      callback,
    };

    const existing = this.timers.get(roomId) ?? new Map<string, TimerEntry>();
    existing.set(String(timerId), entry);
    this.timers.set(roomId, existing);
  }

  clearTimer(roomId: string, timerId: keyof RoomTimerState | string): void {
    const byRoom = this.timers.get(roomId);
    if (!byRoom) {
      return;
    }
    const entry = byRoom.get(String(timerId));
    if (!entry) {
      return;
    }
    clearTimeout(entry.timeout);
    byRoom.delete(String(timerId));
    if (byRoom.size === 0) {
      this.timers.delete(roomId);
    }
  }

  getTimers(roomId: string): TimerEntry[] {
    return Array.from(this.timers.get(roomId)?.values() ?? []);
  }

  getTimerState(roomId: string): RoomTimerState {
    const entries = this.timers.get(roomId);
    if (!entries) {
      return {};
    }

    const timers: RoomTimerState = {};

    for (const entry of entries.values()) {
      const info = {
        startedAt: new Date(entry.startedAt).toISOString(),
        expiresAt: new Date(entry.expiresAt).toISOString(),
      };

      switch (entry.timerId) {
        case 'ready':
          timers.ready = info;
          break;
        case 'collect':
        case 'turn':
          timers.collect = info;
          break;
        case 'review':
          timers.review = info;
          break;
        case 'break':
          timers.break = info;
          break;
        default:
          // ignore unknown timer keys for now to keep payload strict
          break;
      }
    }

    return timers;
  }

  getTimeline(roomId: string): RoomTimelineEvent[] {
    const events = this.timelineStore.get(roomId);
    return events ? events.map((event) => this.cloneTimelineEvent(event)) : [];
  }

  getSpectators(roomId: string): PlayerState[] {
    const store = this.spectators.get(roomId);
    return store ? Array.from(store.values()) : [];
  }

  upsertSpectator(roomId: string, spectator: PlayerState): PlayerState | null {
    if (!spectator?.userId) {
      return null;
    }
    const store = this.spectators.get(roomId) ?? new Map<string, PlayerState>();
    store.set(spectator.userId, spectator);
    this.spectators.set(roomId, store);
    this.refreshSpectatorSnapshot(roomId);
    return spectator;
  }

  removeSpectator(roomId: string, userId: string): boolean {
    const store = this.spectators.get(roomId);
    if (!store) {
      return false;
    }
    const removed = store.delete(userId);
    if (store.size === 0) {
      this.spectators.delete(roomId);
    }
    if (removed) {
      this.refreshSpectatorSnapshot(roomId);
    }
    return removed;
  }

  async appendTimelineEvent(
    roomId: string,
    event: RoomTimelineEvent,
  ): Promise<void> {
    const current = this.timelineStore.get(roomId) ?? [];
    const nextEvents = [...current, this.cloneTimelineEvent(event)];
    const normalized = this.normalizeTimeline(nextEvents);

    if (normalized.length === 0) {
      this.timelineStore.delete(roomId);
    } else {
      this.timelineStore.set(roomId, normalized);
    }

    const memoryEntry = this.memoryStore.get(roomId);
    if (memoryEntry) {
      const updatedTimeline = normalized.map((item) =>
        this.cloneTimelineEvent(item),
      );
      const lastEventId =
        updatedTimeline.length > 0
          ? updatedTimeline[updatedTimeline.length - 1].id
          : memoryEntry.snapshot.state.lastEventId;

      memoryEntry.snapshot = {
        ...memoryEntry.snapshot,
        state: {
          ...memoryEntry.snapshot.state,
          timeline: updatedTimeline,
          lastEventId,
        },
      };

      await this.persistSnapshotEntry(roomId, memoryEntry);
    }
  }

  clearAllTimers(roomId: string): void {
    const entries = this.timers.get(roomId);
    if (!entries) {
      return;
    }
    for (const entry of entries.values()) {
      clearTimeout(entry.timeout);
    }
    this.timers.delete(roomId);
  }

  private cacheInMemory(
    roomId: string,
    snapshot: RoomSnapshot,
    ttlSeconds: number,
  ) {
    const preparedSnapshot = this.prepareSnapshot(roomId, snapshot);

    this.memoryStore.set(roomId, {
      snapshot: preparedSnapshot,
      expiresAt: Date.now() + ttlSeconds * 1000,
    });
  }

  private prepareSnapshot(
    roomId: string,
    snapshot: RoomSnapshot,
  ): RoomSnapshot {
    const state = this.prepareState(roomId, snapshot.state);
    return {
      ...snapshot,
      state,
    };
  }

  private prepareState(
    roomId: string,
    state: RoomStatePayload,
  ): RoomStatePayload {
    this.syncSpectatorsFromState(roomId, state);

    const normalizedTimeline = this.normalizeTimeline(state.timeline ?? []);

    if (normalizedTimeline.length === 0) {
      this.timelineStore.delete(roomId);
    } else {
      this.timelineStore.set(roomId, normalizedTimeline);
    }

    const timelineForState = normalizedTimeline.map((event) =>
      this.cloneTimelineEvent(event),
    );
    const lastEventId =
      timelineForState.length > 0
        ? timelineForState[timelineForState.length - 1].id
        : state.lastEventId;

    const spectators = this.getSpectators(roomId);
    const roomState = state.room
      ? {
          ...state.room,
          spectators,
        }
      : state.room;

    return {
      ...state,
      room: roomState,
      timeline: timelineForState,
      lastEventId,
    };
  }

  private normalizeTimeline(
    events: RoomTimelineEvent[] = [],
  ): RoomTimelineEvent[] {
    if (!events || events.length === 0) {
      return [];
    }

    const trimmed = events.slice(-this.timelineLimit);
    return trimmed.map((event) => this.cloneTimelineEvent(event));
  }

  private cloneTimelineEvent(event: RoomTimelineEvent): RoomTimelineEvent {
    const payload =
      typeof event.payload === 'object' && event.payload !== null
        ? { ...event.payload }
        : event.payload;

    return {
      ...event,
      payload,
    };
  }

  private refreshSpectatorSnapshot(roomId: string): void {
    const entry = this.memoryStore.get(roomId);
    if (!entry) {
      return;
    }

    const spectators = this.getSpectators(roomId);
    const currentState = entry.snapshot.state;
    const nextState = currentState.room
      ? {
          ...currentState,
          room: {
            ...currentState.room,
            spectators,
          },
        }
      : currentState;

    entry.snapshot = {
      ...entry.snapshot,
      state: nextState,
    };

    void this.persistSnapshotEntry(roomId, entry);
  }

  private syncSpectatorsFromState(
    roomId: string,
    state: RoomStatePayload,
  ): void {
    const incoming = state.room?.spectators;
    if (!Array.isArray(incoming)) {
      return;
    }

    const store = this.spectators.get(roomId) ?? new Map<string, PlayerState>();
    store.clear();
    incoming.forEach((spectator) => {
      if (!spectator?.userId) {
        return;
      }
      store.set(spectator.userId, spectator);
    });

    if (store.size > 0) {
      this.spectators.set(roomId, store);
      this.refreshSpectatorSnapshot(roomId);
    } else {
      this.spectators.delete(roomId);
      this.refreshSpectatorSnapshot(roomId);
    }
  }

  private async persistSnapshotEntry(
    roomId: string,
    entry: MemoryEntry,
  ): Promise<void> {
    if (!this.redis) {
      return;
    }

    const remainingMs = entry.expiresAt - Date.now();
    if (remainingMs <= 0) {
      return;
    }

    const ttlSeconds = Math.max(1, Math.ceil(remainingMs / 1000));
    await this.redis.set(
      this.snapshotKey(roomId),
      JSON.stringify(entry.snapshot),
      'EX',
      ttlSeconds,
    );
  }

  private async runLocalMutex<T>(
    roomId: string,
    task: () => Promise<T>,
  ): Promise<T> {
    const previous = this.localLocks.get(roomId) ?? Promise.resolve();
    let release!: () => void;

    const current = previous.then(
      () =>
        new Promise<void>((resolve) => {
          release = () => resolve();
        }),
    );

    this.localLocks.set(roomId, current);
    await previous;

    try {
      return await task();
    } finally {
      release();
      if (this.localLocks.get(roomId) === current) {
        this.localLocks.delete(roomId);
      }
    }
  }

  private removeTimer(roomId: string, timerId: keyof RoomTimerState | string) {
    const byRoom = this.timers.get(roomId);
    if (!byRoom) {
      return;
    }
    byRoom.delete(String(timerId));
    if (byRoom.size === 0) {
      this.timers.delete(roomId);
    }
  }

  private snapshotKey(roomId: string) {
    return `${SNAPSHOT_PREFIX}${roomId}`;
  }

  private lockKey(roomId: string) {
    return `${LOCK_PREFIX}${roomId}`;
  }

  private pruneInactiveRooms() {
    const now = Date.now();

    for (const [roomId, entry] of this.memoryStore.entries()) {
      if (entry.expiresAt <= now) {
        this.memoryStore.delete(roomId);
        this.timelineStore.delete(roomId);
        this.clearAllTimers(roomId);
      } else {
        this.pruneExpiredTimers(roomId);
      }
    }

    for (const [roomId] of this.timers.entries()) {
      if (!this.memoryStore.has(roomId)) {
        this.pruneExpiredTimers(roomId);
        if ((this.timers.get(roomId)?.size ?? 0) === 0) {
          this.timers.delete(roomId);
        }
      }
    }
  }

  private pruneExpiredTimers(roomId: string) {
    const entries = this.timers.get(roomId);
    if (!entries) {
      return;
    }

    const now = Date.now();
    for (const [timerId, entry] of entries.entries()) {
      if (entry.expiresAt <= now) {
        clearTimeout(entry.timeout);
        entries.delete(timerId);
      }
    }

    if (entries.size === 0) {
      this.timers.delete(roomId);
    }
  }
}

export const roomManager = new RoomManager();
