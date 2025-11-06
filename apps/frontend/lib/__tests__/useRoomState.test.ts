import { normalizeRoomStatePayload } from '../useRoomState';
import type {
  RoomStatePayload,
  SyncBundlePayload,
  Room,
  PlayerState,
  RoomTimelineEventType,
} from '@fairpath/shared';

describe('normalizeRoomStatePayload', () => {
  const buildRoom = (overrides: Partial<Room> = {}): Room => ({
    id: 'room-1',
    code: 'ABC123',
    name: 'Test Room',
    hostId: 'user-host',
    status: 'LOBBY',
    phase: 'LOBBY',
    createdAt: new Date('2025-01-01T00:00:00Z').toISOString(),
    updatedAt: new Date('2025-01-01T00:00:00Z').toISOString(),
    currentRound: 0,
    roundLimit: 6,
    currentPlayerId: null,
    config: {
      minPlayers: 1,
      maxPlayers: 6,
      roundLimit: 6,
      collectTimerSec: 120,
      reviewTimerSec: 90,
      showcaseTimerSec: 30,
      voteTimerSec: 60,
      readyTimerSec: 60,
      gracePeriodSec: 30,
      breakTimerSec: 60,
      privacy: 'PUBLIC',
      allowSpectators: false,
      cardPackIds: [],
      virtueWeights: { honesty: 1, fairness: 1, responsibility: 1 },
      modifiers: [],
      autoAdvance: true,
      botEnabled: false,
      turnTimerSec: 120,
    },
    players: [buildPlayer()],
    spectators: [],
    readyCount: 0,
    readyThreshold: 1,
    isPrivate: false,
    allowSpectators: false,
    autoAdvance: true,
    ...overrides,
  });

  function buildPlayer(overrides: Partial<PlayerState> = {}): PlayerState {
    return {
      id: 'player-1',
      userId: 'user-1',
      displayName: 'Player 1',
      position: 0,
      honestyPoints: 0,
      fairnessPoints: 0,
      responsibilityPoints: 0,
      reputationPoints: 0,
      status: 'ACTIVE',
      role: 'PLAYER',
      isReady: false,
      socketId: undefined,
      joinedAt: new Date('2025-01-01T00:00:00Z').toISOString(),
      lastActiveAt: null,
      ...overrides,
    };
  }

  const baseRoomState: RoomStatePayload = {
    room: buildRoom(),
    timers: {},
    timeline: [],
    lastEventId: 'evt-0',
    phaseVersion: 1,
  };

  it('returns room state directly for plain RoomStatePayload', () => {
    const result = normalizeRoomStatePayload(baseRoomState);
    expect(result.state).toBe(baseRoomState);
    expect(result.timeline).toEqual([]);
  });

  it('unwraps SyncBundlePayload and prefers bundle timeline when present', () => {
    const bundleTimeline = [
      {
        id: 'evt-1',
        type: 'phase_changed' as RoomTimelineEventType,
        at: new Date('2025-01-01T00:01:00Z').toISOString(),
        createdAt: new Date('2025-01-01T00:01:00Z').toISOString(),
        payload: { from: 'LOBBY', to: 'SETUP' } as Record<string, unknown>,
      },
    ];

    const bundle: SyncBundlePayload = {
      room: baseRoomState,
      pendingTimers: [],
      timeline: bundleTimeline,
    };

    const result = normalizeRoomStatePayload(bundle);
    expect(result.state).toBe(baseRoomState);
    expect(result.timeline).toEqual(bundleTimeline);
  });

  it('falls back to room timeline when bundle timeline is missing', () => {
    const roomTimeline = [
      {
        id: 'evt-2',
        type: 'player_joined' as RoomTimelineEventType,
        createdAt: new Date('2025-01-01T00:02:00Z').toISOString(),
        payload: { playerId: 'player-2' } as Record<string, unknown>,
      },
    ];

    const roomState: RoomStatePayload = {
      ...baseRoomState,
      timeline: roomTimeline,
    };

    const bundle: SyncBundlePayload = {
      room: roomState,
      pendingTimers: [],
    };

    const result = normalizeRoomStatePayload(bundle);
    expect(result.state).toBe(roomState);
    expect(result.timeline).toEqual(roomTimeline);
  });
});
