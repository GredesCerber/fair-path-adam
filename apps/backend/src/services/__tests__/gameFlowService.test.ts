import type {
  GameFlowState,
  GameRoundLifecycleEventPayload,
  GameRoundSnapshot,
  GameScoreboardEntry,
  Room,
} from '@fairpath/shared';
import {
  startGameFlowRound,
  onGameFlowEvent,
  offGameFlowEvent,
  syncGameFlowState,
} from '../gameFlowService';
import { getRoomById } from '../roomService';

jest.mock('../../server/gameLogic', () => {
  const { EventEmitter } = require('events');
  const instances: any[] = [];

  class MockGameManager extends EventEmitter {
    public startRound = jest.fn(async () => undefined);

    public endRound = jest.fn(async () => undefined);

    public nextRound = jest.fn(async () => undefined);

    public submitAnswer = jest.fn();

    public submitRating = jest.fn();

    public applyAppeal = jest.fn();

    public getState = jest.fn();

    public destroy = jest.fn();

    constructor() {
      super();
      instances.push(this);
    }
  }

  return {
    GameManager: MockGameManager,
    __getLastInstance: () => instances[instances.length - 1],
  };
});

jest.mock('../roomService', () => ({
  getRoomById: jest.fn(),
}));

type MockGameManager = {
  startRound: jest.Mock<Promise<void>, [Room, any?]>;
  endRound: jest.Mock<any, any>;
  nextRound: jest.Mock<any, any>;
  submitAnswer: jest.Mock<any, any>;
  submitRating: jest.Mock<any, any>;
  applyAppeal: jest.Mock<any, any>;
  getState: jest.Mock<GameFlowState | undefined, []>;
  destroy: jest.Mock<any, any>;
  emit: (event: string, ...args: any[]) => boolean;
};

const mockedGetRoomById = getRoomById as jest.MockedFunction<
  typeof getRoomById
>;

const { __getLastInstance } = jest.requireMock('../../server/gameLogic') as {
  __getLastInstance: () => MockGameManager;
};

describe('gameFlowService', () => {
  let manager: MockGameManager;
  let room: Room;
  let roundSnapshot: GameRoundSnapshot;
  let scoreboard: GameScoreboardEntry[];
  let flowState: GameFlowState;

  beforeEach(() => {
    manager = __getLastInstance();

    room = {
      id: 'room-1',
      code: 'ABCD',
      name: 'Ethics Room',
      hostId: 'host-1',
      status: 'LOBBY',
      phase: 'LOBBY',
      createdAt: '2025-01-01T00:00:00.000Z',
      updatedAt: '2025-01-01T00:00:00.000Z',
      currentRound: 0,
      roundLimit: 3,
      currentPlayerId: 'player-1',
      config: {
        minPlayers: 2,
        maxPlayers: 6,
        roundLimit: 3,
        collectTimerSec: 60,
        showcaseTimerSec: 45,
        voteTimerSec: 40,
        readyTimerSec: 30,
        gracePeriodSec: 0,
        breakTimerSec: 15,
        privacy: 'PUBLIC',
        allowSpectators: true,
        cardPackIds: ['ru'],
        virtueWeights: { honesty: 1, fairness: 1, responsibility: 1 },
        modifiers: [],
        autoAdvance: true,
        botEnabled: false,
        turnTimerSec: 60,
      },
      players: [
        {
          id: 'player-1',
          userId: 'user-1',
          displayName: 'Player 1',
          position: 0,
          honestyPoints: 0,
          fairnessPoints: 0,
          responsibilityPoints: 0,
          reputationPoints: 0,
          status: 'ACTIVE',
          role: 'HOST',
          isHost: true,
        },
        {
          id: 'player-2',
          userId: 'user-2',
          displayName: 'Player 2',
          position: 1,
          honestyPoints: 0,
          fairnessPoints: 0,
          responsibilityPoints: 0,
          reputationPoints: 0,
          status: 'ACTIVE',
          role: 'PLAYER',
        },
      ],
      spectators: [],
      readyCount: 0,
      readyThreshold: 0,
      isPrivate: false,
      allowSpectators: true,
      autoAdvance: true,
    };

    roundSnapshot = {
      roundNumber: 1,
      phase: 'answer',
      startedAt: '2025-01-01T00:00:00.000Z',
      answerDeadline: '2025-01-01T00:01:00.000Z',
      reviewDeadline: undefined,
      completedAt: undefined,
      assignments: [],
      answers: [],
      reviewAssignments: [],
      ratings: [],
      scores: [],
      activeAppeal: null,
      appealQueue: [],
      appealHistory: [],
    };

    scoreboard = room.players.map((player) => ({
      playerId: player.id,
      displayName: player.displayName,
      avatarUrl: player.avatarUrl ?? null,
      totalPoints: 0,
      honestyTotal: 0,
      justiceTotal: 0,
      responsibilityTotal: 0,
      rounds: [],
    }));

    flowState = {
      roomId: room.id,
      hostId: room.hostId,
      phase: 'answerPhase',
      config: {
        totalRounds: room.config.roundLimit,
        answerDurationSec: room.config.collectTimerSec ?? 60,
        reviewDurationSec: room.config.voteTimerSec ?? 45,
        locale: room.config.cardPackIds[0] ?? 'ru',
      },
      currentRound: roundSnapshot,
      completedRounds: [],
      scoreboard,
      finalResults: null,
      startedAt: '2025-01-01T00:00:00.000Z',
      updatedAt: '2025-01-01T00:00:00.000Z',
    };

    mockedGetRoomById.mockReset();
    manager.startRound.mockReset();
    manager.getState.mockReset();
    manager.getState.mockReturnValue(flowState);
  });

  it('delegates startGameFlowRound to GameManager and returns lifecycle payload', async () => {
    mockedGetRoomById.mockResolvedValue(room);

    const payload = await startGameFlowRound(room.id);

    expect(mockedGetRoomById).toHaveBeenCalledWith(room.id);
    expect(manager.startRound).toHaveBeenCalledWith(
      room,
      expect.objectContaining({
        totalRounds: room.config.roundLimit,
        answerDurationSec: room.config.collectTimerSec,
        reviewDurationSec: room.config.voteTimerSec,
        locale: room.config.cardPackIds[0],
      }),
    );
    expect(payload).toEqual<GameRoundLifecycleEventPayload>({
      roomId: room.id,
      round: roundSnapshot,
      scoreboard,
    });
  });

  it('takes the rating time from the room settings', async () => {
    const { voteTimerSec: _legacy, ...config } = room.config;
    room.config = { ...config, reviewTimerSec: 120 };
    mockedGetRoomById.mockResolvedValue(room);

    await startGameFlowRound(room.id);

    expect(manager.startRound).toHaveBeenCalledWith(
      room,
      expect.objectContaining({ reviewDurationSec: 120 }),
    );
  });

  it('bridges manager events and emits flow state updates', () => {
    const roundPayload: GameRoundLifecycleEventPayload = {
      roomId: room.id,
      round: roundSnapshot,
      scoreboard,
    };

    const lifecycleListener = jest.fn();
    const flowListener = jest.fn();

    onGameFlowEvent('round:start', lifecycleListener);
    onGameFlowEvent('game:flowState', flowListener);

    manager.emit('round:start', roundPayload);

    expect(lifecycleListener).toHaveBeenCalledWith(roundPayload);
    expect(flowListener).toHaveBeenCalledWith({
      roomId: room.id,
      state: flowState,
    });

    offGameFlowEvent('round:start', lifecycleListener);
    offGameFlowEvent('game:flowState', flowListener);
  });

  it('syncGameFlowState returns existing session without reloading room', async () => {
    mockedGetRoomById.mockResolvedValue(room);

    const result = await syncGameFlowState(room.id);

    expect(result).toEqual({ roomId: room.id, state: flowState });
    expect(mockedGetRoomById).not.toHaveBeenCalled();
  });

  it('syncGameFlowState builds initial state when session is missing', async () => {
    manager.getState.mockReturnValueOnce(undefined);
    mockedGetRoomById.mockResolvedValue(room);

    const result = await syncGameFlowState(room.id);

    expect(result.roomId).toBe(room.id);
    expect(result.state.phase).toBe('idle');
    expect(result.state.scoreboard).toHaveLength(room.players.length);
    expect(mockedGetRoomById).toHaveBeenCalledWith(room.id);
  });
});
