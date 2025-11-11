import { RoundEngine } from '../src';
import type {
  RoundAssignmentsMap,
  RoundScenario,
  RoundSettings,
} from '@fairpath/shared';

describe('RoundEngine', () => {
  function createRoundEngine() {
    let idCounter = 0;
    const idFactory = () => `${++idCounter}`;
    const initialNow = new Date('2025-01-01T00:00:00.000Z');
    let now = initialNow.getTime();
    const clock = () => new Date(now);

    const participants = [
      {
        playerId: 'player-1',
        displayName: 'Player 1',
        avatarUrl: undefined,
        isHost: true,
        order: 0,
      },
      {
        playerId: 'player-2',
        displayName: 'Player 2',
        avatarUrl: undefined,
        isHost: false,
        order: 1,
      },
    ];

    const assignments: RoundAssignmentsMap = {
      'player-1': {
        cardId: 'card-1',
        title: 'Card One',
        prompt: 'Prompt for player one',
        category: 'HONESTY',
        difficulty: 'EASY',
        locale: 'ru',
        targetPlayerId: 'player-2',
        guidance: null,
        followUpQuestions: undefined,
        payload: null,
        impact: {
          honesty: 2,
          fairness: 1,
          responsibility: 0,
        },
        maxScore: 3,
      },
      'player-2': {
        cardId: 'card-2',
        title: 'Card Two',
        prompt: 'Prompt for player two',
        category: 'RESPONSIBILITY',
        difficulty: 'MEDIUM',
        locale: 'ru',
        targetPlayerId: 'player-1',
        guidance: null,
        followUpQuestions: undefined,
        payload: null,
        impact: {
          honesty: 1,
          fairness: 1,
          responsibility: 2,
        },
        maxScore: 4,
      },
    };

    const scenario: RoundScenario = {
      id: 'scenario-1',
      cardId: 'card-1',
      title: 'Shared Scenario',
      prompt: 'Shared prompt',
      category: 'HONESTY',
      difficulty: 'EASY',
      locale: 'ru',
      metadata: {
        assignmentsIssuedAt: initialNow.toISOString(),
      },
    };

    const settings: RoundSettings = {
      durations: {
        collectSec: 60,
        reviewSec: 90,
        breakSec: 30,
      },
      allowSelfVote: true,
      allowComments: true,
      revealAuthorsOnReview: true,
      scoring: {
        minimumVotesToScore: 1,
        allowNegativeScores: false,
        voteWeights: {
          approve: 1,
          neutral: 0,
          reject: -1,
        },
        virtueWeights: {
          honesty: 1,
          fairness: 1,
          responsibility: 1,
        },
      },
    };

    const engine = new RoundEngine({
      roundId: 'round-1',
      roomId: 'room-1',
      roundNumber: 1,
      hostId: 'player-1',
      activePlayerId: 'player-1',
      scenario,
      participants,
      settings,
      metadata: {
        assignments,
        assignmentsIssuedAt: initialNow.toISOString(),
      },
      clock,
      idFactory,
    });

    const advanceTime = (ms: number) => {
      now += ms;
    };

    return {
      engine,
      advanceTime,
      advanceToReview: () => {
        const state = engine.getState();
        engine.startCollecting();
        for (const participant of state.participants) {
          engine.submitAnswer({
            roomId: state.roomId,
            roundId: state.roundId,
            playerId: participant.playerId,
            text: `Answer from ${participant.playerId}`,
          });
        }
        engine.startReview();
      },
      advanceToScoring: () => {
        const state = engine.getState();
        engine.startCollecting();
        for (const participant of state.participants) {
          engine.submitAnswer({
            roomId: state.roomId,
            roundId: state.roundId,
            playerId: participant.playerId,
            text: `Answer from ${participant.playerId}`,
          });
        }
        engine.startReview();
        // Submit all votes
        for (const participant of state.participants) {
          const targetPlayerId =
            assignments[participant.playerId]?.targetPlayerId;
          if (targetPlayerId) {
            const targetAnswer =
              state.answers.find((a) => a.authorId === targetPlayerId) ||
              engine
                .getState()
                .answers.find((a) => a.authorId === targetPlayerId);
            if (targetAnswer) {
              engine.submitVote({
                roomId: state.roomId,
                roundId: state.roundId,
                playerId: participant.playerId,
                answerId: targetAnswer.id,
                value: 'APPROVE',
              });
            }
          }
        }
        // Advance to SCORING phase
        engine.advancePhase({
          roomId: state.roomId,
          roundId: state.roundId,
          targetPhase: 'SCORING',
          force: true,
        });
      },
      assignments,
    };
  }

  it('enforces personalized assignment when casting votes', () => {
    const { engine, assignments, advanceToReview } = createRoundEngine();
    advanceToReview();

    const votingState = engine.getState();
    const ownAnswer = votingState.answers.find(
      (answer) => answer.authorId === 'player-1',
    );
    const assignedTarget = assignments['player-1'];
    const targetAnswer = votingState.answers.find(
      (answer) => answer.authorId === assignedTarget.targetPlayerId,
    );

    expect(ownAnswer).toBeDefined();
    expect(targetAnswer).toBeDefined();

    expect(() => {
      engine.submitVote({
        roomId: votingState.roomId,
        roundId: votingState.roundId,
        playerId: 'player-1',
        answerId: ownAnswer!.id,
        value: 'APPROVE',
      });
    }).toThrowError('vote_assignment_mismatch');

    const voteResult = engine.submitVote({
      roomId: votingState.roomId,
      roundId: votingState.roundId,
      playerId: 'player-1',
      answerId: targetAnswer!.id,
      value: 'APPROVE',
    });

    expect(voteResult.votes).toHaveLength(1);
    expect(voteResult.votes[0]).toMatchObject({
      voterId: 'player-1',
      answerId: targetAnswer!.id,
      value: 'APPROVE',
    });
  });

  it('stores allocations for submitted votes and normalises weight/value', () => {
    const { engine, assignments, advanceToReview } = createRoundEngine();
    advanceToReview();

    const votingState = engine.getState();
    const assignedTarget = assignments['player-1'];
    const targetAnswer = votingState.answers.find(
      (answer) => answer.authorId === assignedTarget.targetPlayerId,
    );

    expect(targetAnswer).toBeDefined();

    const payload = engine.submitVote({
      roomId: votingState.roomId,
      roundId: votingState.roundId,
      playerId: 'player-1',
      answerId: targetAnswer!.id,
      value: 'NEUTRAL',
      weight: 0,
      allocations: {
        honesty: 2,
        fairness: 1,
      },
    });

    const storedVote = payload.votes.find(
      (vote) => vote.voterId === 'player-1',
    );
    expect(storedVote).toBeDefined();
    expect(storedVote?.value).toBe('APPROVE');
    expect(storedVote?.weight).toBe(3);
    expect(storedVote?.allocations).toEqual(
      expect.objectContaining({ honesty: 2, fairness: 1 }),
    );
  });

  it('allows allocating across multiple virtues even when assignment maxScore is lower than impact sum', () => {
    const { engine, assignments, advanceToReview } = createRoundEngine();
    assignments['player-1'].maxScore = 1;
    assignments['player-1'].impact = {
      honesty: 1,
      fairness: 1,
      responsibility: 0,
    };
    advanceToReview();

    const votingState = engine.getState();
    const assignedTarget = assignments['player-1'];
    const targetAnswer = votingState.answers.find(
      (answer) => answer.authorId === assignedTarget.targetPlayerId,
    );

    expect(targetAnswer).toBeDefined();

    const payload = engine.submitVote({
      roomId: votingState.roomId,
      roundId: votingState.roundId,
      playerId: 'player-1',
      answerId: targetAnswer!.id,
      value: 'NEUTRAL',
      weight: 0,
      allocations: {
        honesty: 1,
        fairness: 1,
      },
    });

    const storedVote = payload.votes.find(
      (vote) => vote.voterId === 'player-1',
    );
    expect(storedVote).toBeDefined();
    expect(storedVote?.value).toBe('APPROVE');
    expect(storedVote?.weight).toBe(2);
    expect(storedVote?.allocations).toEqual(
      expect.objectContaining({ honesty: 1, fairness: 1 }),
    );
  });

  it('shortens the review timer to five seconds once every assignment vote is submitted', () => {
    const { engine, advanceToReview } = createRoundEngine();
    advanceToReview();

    const reviewState = engine.getState();
    expect(reviewState.phase).toBe('REVIEW');
    const originalDeadline = Date.parse(reviewState.phaseEndsAt!);

    const targetForPlayer1 = reviewState.answers.find(
      (answer) => answer.authorId === 'player-2',
    );
    const targetForPlayer2 = reviewState.answers.find(
      (answer) => answer.authorId === 'player-1',
    );

    expect(targetForPlayer1).toBeDefined();
    expect(targetForPlayer2).toBeDefined();

    engine.submitVote({
      roomId: reviewState.roomId,
      roundId: reviewState.roundId,
      playerId: 'player-1',
      answerId: targetForPlayer1!.id,
      value: 'APPROVE',
      weight: 1,
    });

    const afterFirstVote = engine.getState();
    expect(Date.parse(afterFirstVote.phaseEndsAt!)).toBe(originalDeadline);

    engine.submitVote({
      roomId: reviewState.roomId,
      roundId: reviewState.roundId,
      playerId: 'player-2',
      answerId: targetForPlayer2!.id,
      value: 'APPROVE',
      weight: 1,
    });

    const afterSecondVote = engine.getState();
    const shortenedDeadline = Date.parse(afterSecondVote.phaseEndsAt!);
    const updatedAtMs = Date.parse(afterSecondVote.updatedAt);

    expect(shortenedDeadline).toBeLessThan(originalDeadline);
    expect(shortenedDeadline - updatedAtMs).toBeLessThanOrEqual(5_000);
    expect(shortenedDeadline - updatedAtMs).toBeGreaterThan(0);
    expect(afterSecondVote.timers.review?.endsAt).toBe(
      afterSecondVote.phaseEndsAt,
    );
    expect(afterSecondVote.timers.review?.remainingMs).toBeLessThanOrEqual(
      5_000,
    );
  });

  it('reveals answers as review begins and tracks voting timer', () => {
    const { engine } = createRoundEngine();
    const baseState = engine.getState();

    engine.startCollecting();
    engine.submitAnswer({
      roomId: baseState.roomId,
      roundId: baseState.roundId,
      playerId: 'player-1',
      text: 'Answer from player one',
    });
    engine.submitAnswer({
      roomId: baseState.roomId,
      roundId: baseState.roundId,
      playerId: 'player-2',
      text: 'Answer from player two',
    });

    const collectingState = engine.getState();
    expect(collectingState.phase).toBe('COLLECTING');
    expect(
      collectingState.answers.every((answer) => answer.revealedAt == null),
    ).toBe(true);

    engine.startReview();
    const reviewState = engine.getState();
    expect(reviewState.phase).toBe('REVIEW');
    expect(reviewState.answers.every((answer) => answer.revealedAt)).toBe(true);
    expect(reviewState.timers.review).toBeDefined();
  });

  it('allows hosts to resolve pending appeals and records resolver metadata', () => {
    const { engine, advanceToScoring } = createRoundEngine();
    advanceToScoring();

    const scoringState = engine.getState();
    const targetAnswer = scoringState.answers.find(
      (answer) => answer.authorId === 'player-2',
    );
    expect(targetAnswer).toBeDefined();

    const appeal = engine.submitAppeal({
      roomId: scoringState.roomId,
      roundId: scoringState.roundId,
      answerId: targetAnswer!.id,
      playerId: 'player-2',
      tone: 'calm',
      reason: 'please reconsider',
    });

    const resolved = engine.resolveAppeal({
      roomId: scoringState.roomId,
      roundId: scoringState.roundId,
      appealId: appeal.id,
      playerId: 'player-1',
      status: 'RESOLVED',
      notes: 'Verified and approved',
    });

    expect(resolved.status).toBe('RESOLVED');
    expect(resolved.resolutionNotes).toBe('Verified and approved');
    expect(resolved.resolvedBy).toBe('player-1');
    expect(resolved.resolvedByDisplayName).toBe('Player 1');
    expect(resolved.resolvedAt).toBeDefined();

    const stateAfter = engine.getState();
    const storedAppeal = stateAfter.appeals.find(
      (item) => item.id === appeal.id,
    );
    expect(storedAppeal?.status).toBe('RESOLVED');
    expect(storedAppeal?.resolvedBy).toBe('player-1');

    const timelineEvent = stateAfter.timeline.find(
      (event) => event.type === 'appeal_resolved',
    );
    expect(timelineEvent).toBeDefined();
    expect(timelineEvent?.payload).toMatchObject({
      appealId: appeal.id,
      answerId: targetAnswer!.id,
      status: 'RESOLVED',
    });
  });

  it('shortens the collect timer to five seconds once everyone answers', () => {
    const { engine, advanceTime } = createRoundEngine();
    engine.startCollecting();

    const collectingState = engine.getState();
    expect(collectingState.phase).toBe('COLLECTING');
    expect(collectingState.phaseEndsAt).toBeTruthy();
    const originalDeadline = Date.parse(collectingState.phaseEndsAt!);

    engine.submitAnswer({
      roomId: collectingState.roomId,
      roundId: collectingState.roundId,
      playerId: 'player-1',
      text: 'First answer',
    });

    const afterFirstAnswer = engine.getState();
    expect(Date.parse(afterFirstAnswer.phaseEndsAt!)).toBe(originalDeadline);

    advanceTime(30_000);
    engine.submitAnswer({
      roomId: collectingState.roomId,
      roundId: collectingState.roundId,
      playerId: 'player-2',
      text: 'Second answer',
    });

    const afterSecondAnswer = engine.getState();
    const newDeadline = Date.parse(afterSecondAnswer.phaseEndsAt!);
    const updatedAt = Date.parse(afterSecondAnswer.updatedAt);

    expect(newDeadline).toBeLessThan(originalDeadline);
    expect(newDeadline - updatedAt).toBe(5_000);
  });

  it('keeps the shortened timer when answers are edited after completion', () => {
    const { engine, advanceTime } = createRoundEngine();
    engine.startCollecting();
    const state = engine.getState();

    engine.submitAnswer({
      roomId: state.roomId,
      roundId: state.roundId,
      playerId: 'player-1',
      text: 'First answer',
    });

    advanceTime(30_000);
    engine.submitAnswer({
      roomId: state.roomId,
      roundId: state.roundId,
      playerId: 'player-2',
      text: 'Second answer',
    });

    const afterCompletion = engine.getState();
    const shortenedDeadline = Date.parse(afterCompletion.phaseEndsAt!);

    advanceTime(2_000);
    engine.submitAnswer({
      roomId: state.roomId,
      roundId: state.roundId,
      playerId: 'player-2',
      text: 'Updated second answer',
    });

    const afterUpdate = engine.getState();
    const deadlineAfterUpdate = Date.parse(afterUpdate.phaseEndsAt!);

    expect(deadlineAfterUpdate).toBe(shortenedDeadline);
  });
});
