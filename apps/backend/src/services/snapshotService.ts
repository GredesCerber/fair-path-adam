import { randomUUID } from 'crypto';
import type {
  RoomConfig,
  RoomStatePayload,
  RoomTimelineEvent,
  RoomCleanupSnapshot,
} from '@fairpath/shared';
import { prisma } from '../lib/prisma';
import { roomManager } from './roomManager';

export type CreateSnapshotInput = {
  roomId: string;
  state: unknown;
  phase?: string | null;
  roundIndex?: number | null;
  createdById?: string | null;
};

export type RestoreSnapshotInput = {
  roomId: string;
  snapshotId: string;
  userId: string;
};

export async function listSnapshots(roomId: string, limit = 10) {
  const entries = await prisma.gameSnapshot.findMany({
    where: { roomId },
    orderBy: { createdAt: 'desc' },
    take: limit,
  });

  type SnapshotRow = (typeof entries)[number];

  return entries.map((entry: SnapshotRow) => ({
    ...entry,
    state: safeParseJson(entry.state),
  }));
}

export async function createSnapshot(input: CreateSnapshotInput) {
  const { roomId, state, phase, roundIndex, createdById } = input;
  const normalizedPhase = phase ? String(phase).toUpperCase() : null;

  const created = await prisma.gameSnapshot.create({
    data: {
      roomId,
      state: JSON.stringify(state ?? {}),
      phase: normalizedPhase,
      roundIndex: typeof roundIndex === 'number' ? roundIndex : null,
      createdById: createdById ?? null,
    },
  });

  return {
    ...created,
    state: safeParseJson(created.state),
  };
}

export async function restoreSnapshot(input: RestoreSnapshotInput) {
  const { roomId, snapshotId, userId } = input;

  const room = await prisma.room.findUnique({
    where: { id: roomId },
    select: { id: true, hostId: true },
  });
  if (!room) {
    throw withStatus(new Error('room_not_found'), 404);
  }

  if (room.hostId && room.hostId !== userId) {
    throw withStatus(new Error('forbidden'), 403);
  }

  const snapshot = await prisma.gameSnapshot.findUnique({
    where: { id: snapshotId },
  });
  if (!snapshot || snapshot.roomId !== roomId) {
    throw withStatus(new Error('snapshot_not_found'), 404);
  }

  const parsedState = ensureRoomStatePayload(
    safeParseJson(snapshot.state),
    roomId,
  );

  await applyRoomStateToDatabase(parsedState);

  const currentSnapshot = await roomManager.getSnapshot(roomId);
  const restored = await roomManager.saveSnapshot(roomId, parsedState, {
    baseVersion: currentSnapshot?.version ?? 0,
  });

  await roomManager.appendTimelineEvent(
    roomId,
    createTimelineEvent('snapshot_restored', {
      snapshotId,
      restoredBy: userId,
      restoredAt: new Date().toISOString(),
      version: restored.version,
    }),
  );

  const latest = await roomManager.getSnapshot(roomId);

  return {
    snapshot: {
      ...snapshot,
      state: parsedState,
    },
    state: latest?.state ?? restored.state,
    version: latest?.version ?? restored.version,
    persistedAt: latest?.persistedAt ?? restored.persistedAt,
  };
}

function safeParseJson(raw: string) {
  try {
    return JSON.parse(raw);
  } catch (error) {
    return raw;
  }
}

function withStatus<T extends Error>(error: T, statusCode: number): T {
  return Object.assign(error, { statusCode });
}

function ensureRoomStatePayload(
  raw: unknown,
  roomId: string,
): RoomStatePayload {
  if (!raw || typeof raw !== 'object') {
    throw withStatus(new Error('invalid_snapshot_state'), 422);
  }

  const candidate = raw as Partial<RoomStatePayload>;
  if (!candidate.room || typeof candidate.room !== 'object') {
    throw withStatus(new Error('invalid_snapshot_state'), 422);
  }

  const room = candidate.room as RoomStatePayload['room'];
  if (typeof room.id !== 'string') {
    throw withStatus(new Error('invalid_snapshot_state'), 422);
  }

  if (room.id !== roomId) {
    throw withStatus(new Error('snapshot_room_mismatch'), 409);
  }

  const timeline = Array.isArray(candidate.timeline)
    ? (candidate.timeline as RoomTimelineEvent[])
    : [];
  const timers =
    candidate.timers && typeof candidate.timers === 'object'
      ? (candidate.timers as RoomStatePayload['timers'])
      : {};
  const voteTally = candidate.voteTally as RoomStatePayload['voteTally'];
  const cleanup =
    candidate.cleanup && typeof candidate.cleanup === 'object'
      ? (candidate.cleanup as RoomCleanupSnapshot)
      : undefined;
  const lastEventId =
    typeof candidate.lastEventId === 'string'
      ? candidate.lastEventId
      : timeline.length > 0
        ? timeline[timeline.length - 1].id
        : `${Date.now()}`;

  return {
    room: room as RoomStatePayload['room'],
    timers,
    timeline,
    voteTally,
    lastEventId,
    phaseVersion:
      typeof candidate.phaseVersion === 'number' ? candidate.phaseVersion : 0,
    cleanup,
  };
}

async function applyRoomStateToDatabase(
  state: RoomStatePayload,
): Promise<void> {
  const roomState = state.room;
  const config = (roomState.config ?? {}) as Partial<RoomConfig>;

  await prisma.$transaction(async (tx) => {
    const roomData: Parameters<typeof tx.room.update>[0]['data'] = {
      status: roomState.status ?? 'LOBBY',
      currentPhase: roomState.phase ?? 'LOBBY',
      currentRound: roomState.currentRound ?? 0,
    };

    if (typeof roomState.roundLimit === 'number') {
      roomData.roundLimit = roomState.roundLimit;
    } else if (typeof config.roundLimit === 'number') {
      roomData.roundLimit = config.roundLimit;
    }

    if (typeof roomState.currentPlayerId !== 'undefined') {
      roomData.currentPlayerId = roomState.currentPlayerId ?? null;
    }

    if (typeof config.maxPlayers === 'number') {
      roomData.maxPlayers = config.maxPlayers;
    }

    if (typeof config.minPlayers === 'number') {
      roomData.minPlayers = config.minPlayers;
    }

    if (typeof roomState.allowSpectators === 'boolean') {
      roomData.allowSpectators = roomState.allowSpectators;
    } else if (typeof config.allowSpectators === 'boolean') {
      roomData.allowSpectators = config.allowSpectators;
    }

    if (typeof roomState.autoAdvance === 'boolean') {
      roomData.autoAdvance = roomState.autoAdvance;
    } else if (typeof config.autoAdvance === 'boolean') {
      roomData.autoAdvance = config.autoAdvance;
    }

    if (typeof config.turnTimerSec === 'number') {
      roomData.turnTimerSec = config.turnTimerSec;
    }

    if (typeof config.voteTimerSec === 'number') {
      roomData.voteTimerSec = config.voteTimerSec;
    }

    if (typeof config.readyTimerSec === 'number') {
      roomData.readyTimerSec = config.readyTimerSec;
    }

    if (Array.isArray(config.cardPackIds)) {
      roomData.cardPackIds = JSON.stringify(config.cardPackIds);
    }

    if (Array.isArray(config.modifiers)) {
      roomData.modifiers = JSON.stringify(config.modifiers);
    }

    if (config.virtueWeights) {
      roomData.virtueWeights = JSON.stringify(config.virtueWeights);
    }

    if (typeof config.privacy === 'string') {
      roomData.isPrivate = config.privacy === 'PRIVATE';
    } else if (typeof roomState.isPrivate === 'boolean') {
      roomData.isPrivate = roomState.isPrivate;
    }

    const serializedConfig = compactConfig(config);
    if (serializedConfig) {
      roomData.config = JSON.stringify(serializedConfig);
    }

    if (typeof roomState.hostId === 'string') {
      roomData.host = { connect: { id: roomState.hostId } };
    } else if (roomState.hostId === null) {
      roomData.host = { disconnect: true };
    }

    await tx.room.update({ where: { id: roomState.id }, data: roomData });

    const existingPlayers = await tx.player.findMany({
      where: { roomId: roomState.id },
    });
    const existingMap = new Map(
      existingPlayers.map((player) => [player.id, player]),
    );
    const snapshotPlayerIds = new Set<string>();

    for (const player of roomState.players ?? []) {
      if (
        !player ||
        typeof player !== 'object' ||
        typeof player.id !== 'string'
      ) {
        continue;
      }

      snapshotPlayerIds.add(player.id);

      const playerData: Parameters<typeof tx.player.update>[0]['data'] = {
        displayName: player.displayName,
        position: player.position ?? 0,
        honesty: player.honestyPoints ?? 0,
        fairness: player.fairnessPoints ?? 0,
        responsibility: player.responsibilityPoints ?? 0,
        reputation: player.reputationPoints ?? 0,
        status: player.status,
        isReady: player.isReady ?? false,
      };

      const joinedAt = toDate(player.joinedAt);
      if (joinedAt) {
        playerData.joinedAt = joinedAt;
      }

      if ('lastActiveAt' in player) {
        playerData.lastActiveAt = toDate(player.lastActiveAt) ?? null;
      }

      if (existingMap.has(player.id)) {
        await tx.player.update({ where: { id: player.id }, data: playerData });
      } else if (player.userId) {
        await tx.player.create({
          data: {
            id: player.id,
            roomId: roomState.id,
            userId: player.userId,
            displayName: player.displayName,
            position: player.position ?? 0,
            honesty: player.honestyPoints ?? 0,
            fairness: player.fairnessPoints ?? 0,
            responsibility: player.responsibilityPoints ?? 0,
            reputation: player.reputationPoints ?? 0,
            status: player.status,
            isReady: player.isReady ?? false,
            joinedAt: joinedAt ?? new Date(),
            lastActiveAt: toDate(player.lastActiveAt),
          },
        });
      }
    }

    for (const player of existingPlayers) {
      if (!snapshotPlayerIds.has(player.id)) {
        await tx.player.update({
          where: { id: player.id },
          data: { status: 'LEFT', isReady: false },
        });
      }
    }
  });
}

function compactConfig(
  config: Partial<RoomConfig>,
): Record<string, unknown> | null {
  const entries = Object.entries(config ?? {}).filter(
    ([, value]) => value !== undefined,
  );
  if (entries.length === 0) {
    return null;
  }

  return entries.reduce<Record<string, unknown>>((acc, [key, value]) => {
    acc[key] = value as unknown;
    return acc;
  }, {});
}

function toDate(value: string | Date | null | undefined): Date | null {
  if (!value) {
    return null;
  }

  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function createTimelineEvent(
  type: RoomTimelineEvent['type'],
  payload: Record<string, unknown>,
): RoomTimelineEvent {
  return {
    id: `${Date.now()}-${randomUUID()}`,
    type,
    createdAt: new Date().toISOString(),
    payload,
  };
}
