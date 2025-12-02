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

describe('RoundEngine - Scoring and Appeals', () => {
  function createRoundEngine(roundNumber = 1) {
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
      {
        playerId: 'player-3',
        displayName: 'Player 3',
        avatarUrl: undefined,
        isHost: false,
        order: 2,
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
          honesty: 3,
          fairness: 2,
          responsibility: 1,
        },
        maxScore: 6,
      },
      'player-2': {
        cardId: 'card-2',
        title: 'Card Two',
        prompt: 'Prompt for player two',
        category: 'FAIRNESS',
        difficulty: 'MEDIUM',
        locale: 'ru',
        targetPlayerId: 'player-3',
        guidance: null,
        followUpQuestions: undefined,
        payload: null,
        impact: {
          honesty: 2,
          fairness: 3,
          responsibility: 1,
        },
        maxScore: 6,
      },
      'player-3': {
        cardId: 'card-3',
        title: 'Card Three',
        prompt: 'Prompt for player three',
        category: 'RESPONSIBILITY',
        difficulty: 'HARD',
        locale: 'ru',
        targetPlayerId: 'player-1',
        guidance: null,
        followUpQuestions: undefined,
        payload: null,
        impact: {
          honesty: 1,
          fairness: 2,
          responsibility: 3,
        },
        maxScore: 6,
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
      allowSelfVote: false,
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
      roundId: `round-${roundNumber}`,
      roomId: 'room-1',
      roundNumber,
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
      participants,
      assignments,
      submitAllAnswers: () => {
        const state = engine.getState();
        for (const participant of state.participants) {
          engine.submitAnswer({
            roomId: state.roomId,
            roundId: state.roundId,
            playerId: participant.playerId,
            text: `Answer from ${participant.playerId} in round ${roundNumber}`,
            attachments: [],
          });
        }
      },
      submitAllVotes: () => {
        const state = engine.getState();
        for (const participant of state.participants) {
          const assignment = assignments[participant.playerId];
          if (assignment) {
            const targetAnswer = state.answers.find(
              (a) => a.authorId === assignment.targetPlayerId,
            );
            if (targetAnswer) {
              engine.submitVote({
                roomId: state.roomId,
                roundId: state.roundId,
                playerId: participant.playerId,
                answerId: targetAnswer.id,
                value: 'APPROVE',
                weight: assignment.maxScore,
              });
            }
          }
        }
      },
    };
  }

  describe('Score Calculation Consistency', () => {
    it('calculates scores correctly from raw votes', () => {
      const { engine, submitAllAnswers, submitAllVotes } = createRoundEngine();

      engine.startCollecting();
      submitAllAnswers();
      
      const afterAnswers = engine.getState();
      expect(afterAnswers.answers).toHaveLength(3);

      engine.startReview();
      submitAllVotes();

      const afterVotes = engine.getState();
      expect(afterVotes.votes).toHaveLength(3);

      // Verify vote breakdown before finalization
      const votesSnapshot = engine.getVotesSnapshot();
      expect(votesSnapshot.breakdown).toBeDefined();

      // Finalize round and verify scores
      const summary = engine.finalizeRound();
      
      expect(summary.answerScores).toHaveLength(3);
      expect(summary.scores).toHaveLength(3);

      // Verify each answer got exactly one vote with maxScore weight
      for (const answerScore of summary.answerScores) {
        expect(answerScore.breakdown.approve).toBe(6);
        expect(answerScore.breakdown.neutral).toBe(0);
        expect(answerScore.breakdown.reject).toBe(0);
        expect(answerScore.totalScore).toBe(6); // 6 * 1 (approve weight)
      }

      // Verify scoreboard sums virtues correctly
      for (const scoreEntry of summary.scores) {
        // Each player gets total score (6) * each virtue weight (1) = 6 for each virtue
        expect(scoreEntry.total).toBe(18); // 6 * (1 + 1 + 1)
        expect(scoreEntry.honesty).toBe(6);
        expect(scoreEntry.fairness).toBe(6);
        expect(scoreEntry.responsibility).toBe(6);
      }
    });

    it('handles repeated vote submissions without accumulation', () => {
      const { engine, submitAllAnswers, assignments } = createRoundEngine();

      engine.startCollecting();
      submitAllAnswers();
      engine.startReview();

      const state = engine.getState();
      const player1Assignment = assignments['player-1'];
      const targetAnswer = state.answers.find(
        (a) => a.authorId === player1Assignment.targetPlayerId,
      );
      expect(targetAnswer).toBeDefined();

      // Submit vote with weight 3
      engine.submitVote({
        roomId: state.roomId,
        roundId: state.roundId,
        playerId: 'player-1',
        answerId: targetAnswer!.id,
        value: 'APPROVE',
        weight: 3,
      });

      let votesSnapshot = engine.getVotesSnapshot();
      let breakdown = votesSnapshot.breakdown[targetAnswer!.id];
      expect(breakdown.approve).toBe(3);
      expect(breakdown.totalWeight).toBe(3);

      // Re-submit vote with different weight - should replace, not accumulate
      engine.submitVote({
        roomId: state.roomId,
        roundId: state.roundId,
        playerId: 'player-1',
        answerId: targetAnswer!.id,
        value: 'APPROVE',
        weight: 5,
      });

      votesSnapshot = engine.getVotesSnapshot();
      breakdown = votesSnapshot.breakdown[targetAnswer!.id];
      expect(breakdown.approve).toBe(5); // Should be 5, not 8
      expect(breakdown.totalWeight).toBe(5); // Should be 5, not 8

      // Change to NEUTRAL
      engine.submitVote({
        roomId: state.roomId,
        roundId: state.roundId,
        playerId: 'player-1',
        answerId: targetAnswer!.id,
        value: 'NEUTRAL',
        weight: 0,
      });

      votesSnapshot = engine.getVotesSnapshot();
      breakdown = votesSnapshot.breakdown[targetAnswer!.id];
      expect(breakdown.approve).toBe(0); // Should be 0
      expect(breakdown.neutral).toBe(0); // NEUTRAL with weight 0
      expect(breakdown.totalWeight).toBe(0); // Should be 0
    });

    it('recalculates scores correctly after appeal resolution', () => {
      const { engine, submitAllAnswers, submitAllVotes } = createRoundEngine();

      engine.startCollecting();
      submitAllAnswers();
      engine.startReview();
      submitAllVotes();

      const beforeFinalize = engine.getState();
      const targetAnswer = beforeFinalize.answers.find(
        (a) => a.authorId === 'player-2',
      );
      expect(targetAnswer).toBeDefined();

      // Advance to SCORING
      engine.advancePhase({
        roomId: beforeFinalize.roomId,
        roundId: beforeFinalize.roundId,
        targetPhase: 'SCORING',
        force: true,
      });

      const summary1 = engine.finalizeRound();
      const originalScore = summary1.answerScores.find(
        (s) => s.answerId === targetAnswer!.id,
      );
      expect(originalScore).toBeDefined();
      expect(originalScore!.totalScore).toBe(6);

      // Submit appeal to change score
      const appeal = engine.submitAppeal({
        roomId: beforeFinalize.roomId,
        roundId: beforeFinalize.roundId,
        answerId: targetAnswer!.id,
        playerId: 'player-2',
        tone: 'calm',
        reason: 'Score should be higher',
      });

      // Resolve appeal with new score
      engine.resolveAppeal({
        roomId: beforeFinalize.roomId,
        roundId: beforeFinalize.roundId,
        appealId: appeal.id,
        playerId: 'player-1',
        status: 'RESOLVED',
        finalScore: 10, // Changed from 6 to 10
        notes: 'Appeal granted',
      });

      const finalState = engine.getState();
      expect(finalState.summary).toBeDefined();
      
      const updatedScore = finalState.summary!.answerScores.find(
        (s) => s.answerId === targetAnswer!.id,
      );
      expect(updatedScore).toBeDefined();
      expect(updatedScore!.totalScore).toBe(10); // Should be 10, not accumulated

      // Verify scoreboard was recalculated
      const updatedScoreboard = finalState.summary!.scores.find(
        (s) => s.playerId === 'player-2',
      );
      expect(updatedScoreboard).toBeDefined();
      expect(updatedScoreboard!.total).toBe(30); // 10 * 3 virtues
    });
  });

  describe('Raw Data Logging and Verification', () => {
    it('preserves raw vote data through finalization', () => {
      const { engine, submitAllAnswers, submitAllVotes } = createRoundEngine();

      engine.startCollecting();
      submitAllAnswers();
      engine.startReview();
      submitAllVotes();

      const beforeFinalize = engine.getState();
      const votesBefore = [...beforeFinalize.votes];
      const answersBefore = [...beforeFinalize.answers];

      engine.advancePhase({
        roomId: beforeFinalize.roomId,
        roundId: beforeFinalize.roundId,
        targetPhase: 'SCORING',
        force: true,
      });

      engine.finalizeRound();

      const afterFinalize = engine.getState();
      
      // Votes should be preserved
      expect(afterFinalize.votes).toHaveLength(votesBefore.length);
      expect(afterFinalize.votes).toEqual(votesBefore);

      // Answers should be preserved
      expect(afterFinalize.answers).toHaveLength(answersBefore.length);
      expect(afterFinalize.answers).toEqual(answersBefore);
    });

    it('logs vote breakdown correctly for verification', () => {
      const { engine, submitAllAnswers, assignments } = createRoundEngine();

      engine.startCollecting();
      submitAllAnswers();
      engine.startReview();

      const state = engine.getState();

      // Submit specific votes with known values
      const player1Target = state.answers.find(
        (a) => a.authorId === assignments['player-1'].targetPlayerId,
      );
      const player2Target = state.answers.find(
        (a) => a.authorId === assignments['player-2'].targetPlayerId,
      );

      engine.submitVote({
        roomId: state.roomId,
        roundId: state.roundId,
        playerId: 'player-1',
        answerId: player1Target!.id,
        value: 'APPROVE',
        weight: 4,
      });

      engine.submitVote({
        roomId: state.roomId,
        roundId: state.roundId,
        playerId: 'player-2',
        answerId: player2Target!.id,
        value: 'APPROVE',
        weight: 3,
      });

      const votesSnapshot = engine.getVotesSnapshot();
      
      // Verify breakdown for player-2's answer
      const player2Breakdown = votesSnapshot.breakdown[player1Target!.id];
      expect(player2Breakdown).toBeDefined();
      expect(player2Breakdown.approve).toBe(4);
      expect(player2Breakdown.totalWeight).toBe(4);

      // Verify breakdown for player-3's answer
      const player3Breakdown = votesSnapshot.breakdown[player2Target!.id];
      expect(player3Breakdown).toBeDefined();
      expect(player3Breakdown.approve).toBe(3);
      expect(player3Breakdown.totalWeight).toBe(3);
    });
  });

  describe('Multi-Round Appeal Scenarios', () => {
    it('does not affect other rounds when resolving appeal in one round', () => {
      // NOTE: This test creates independent RoundEngine instances to verify round isolation.
      // In the real system (gameLogic.ts), a single GameManager handles multiple rounds,
      // but round data is still isolated via Maps indexed by roundNumber.
      // This test verifies the RoundEngine contract: each instance manages only its own data.
      const round1 = createRoundEngine(1);
      const round2 = createRoundEngine(2);

      // Complete round 1
      round1.engine.startCollecting();
      round1.submitAllAnswers();
      round1.engine.startReview();
      round1.submitAllVotes();
      round1.engine.advancePhase({
        roomId: round1.engine.getState().roomId,
        roundId: round1.engine.getState().roundId,
        targetPhase: 'SCORING',
        force: true,
      });
      const summary1 = round1.engine.finalizeRound();

      // Complete round 2
      round2.engine.startCollecting();
      round2.submitAllAnswers();
      round2.engine.startReview();
      round2.submitAllVotes();
      round2.engine.advancePhase({
        roomId: round2.engine.getState().roomId,
        roundId: round2.engine.getState().roundId,
        targetPhase: 'SCORING',
        force: true,
      });
      const summary2 = round2.engine.finalizeRound();

      // Get original scores
      const round1OriginalScore = summary1.answerScores[0].totalScore;
      const round2OriginalScore = summary2.answerScores[0].totalScore;

      // Submit and resolve appeal in round 1
      const round1State = round1.engine.getState();
      const round1Answer = round1State.answers[0];
      
      const appeal = round1.engine.submitAppeal({
        roomId: round1State.roomId,
        roundId: round1State.roundId,
        answerId: round1Answer.id,
        playerId: round1Answer.authorId,
        tone: 'calm',
        reason: 'Score adjustment needed',
      });

      round1.engine.resolveAppeal({
        roomId: round1State.roomId,
        roundId: round1State.roundId,
        appealId: appeal.id,
        playerId: 'player-1',
        status: 'RESOLVED',
        finalScore: 12, // Changed from 6 to 12
        notes: 'Appeal granted',
      });

      // Verify round 1 was updated
      const round1Updated = round1.engine.getState();
      const round1NewScore = round1Updated.summary!.answerScores[0].totalScore;
      expect(round1NewScore).toBe(12);
      expect(round1NewScore).not.toBe(round1OriginalScore);

      // Verify round 2 was NOT affected
      const round2Final = round2.engine.getState();
      const round2FinalScore = round2Final.summary!.answerScores[0].totalScore;
      expect(round2FinalScore).toBe(round2OriginalScore);
      expect(round2FinalScore).toBe(6); // Should remain unchanged
    });
  });
});
