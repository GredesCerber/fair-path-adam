import type { Room } from '@fairpath/shared';
import {
  ensureRoundSession,
  submitAnswer,
  submitVote,
  submitAppeal,
  resolveAppeal,
  advanceRoundPhase,
  disposeRoundSession,
  getRoundState,
} from '../roundSessionService';
import { listCards } from '../cardService';
import { getRoomById, prepareRoomForNextRound } from '../roomService';
import { roomManager } from '../roomManager';
import { BOT_USER_ID, generateBotVoteWeight } from '../botService';

jest.mock('../cardService', () => ({
  listCards: jest.fn(),
}));

jest.mock('../roomService', () => ({
  getRoomById: jest.fn(),
  prepareRoomForNextRound: jest.fn(),
}));

jest.mock('../roomManager', () => {
  const timers = new Map<string, () => Promise<void> | void>();
  return {
    roomManager: {
      scheduleTimer: jest.fn(
        (
          roomId: string,
          timerId: string,
          _delay: number,
          callback: () => Promise<void> | void,
        ) => {
          timers.set(`${roomId}:${timerId}`, callback);
        },
      ),
      clearTimer: jest.fn((roomId: string, timerId: string) => {
        timers.delete(`${roomId}:${timerId}`);
      }),
      clearAllTimers: jest.fn((roomId: string) => {
        for (const key of [...timers.keys()]) {
          if (key.startsWith(`${roomId}:`)) {
            timers.delete(key);
          }
        }
      }),
    },
  };
});

jest.mock('../botService', () => {
  const actual = jest.requireActual(
    '../botService',
  ) as typeof import('../botService');
  return {
    ...actual,
    generateBotVoteWeight: jest.fn(() => actual.generateBotVoteWeight()),
  };
});

const mockListCards = listCards as jest.MockedFunction<typeof listCards>;
const mockGetRoomById = getRoomById as jest.MockedFunction<typeof getRoomById>;
const mockPrepareRoomForNextRound =
  prepareRoomForNextRound as jest.MockedFunction<
    typeof prepareRoomForNextRound
  >;
const mockScheduleTimer = roomManager.scheduleTimer as jest.MockedFunction<
  typeof roomManager.scheduleTimer
>;
const mockGenerateBotVoteWeight = generateBotVoteWeight as jest.MockedFunction<
  typeof generateBotVoteWeight
>;

const SAMPLE_CARDS = [
  {
    id: 'card-1',
    category: 'HONESTY',
    difficulty: 1,
    impactHonesty: 2,
    impactFairness: 1,
    impactResponsibility: 0,
    payload: null,
    translations: [
      {
        locale: 'ru',
        title: 'Honesty Scenario',
        body: 'Describe how you handle a lost wallet.',
      },
      {
        locale: 'kz',
        title: 'Adaldyk Scenario',
        body: 'Aitynyz, jogalgan amiyan kalai kaitarasyz.',
      },
    ],
  },
  {
    id: 'card-2',
    category: 'RESPONSIBILITY',
    difficulty: 2,
    impactHonesty: 1,
    impactFairness: 1,
    impactResponsibility: 2,
    payload: null,
    translations: [
      {
        locale: 'ru',
        title: 'Responsibility Scenario',
        body: 'Describe how you help your team meet a deadline.',
      },
      {
        locale: 'kz',
        title: 'Zhauapkershilik Scenario',
        body: 'Komandaga merzimge ulgeruge kalai komektesiz?',
      },
    ],
  },
] as const;

function createTestRoom(roomId: string, overrides: Partial<Room> = {}): Room {
  const timestamp = '2025-01-01T00:00:00.000Z';
  const base: Room = {
    id: roomId,
    code: 'ABCD',
    name: 'Test Room with Bot',
    hostId: 'player-human',
    status: 'IN_PROGRESS',
    phase: 'ROUND_ACTIVE',
    createdAt: timestamp,
    updatedAt: timestamp,
    currentRound: 1,
    roundLimit: 3,
    currentPlayerId: 'player-human',
    config: {
      minPlayers: 2,
      maxPlayers: 6,
      roundLimit: 3,
      collectTimerSec: 60,
      showcaseTimerSec: 30,
      voteTimerSec: 40,
      readyTimerSec: 30,
      gracePeriodSec: 0,
      breakTimerSec: 20,
      privacy: 'PUBLIC',
      allowSpectators: false,
      cardPackIds: ['ru'],
      virtueWeights: { honesty: 1, fairness: 1, responsibility: 1 },
      modifiers: [],
      autoAdvance: false,
      botEnabled: true,
    },
    players: [
      {
        id: 'player-human',
        userId: 'user-human',
        displayName: 'Human Player',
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
        id: 'player-bot',
        userId: BOT_USER_ID,
        displayName: 'FairBot',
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
    allowSpectators: false,
    autoAdvance: false,
  };

  return {
    ...base,
    ...overrides,
    config: { ...base.config, ...(overrides.config ?? {}) },
    players: overrides.players ?? base.players,
  };
}

async function flushAsyncTasks(): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, 0));
}

describe('roundSessionService bot simulation', () => {
  const roomId = 'room-bot-test';

  beforeEach(() => {
    jest.clearAllMocks();
    mockListCards.mockResolvedValue(SAMPLE_CARDS as any);
    mockPrepareRoomForNextRound.mockResolvedValue(null);
  });

  afterEach(() => {
    disposeRoundSession(roomId);
    jest.restoreAllMocks();
  });

  it('allows a bot to answer and cast a random-weight vote during a round', async () => {
    const room = createTestRoom(roomId);

    mockGetRoomById.mockResolvedValue(room);

    const randomSpy = jest.spyOn(Math, 'random').mockReturnValue(0.99);

    const initialState = await ensureRoundSession(roomId);

    expect(initialState.phase).toBe('COLLECTING');
    expect(mockScheduleTimer).toHaveBeenCalled();

    submitAnswer(roomId, {
      roomId,
      roundId: initialState.roundId,
      playerId: 'player-human',
      text: 'We should document the wallet and inform security.',
    });

    const postAnswerState = getRoundState(roomId);
    expect(postAnswerState).not.toBeNull();
    const botAnswer = postAnswerState!.answers.find(
      (answer) => answer.authorId === 'player-bot',
    );
    expect(botAnswer).toBeDefined();
    expect(botAnswer?.authorId).toBe('player-bot');
    expect(botAnswer?.autoGenerated ?? true).toBe(true);

    const toReview = advanceRoundPhase(roomId, {
      roomId,
      roundId: initialState.roundId,
      targetPhase: 'REVIEW',
    });

    expect(toReview.state.phase).toBe('REVIEW');
    expect(mockGenerateBotVoteWeight).toHaveBeenCalledTimes(1);

    const automation = toReview.automation ?? [];
    const botVotePayload =
      automation.find((snapshot) => Boolean(snapshot.botVote))?.botVote ?? null;
    const botVoteEntry = botVotePayload
      ? botVotePayload.votes.find((vote) => vote.voterId === 'player-bot')
      : toReview.state.votes.find((vote) => vote.voterId === 'player-bot');
    expect(botVoteEntry).toBeDefined();
    if (botVotePayload) {
      expect(botVoteEntry?.autoGenerated).toBe(true);
    }
    const assignmentMap = toReview.state.metadata?.assignments ?? null;
    const botAssignment = assignmentMap ? assignmentMap['player-bot'] : null;
    const expectedMax =
      botAssignment?.maxScore ??
      toReview.state.settings.scoring.voteWeights.approve;
    expect(botVoteEntry?.weight).toBe(expectedMax);

    randomSpy.mockRestore();
  });

  it('rejects manual votes that exceed assignment max score', async () => {
    const room = createTestRoom('room-weight-check');
    mockGetRoomById.mockResolvedValue(room);

    const state = await ensureRoundSession(room.id);
    expect(state.phase).toBe('COLLECTING');

    // Human submits answer to unlock voting later
    submitAnswer(room.id, {
      roomId: room.id,
      roundId: state.roundId,
      playerId: 'player-human',
      text: 'Answer from human',
    });

    advanceRoundPhase(room.id, {
      roomId: room.id,
      roundId: state.roundId,
      targetPhase: 'REVIEW',
    });

    const activeState = getRoundState(room.id);
    expect(activeState?.phase).toBe('REVIEW');
    const targetAnswer = activeState?.answers.find(
      (answer) => answer.authorId === 'player-bot',
    );
    expect(targetAnswer).toBeDefined();

    expect(() =>
      submitVote(room.id, {
        roomId: room.id,
        roundId: state.roundId,
        playerId: 'player-human',
        answerId: targetAnswer!.id,
        value: 'APPROVE',
        weight: 99,
      }),
    ).toThrowError('vote_weight_exceeds_assignment');
  });

  it('auto-starts the next round when autoAdvance is enabled and round limit not reached', async () => {
    const room = createTestRoom('room-auto-next');
    room.roundLimit = 2;
    room.autoAdvance = true;
    room.config = {
      ...room.config,
      roundLimit: 2,
      autoAdvance: true,
      breakTimerSec: 0,
    };

    const preparedRoom = createTestRoom('room-auto-next');
    preparedRoom.currentRound = 2;
    preparedRoom.roundLimit = 2;
    preparedRoom.autoAdvance = true;
    preparedRoom.config = {
      ...preparedRoom.config,
      roundLimit: 2,
      autoAdvance: true,
      breakTimerSec: 0,
    };

    mockGetRoomById.mockResolvedValue(room);
    mockPrepareRoomForNextRound.mockResolvedValue(preparedRoom);

    const initialState = await ensureRoundSession(room.id);
    const roundId = initialState.roundId;

    submitAnswer(room.id, {
      roomId: room.id,
      roundId,
      playerId: 'player-human',
      text: 'Answer from human',
    });

    mockScheduleTimer.mockClear();

    advanceRoundPhase(room.id, {
      roomId: room.id,
      roundId,
      targetPhase: 'REVIEW',
    });

    advanceRoundPhase(room.id, {
      roomId: room.id,
      roundId,
      targetPhase: 'SCORING',
    });

    await flushAsyncTasks();

    const nextState = getRoundState(room.id);
    expect(nextState).not.toBeNull();
    expect(nextState?.roundNumber).toBe(2);
    expect(nextState?.phase).toBe('COLLECTING');
    expect(mockPrepareRoomForNextRound).toHaveBeenCalledWith(
      room.id,
      expect.objectContaining({
        nextRoundNumber: 2,
        reason: 'auto_next_round',
      }),
    );
    const scheduledTimers = mockScheduleTimer.mock.calls.map((call) => call[1]);
    expect(scheduledTimers).toContain('collect');
  });

  it('does not start a new round when the round limit is reached', async () => {
    const room = createTestRoom('room-auto-limit');
    room.roundLimit = 1;
    room.autoAdvance = true;
    room.config = {
      ...room.config,
      roundLimit: 1,
      autoAdvance: true,
      breakTimerSec: 0,
    };

    mockGetRoomById.mockResolvedValue(room);

    const initialState = await ensureRoundSession(room.id);
    const roundId = initialState.roundId;

    submitAnswer(room.id, {
      roomId: room.id,
      roundId,
      playerId: 'player-human',
      text: 'Answer to finish early',
    });

    advanceRoundPhase(room.id, {
      roomId: room.id,
      roundId,
      targetPhase: 'REVIEW',
    });

    advanceRoundPhase(room.id, {
      roomId: room.id,
      roundId,
      targetPhase: 'SCORING',
    });

    await flushAsyncTasks();

    const finalState = getRoundState(room.id);
    expect(finalState).not.toBeNull();
    expect(finalState?.roundNumber).toBe(1);
    expect(finalState?.phase).toBe('COMPLETE');
    expect(mockPrepareRoomForNextRound).not.toHaveBeenCalled();
  });
});

describe('roundSessionService appeals moderation', () => {
  const roomId = 'room-appeals-test';

  beforeEach(() => {
    jest.clearAllMocks();
    mockListCards.mockResolvedValue(SAMPLE_CARDS as any);
    mockGetRoomById.mockResolvedValue(createTestRoom(roomId));
    mockPrepareRoomForNextRound.mockResolvedValue(null);
  });

  afterEach(() => {
    disposeRoundSession(roomId);
    jest.restoreAllMocks();
  });

  it('resolves a pending appeal and returns updated payload', async () => {
    const initialState = await ensureRoundSession(roomId);

    submitAnswer(roomId, {
      roomId,
      roundId: initialState.roundId,
      playerId: 'player-human',
      text: 'Initial answer content',
    });

    const botAnswer = submitAnswer(roomId, {
      roomId,
      roundId: initialState.roundId,
      playerId: 'player-bot',
      text: 'Bot answer content',
    });

    expect(botAnswer.submission.answer.authorId).toBe('player-bot');

    advanceRoundPhase(roomId, {
      roomId,
      roundId: initialState.roundId,
      targetPhase: 'REVIEW',
      force: true,
    });

    // Submit votes to complete review phase
    submitVote(roomId, {
      roomId,
      roundId: initialState.roundId,
      playerId: 'player-human',
      answerId: botAnswer.submission.answer.id,
      value: 'APPROVE',
    });

    // Advance to SCORING phase where appeals are allowed
    advanceRoundPhase(roomId, {
      roomId,
      roundId: initialState.roundId,
      targetPhase: 'SCORING',
      force: true,
    });

    const appealResult = submitAppeal(roomId, {
      roomId,
      roundId: initialState.roundId,
      answerId: botAnswer.submission.answer.id,
      playerId: 'player-bot',
      tone: 'calm',
      reason: 'Need reconsideration',
    });

    const appealId = appealResult.submission.appeal.id;

    const resolution = resolveAppeal(roomId, {
      roomId,
      roundId: initialState.roundId,
      appealId,
      playerId: 'player-human',
      status: 'RESOLVED',
      notes: 'Approved after review',
    });

    expect(resolution.update.appeal.status).toBe('RESOLVED');
    expect(resolution.update.appeal.resolvedBy).toBe('player-human');
    expect(resolution.update.appeal.resolutionNotes).toBe(
      'Approved after review',
    );

    const state = getRoundState(roomId);
    expect(
      state?.appeals.find((appeal) => appeal.id === appealId)?.status,
    ).toBe('RESOLVED');
  });
});
