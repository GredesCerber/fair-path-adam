import { GameManager } from '../gameLogic';
import { BOT_USER_ID } from '../../services/botService';
import type {
  GameRoundCollectingEventPayload,
  GameRoundReviewEventPayload,
  PlayerState,
  Room,
  RoundAppeal,
} from '@fairpath/shared';

const ANSWER_FAST_FORWARD_MS = 5_000; // keep in sync with GameManager constant
const REVIEW_FAST_FORWARD_MS = 5_000; // keep in sync with GameManager constant

describe('GameManager submissions', () => {
  let fixedNow = Date.UTC(2025, 0, 1, 0, 0, 0);
  const now = () => fixedNow;
  let manager: GameManager;
  let room: Room;

  const makePlayer = (
    id: string,
    overrides: Partial<PlayerState> = {},
  ): PlayerState => ({
    id,
    userId: `${id}-user`,
    displayName: `Player ${id}`,
    nickname: null,
    avatarUrl: null,
    position: overrides.position ?? 0,
    honestyPoints: 0,
    fairnessPoints: 0,
    responsibilityPoints: 0,
    reputationPoints: 0,
    status: 'ACTIVE',
    role: id === 'player-1' ? 'HOST' : 'PLAYER',
    isReady: true,
    isHost: id === 'player-1',
    ...overrides,
  });

  const makeAppeal = (
    overrides: Partial<RoundAppeal> = {},
  ): RoundAppeal => ({
    id: overrides.id ?? 'appeal-1',
    roundId: overrides.roundId ?? 'round-1',
    answerId: overrides.answerId ?? 'answer-1',
    ratingId: overrides.ratingId,
    playerId: overrides.playerId ?? 'player-2',
    tone: overrides.tone ?? 'calm',
    reason: overrides.reason ?? null,
    stage: overrides.stage ?? 'DISCUSSION',
    status: overrides.status ?? 'PENDING',
    submittedAt:
      overrides.submittedAt ?? new Date(fixedNow).toISOString(),
    submittedScore: overrides.submittedScore ?? null,
    baseScore: overrides.baseScore ?? null,
    proposedScore: overrides.proposedScore ?? null,
    resolvedAt: overrides.resolvedAt ?? null,
    resolutionNotes: overrides.resolutionNotes ?? null,
    resolvedScore: overrides.resolvedScore ?? null,
    resolvedBy: overrides.resolvedBy ?? null,
    resolvedByDisplayName: overrides.resolvedByDisplayName ?? null,
    discussionEndsAt: overrides.discussionEndsAt ?? null,
    votingEndsAt: overrides.votingEndsAt ?? null,
    discussion: overrides.discussion ?? [],
    votes: overrides.votes ?? [],
    voteSummary:
      overrides.voteSummary ?? { INCREASE: 0, KEEP: 0, DECREASE: 0 },
    revision: overrides.revision ?? null,
    finalHonesty: overrides.finalHonesty ?? null,
    finalJustice: overrides.finalJustice ?? null,
    finalResponsibility: overrides.finalResponsibility ?? null,
    queuePosition: overrides.queuePosition ?? null,
  });

  beforeEach(() => {
    jest.useFakeTimers();
    fixedNow = Date.UTC(2025, 0, 1, 0, 0, 0);

    manager = new GameManager({
      now,
      cardProvider: async ({ playerCount }) =>
        Array.from({ length: playerCount }, (_, index) => ({
          id: `card-${index + 1}`,
          title: `Card ${index + 1}`,
          description: 'Be fair',
          honesty: 1,
          justice: 1,
          responsibility: 1,
          category: 'ethics',
          locale: 'ru',
        })),
    });

    const players: PlayerState[] = [
      makePlayer('player-1', { position: 0 }),
      makePlayer('player-2', { position: 1, role: 'PLAYER', isHost: false }),
    ];

    room = {
      id: 'room-1',
      code: 'ABCD',
      name: 'Test Room',
      hostId: 'player-1',
      status: 'LOBBY',
      phase: 'LOBBY',
      createdAt: new Date(fixedNow).toISOString(),
      updatedAt: new Date(fixedNow).toISOString(),
      currentRound: 0,
      roundLimit: 3,
      currentPlayerId: 'player-1',
      config: {
        minPlayers: 2,
        maxPlayers: 2,
        roundLimit: 3,
        collectTimerSec: 60,
        reviewTimerSec: 45,
        readyTimerSec: 30,
        gracePeriodSec: 0,
        breakTimerSec: 0,
        privacy: 'PUBLIC',
        allowSpectators: true,
        cardPackIds: ['ru'],
        virtueWeights: { honesty: 1, fairness: 1, responsibility: 1 },
        modifiers: [],
        autoAdvance: true,
        botEnabled: false,
        turnTimerSec: 60,
        voteTimerSec: 45,
        showcaseTimerSec: 45,
      },
      players,
      spectators: [],
      readyCount: players.length,
      readyThreshold: 2,
      isPrivate: false,
      allowSpectators: true,
      autoAdvance: true,
    };
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  afterEach(() => {
    manager.removeAllListeners();
    manager.destroy(room.id);
  });

  afterEach(() => {
    manager.destroy(room.id);
  });

  it('emits round:collecting updates when answers are submitted', async () => {
    const collectingEvents: GameRoundCollectingEventPayload[] = [];
    manager.on('round:collecting', (payload) => collectingEvents.push(payload));

    await manager.startRound(room);
    collectingEvents.length = 0; // ignore initial event from startRound

    const roundAfterFirst = manager.submitAnswer(
      room.id,
      'player-1',
      'First answer',
    );

    expect(roundAfterFirst.answers).toHaveLength(1);
    expect(collectingEvents).toHaveLength(1);
    expect(collectingEvents[0].round.answers).toHaveLength(1);
    expect(collectingEvents[0].round.answers[0].playerId).toBe('player-1');

    collectingEvents.length = 0;
    const roundAfterSecond = manager.submitAnswer(
      room.id,
      'player-2',
      'Second answer',
    );

    expect(roundAfterSecond.answers).toHaveLength(2);
    expect(collectingEvents).toHaveLength(1);
    expect(collectingEvents[0].round.answers).toHaveLength(2);
  });

  it('emits round:review updates while collecting ratings', async () => {
    const reviewEvents: GameRoundReviewEventPayload[] = [];

    manager.on('round:review', (payload) => reviewEvents.push(payload));

    await manager.startRound(room);

    manager.submitAnswer(room.id, 'player-1', 'First answer');
    manager.submitAnswer(room.id, 'player-2', 'Second answer');

    fixedNow += ANSWER_FAST_FORWARD_MS;
    await jest.advanceTimersByTimeAsync(ANSWER_FAST_FORWARD_MS);

    expect(reviewEvents.at(-1)?.round.phase).toBe('review');
    reviewEvents.length = 0;

    const currentRound = manager.getState(room.id)?.currentRound;
    if (!currentRound) {
      throw new Error('Expected current round to be active');
    }

    const assignment = currentRound.reviewAssignments.find(
      (item) => item.reviewerId === 'player-1',
    );
    if (!assignment) {
      throw new Error('Expected review assignment for player-1');
    }

    const updatedRound = manager.submitRating(room.id, {
      reviewerId: assignment.reviewerId,
      answerId: assignment.answerId,
      honesty: 0.5,
      justice: 0.7,
      responsibility: 0.6,
    });

    expect(updatedRound.ratings).toHaveLength(1);
    expect(reviewEvents).toHaveLength(1);
    expect(reviewEvents[0].round.ratings).toHaveLength(1);
    reviewEvents.length = 0;

    // complete remaining rating to ensure finalization emits results
    const otherAssignment = currentRound.reviewAssignments.find(
      (item) => item.reviewerId === 'player-2',
    );
    if (!otherAssignment) {
      throw new Error('Expected review assignment for player-2');
    }

    const finalizeSpy = jest.fn();
    manager.once('round:results', finalizeSpy);

    manager.submitRating(room.id, {
      reviewerId: otherAssignment.reviewerId,
      answerId: otherAssignment.answerId,
      honesty: 0.6,
      justice: 0.8,
      responsibility: 0.9,
    });

    expect(finalizeSpy).not.toHaveBeenCalled();
    expect(reviewEvents).toHaveLength(1);
    const acceleratedDeadline = reviewEvents[0]?.deadline ?? null;
    expect(acceleratedDeadline).toBe(
      new Date(fixedNow + REVIEW_FAST_FORWARD_MS).toISOString(),
    );

    fixedNow += REVIEW_FAST_FORWARD_MS;
    await jest.advanceTimersByTimeAsync(REVIEW_FAST_FORWARD_MS);

    expect(finalizeSpy).toHaveBeenCalledTimes(1);
  });

  it('auto-submits bot answers and ratings', async () => {
    const collectingEvents: GameRoundCollectingEventPayload[] = [];
    const reviewEvents: GameRoundReviewEventPayload[] = [];

    manager.on('round:collecting', (payload) => collectingEvents.push(payload));
    manager.on('round:review', (payload) => reviewEvents.push(payload));

    const host = makePlayer('player-1', {
      position: 0,
      role: 'HOST',
      isHost: true,
      displayName: 'Host',
    });
    const bot = makePlayer('player-bot', {
      userId: BOT_USER_ID,
      displayName: 'FairBot',
      position: 1,
      role: 'PLAYER',
      isHost: false,
    });

    room.players = [host, bot];
    room.readyCount = room.players.length;
    room.readyThreshold = room.players.length;
    room.currentPlayerId = host.id;
    room.config.botEnabled = true;

    await manager.startRound(room);

    const latestCollecting = collectingEvents.at(-1);
    expect(
      latestCollecting?.round.answers.some(
        (answer) => answer.playerId === bot.id,
      ),
    ).toBe(true);

    collectingEvents.length = 0;

    manager.submitAnswer(room.id, host.id, 'Human answer');

  fixedNow += ANSWER_FAST_FORWARD_MS;
  await jest.advanceTimersByTimeAsync(ANSWER_FAST_FORWARD_MS);

    const currentRound = manager.getState(room.id)?.currentRound;
    expect(currentRound?.phase).toBe('review');

    const botRatings = reviewEvents
      .flatMap((event) => event.round.ratings)
      .filter((rating) => rating.reviewerId === bot.id);

    expect(botRatings.length).toBeGreaterThanOrEqual(1);
  });

  it('calculates round scores using raw rating values', async () => {
    manager.removeAllListeners();
    manager.destroy(room.id);

    manager = new GameManager({
      now,
      cardProvider: async ({ playerCount }) =>
        Array.from({ length: playerCount }, (_, index) => ({
          id: `card-${index + 1}`,
          title: `Card ${index + 1}`,
          description: 'Scenario',
          honesty: 4,
          justice: 2,
          responsibility: 3,
          category: 'ethics',
          locale: 'ru',
        })),
    });

    await manager.startRound(room);

    manager.submitAnswer(room.id, 'player-1', 'Answer one');
    manager.submitAnswer(room.id, 'player-2', 'Answer two');

    fixedNow += ANSWER_FAST_FORWARD_MS;
    await jest.advanceTimersByTimeAsync(ANSWER_FAST_FORWARD_MS);

    const reviewState = manager.getState(room.id);
    const round = reviewState?.currentRound;
    if (!round) {
      throw new Error('Expected active round during review');
    }

    const answerOne = round.answers.find((item) => item.playerId === 'player-1');
    const answerTwo = round.answers.find((item) => item.playerId === 'player-2');
    if (!answerOne || !answerTwo) {
      throw new Error('Expected answers for both players');
    }

    const assignmentForAnswerOne = round.reviewAssignments.find(
      (item) => item.answerId === answerOne.id,
    );
    const assignmentForAnswerTwo = round.reviewAssignments.find(
      (item) => item.answerId === answerTwo.id,
    );
    if (!assignmentForAnswerOne || !assignmentForAnswerTwo) {
      throw new Error('Expected review assignments for both answers');
    }

    manager.submitRating(room.id, {
      reviewerId: assignmentForAnswerOne.reviewerId,
      answerId: assignmentForAnswerOne.answerId,
      honesty: 4,
      justice: 2,
      responsibility: 3,
    });

    manager.submitRating(room.id, {
      reviewerId: assignmentForAnswerTwo.reviewerId,
      answerId: assignmentForAnswerTwo.answerId,
      honesty: 1.5,
      justice: 0.5,
      responsibility: 2,
    });

    const finalized = manager.endRound(room.id);
    expect(finalized.phase).toBe('results');

    const scores = finalized.scores;
    const playerOneScore = scores.find((score) => score.playerId === 'player-1');
    const playerTwoScore = scores.find((score) => score.playerId === 'player-2');

    expect(playerOneScore).toBeDefined();
    expect(playerTwoScore).toBeDefined();

    expect(playerOneScore?.honestyScore).toBeCloseTo(4);
    expect(playerOneScore?.justiceScore).toBeCloseTo(2);
    expect(playerOneScore?.responsibilityScore).toBeCloseTo(3);
    expect(playerOneScore?.totalPoints).toBeCloseTo(9);

    expect(playerTwoScore?.honestyScore).toBeCloseTo(1.5);
    expect(playerTwoScore?.justiceScore).toBeCloseTo(0.5);
    expect(playerTwoScore?.responsibilityScore).toBeCloseTo(2);
    expect(playerTwoScore?.totalPoints).toBeCloseTo(4);

    const scoreboard = manager.getState(room.id)?.scoreboard ?? [];
    const scoreboardEntry = scoreboard.find(
      (entry) => entry.playerId === 'player-1',
    );
    expect(scoreboardEntry).toBeDefined();
    expect(scoreboardEntry?.totalPoints).toBeCloseTo(9);
    expect(scoreboardEntry?.rounds.at(-1)?.totalPoints).toBeCloseTo(9);
  });

  it('gives equal totals to answers with the same scores in another order', async () => {
    manager = new GameManager({
      now,
      cardProvider: async ({ playerCount }) =>
        Array.from({ length: playerCount }, (_, index) => ({
          id: `card-${index + 1}`,
          title: `Card ${index + 1}`,
          description: 'Be fair',
          honesty: 3,
          justice: 3,
          responsibility: 3,
        })),
    });
    room.players = ['a', 'b', 'c', 'd', 'e', 'f'].map((id, position) =>
      makePlayer(id, { position }),
    );
    await manager.startRound(room);
    manager.submitAnswer(room.id, 'a', 'First answer');
    manager.submitAnswer(room.id, 'b', 'Second answer');
    await jest.advanceTimersByTimeAsync(
      manager.getState(room.id)!.config.answerDurationSec * 1000,
    );

    // Three reviewers each: the averages are 4/3, 5/3 and 1/3 in some order.
    const { answers, reviewAssignments } = manager.getState(room.id)!.currentRound!;
    for (const { id, playerId } of answers) {
      const reviewers = reviewAssignments.filter((item) => item.answerId === id);
      expect(reviewers).toHaveLength(3);
      reviewers.forEach(({ reviewerId, answerId }, index) => {
        const [four, five, one] = [[1, 1, 2], [1, 2, 2], [0, 0, 1]].map(
          (values) => values[index],
        );
        const [honesty, justice, responsibility] =
          playerId === 'a' ? [four, five, one] : [one, four, five];
        manager.submitRating(room.id, {
          reviewerId,
          answerId,
          honesty,
          justice,
          responsibility,
        });
      });
    }
    manager.endRound(room.id);

    const totalOf = (playerId: string) =>
      manager.getState(room.id)!.scoreboard.find((entry) => entry.playerId === playerId)!
        .totalPoints;
    expect(totalOf('a')).toBeCloseTo(10 / 3);
    expect(totalOf('a')).toBe(totalOf('b'));
  });

  describe('starting the next round', () => {
    const cards = jest.fn();

    beforeEach(async () => {
      cards.mockReset();
      cards.mockImplementation(async ({ playerCount }) =>
        Array.from({ length: playerCount }, (_, index) => ({
          id: `card-${index + 1}`,
          title: `Card ${index + 1}`,
          description: 'Be fair',
          honesty: 1,
          justice: 1,
          responsibility: 1,
        })),
      );
      manager = new GameManager({
        now,
        cardProvider: cards,
        defaultConfig: { totalRounds: 2 },
      });
      await manager.startRound(room);
      manager.submitAnswer(room.id, 'player-1', 'First answer');
      manager.endRound(room.id);
    });

    it('keeps the finished round when it fails, and can be repeated', async () => {
      const finalResults = jest.fn();
      manager.on('game:finalResults', finalResults);
      const before = manager.getState(room.id);

      for (const attempt of [1, 2]) {
        cards.mockRejectedValueOnce(new Error(`database is locked ${attempt}`));
        await expect(manager.nextRound(room)).rejects.toThrow(
          `database is locked ${attempt}`,
        );
      }
      // A player who reconnects now sees the results of the finished round.
      expect(manager.getState(room.id)).toEqual(before);

      expect((await manager.nextRound(room))?.roundNumber).toBe(2);
      const state = manager.getState(room.id);
      expect(state?.phase).toBe('answerPhase');
      expect(state?.completedRounds.map((item) => item.roundNumber)).toEqual([
        1,
      ]);

      manager.submitAnswer(room.id, 'player-1', 'Second answer');
      manager.endRound(room.id);
      expect(finalResults).toHaveBeenCalledTimes(1);
      const { rounds, scoreboard } = finalResults.mock.calls[0][0].results;
      expect(rounds.map((item: any) => item.roundNumber)).toEqual([1, 2]);
      expect(scoreboard[0].rounds).toHaveLength(2);
    });

    it('gives a request during a running start the result of that start', async () => {
      const roundStart = jest.fn();
      manager.on('round:start', roundStart);
      cards.mockClear();
      const twice = () =>
        Promise.allSettled([manager.nextRound(room), manager.nextRound(room)]);

      cards.mockRejectedValueOnce(new Error('database is locked'));
      const failed = await twice();
      expect(failed.map((item) => item.status)).toEqual(['rejected', 'rejected']);
      expect(roundStart).not.toHaveBeenCalled();

      const started = await twice();
      expect(
        started.map((item) => item.status === 'fulfilled' && item.value?.roundNumber),
      ).toEqual([2, 2]);
      expect(cards).toHaveBeenCalledTimes(2);
      expect(roundStart).toHaveBeenCalledTimes(1);
      expect(manager.getState(room.id)?.completedRounds).toHaveLength(1);
    });
  });

  it('normalizes pending appeal queue positions', async () => {
    await manager.startRound(room);
    const snapshot = manager.getState(room.id)?.currentRound;
    if (!snapshot) {
      throw new Error('Expected an active round snapshot');
    }

    const roundNumber = snapshot.roundNumber;
    const activeAppeal = makeAppeal({ id: 'appeal-active', roundId: `round-${roundNumber}` });
    const queuedOne = makeAppeal({ id: 'appeal-queue-1', roundId: `round-${roundNumber}` });
    const queuedTwo = makeAppeal({ id: 'appeal-queue-2', roundId: `round-${roundNumber}` });

    expect(manager.setActiveAppeal(room.id, roundNumber, activeAppeal)).toBe(true);
    expect(manager.setActiveAppeal(room.id, roundNumber, queuedOne)).toBe(true);
    expect(manager.setActiveAppeal(room.id, roundNumber, queuedTwo)).toBe(true);

    const updated = manager.getState(room.id)?.currentRound;
    if (!updated) {
      throw new Error('Expected current round data after queuing appeals');
    }

    expect(updated.activeAppeal?.id).toBe('appeal-active');
    expect(updated.activeAppeal?.queuePosition).toBeNull();
    expect(updated.appealQueue.map((item) => item.id)).toEqual([
      'appeal-queue-1',
      'appeal-queue-2',
    ]);
    expect(updated.appealQueue[0].queuePosition).toBe(1);
    expect(updated.appealQueue[1].queuePosition).toBe(2);
  });

  it('promotes the next pending appeal when the active appeal is resolved', async () => {
    await manager.startRound(room);
    const snapshot = manager.getState(room.id)?.currentRound;
    if (!snapshot) {
      throw new Error('Expected an active round snapshot');
    }

    const roundNumber = snapshot.roundNumber;
    const activeAppeal = makeAppeal({ id: 'appeal-primary', roundId: `round-${roundNumber}` });
    const queuedAppeals = ['appeal-next', 'appeal-final'].map((id) =>
      makeAppeal({ id, roundId: `round-${roundNumber}` }),
    );

    expect(manager.setActiveAppeal(room.id, roundNumber, activeAppeal)).toBe(true);
    queuedAppeals.forEach((appeal) =>
      expect(manager.setActiveAppeal(room.id, roundNumber, appeal)).toBe(true),
    );

    const beforeResolution = manager.getState(room.id)?.currentRound;
    if (!beforeResolution || !beforeResolution.activeAppeal) {
      throw new Error('Expected active appeal before resolution');
    }

    const resolvedAppeal = makeAppeal({
      ...beforeResolution.activeAppeal,
      id: beforeResolution.activeAppeal.id,
      status: 'RESOLVED',
      stage: 'RESOLVED',
      resolvedAt: new Date(fixedNow + 1000).toISOString(),
      resolutionNotes: 'approved',
      finalHonesty: 3,
      finalJustice: 2,
      finalResponsibility: 4,
      queuePosition: null,
    });

    expect(manager.resolveAppeal(room.id, roundNumber, resolvedAppeal)).toBe(true);

    const afterResolution = manager.getState(room.id)?.currentRound;
    if (!afterResolution) {
      throw new Error('Expected current round data after resolution');
    }

    expect(afterResolution.activeAppeal?.id).toBe('appeal-next');
    expect(afterResolution.activeAppeal?.queuePosition).toBeNull();
    expect(afterResolution.appealQueue).toHaveLength(1);
    expect(afterResolution.appealQueue[0].id).toBe('appeal-final');
    expect(afterResolution.appealQueue[0].queuePosition).toBe(1);
    expect(afterResolution.appealHistory.some((entry) => entry.id === 'appeal-primary')).toBe(
      true,
    );
  });
});
