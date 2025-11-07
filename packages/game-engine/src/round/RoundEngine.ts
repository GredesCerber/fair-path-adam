import type {
  AdvanceRoundPhaseCommand,
  RoundAssignmentDetails,
  RoundAssignmentsMap,
  AnswerScore,
  AnswerSubmittedPayload,
  RoundAnswer,
  RoundBootstrap,
  RoundPhase,
  RoundAppeal,
  RoundAppealTone,
  RoundAppealRequestPayload,
  RoundAppealResolvePayload,
  RoundAppealCommentCommand,
  RoundAppealVoteCommand,
  RoundAppealAdvanceCommand,
  RoundAppealDiscussionMessage,
  RoundAppealVote,
  RoundAppealVoteChoice,
  RoundAppealStage,
  RoundResultsPayload,
  RoundScoreDelta,
  RoundState,
  RoundSummary,
  RoundTimerSnapshot,
  RoundTimelineEventType,
  RoundVote,
  RoundVoteBreakdown,
  RoundVoteValue,
  RoundVoteAllocations,
  SubmitAnswerCommand,
  SubmitVoteCommand,
  TimerWindow,
  VotesUpdatedPayload,
} from '@fairpath/shared';

interface RoundEngineOptions extends RoundBootstrap {
  idFactory?: () => string;
  clock?: () => Date;
}

type Participant = RoundBootstrap['participants'][number];

type TimelinePayload = Record<string, unknown>;

type TimerSlot = 'collect' | 'review' | 'break';

const EARLY_COMPLETION_BUFFER_MS = 5_000;
const VIRTUE_KEYS: Array<keyof RoundAssignmentDetails['impact']> = [
  'honesty',
  'fairness',
  'responsibility',
];
const ALLOWED_APPEAL_TONES: RoundAppealTone[] = ['calm', 'diplomatic', 'firm'];

export class RoundEngine {
  private state: RoundState;
  private readonly idFactory: () => string;
  private readonly clock: () => Date;
  private readonly participants: Map<string, Participant>;

  constructor(config: RoundEngineOptions) {
    this.clock = config.clock ?? (() => new Date());
    this.idFactory =
      config.idFactory ?? (() => Math.random().toString(36).slice(2, 10));

    const participants = [...config.participants].sort(
      (a, b) => a.order - b.order,
    );
    this.participants = new Map(
      participants.map((participant) => [participant.playerId, participant]),
    );

    const createdAt = config.startedAt ?? this.nowIso();

    this.state = {
      roundId: config.roundId,
      roomId: config.roomId,
      roundNumber: config.roundNumber,
      hostId: config.hostId,
      activePlayerId: config.activePlayerId,
      scenario: config.scenario,
      participants,
      phase: 'SETUP',
      phaseStartedAt: createdAt,
      phaseEndsAt: null,
      phaseVersion: 1,
      settings: config.settings,
      answers: [],
      votes: [],
      timeline: [],
      timers: { version: 0 },
      appeals: config.appeals ? [...config.appeals] : [],
      summary: undefined,
      createdAt,
      updatedAt: createdAt,
      metadata: config.metadata ? { ...config.metadata } : undefined,
    };

    this.appendTimeline('phase_changed', {
      from: null,
      to: 'SETUP',
      phaseVersion: this.state.phaseVersion,
    });
  }

  getState(): RoundState {
    return this.state;
  }

  startCollecting(durationSec?: number): RoundState {
    this.ensurePhase('SETUP');

    const now = this.clock();
    const timestamp = now.toISOString();
    const collectDeadline = this.computeDeadlineFrom(
      now,
      durationSec ?? this.state.settings.durations.collectSec,
    );

    this.transitionTo('COLLECTING', { expiresAt: collectDeadline }, timestamp);
    const collectTimer = this.createTimerWindow(timestamp, collectDeadline);
    this.updateState(
      {
        timers: this.mergeTimers(timestamp, {
          collect: collectTimer,
          review: null,
          break: null,
        }),
      },
      timestamp,
    );

    return this.state;
  }

  submitAnswer(command: SubmitAnswerCommand): AnswerSubmittedPayload {
    this.ensurePhase('COLLECTING');
    const participant = this.ensureParticipant(command.playerId);

    const trimmed = command.text.trim();
    if (trimmed.length === 0) {
      throw new Error('Answer text cannot be empty');
    }

    const timestamp = this.nowIso();
    const hadAllAnswersBefore = this.hasAllParticipantsAnswered(
      this.state.answers,
    );
    const answers = [...this.state.answers];
    const existingIndex = answers.findIndex(
      (answer) => answer.authorId === command.playerId,
    );

    const baseAnswer: RoundAnswer | undefined =
      existingIndex >= 0 ? answers[existingIndex] : undefined;
    const answerId = baseAnswer?.id ?? this.nextId('ans');

    const answer: RoundAnswer = {
      id: answerId,
      authorId: command.playerId,
      text: trimmed,
      attachments: command.attachments ? [...command.attachments] : [],
      createdAt: baseAnswer?.createdAt ?? timestamp,
      updatedAt: timestamp,
      isAnonymous: true,
      revision: baseAnswer ? (baseAnswer.revision ?? 0) + 1 : 0,
      revealedAt: baseAnswer?.revealedAt ?? null,
    };

    if (existingIndex >= 0) {
      answers[existingIndex] = answer;
    } else {
      answers.push(answer);
    }

    this.updateState({ answers }, timestamp);

    const hasAllAnswersNow = this.hasAllParticipantsAnswered(answers);
    if (!hadAllAnswersBefore && hasAllAnswersNow) {
      this.shortenCollectTimer(timestamp);
    }
    this.appendTimeline(
      existingIndex >= 0 ? 'answer_updated' : 'answer_submitted',
      {
        answerId,
        playerId: participant.playerId,
        attachments: answer.attachments?.length ?? 0,
      },
      participant.playerId,
      timestamp,
    );

    return {
      roomId: this.state.roomId,
      roundId: this.state.roundId,
      answer,
      totalAnswers: answers.length,
    };
  }

  startReview(durationSec?: number): RoundState {
    this.ensurePhase('COLLECTING');

    const now = this.clock();
    const timestamp = now.toISOString();
    const reviewDeadline = this.computeDeadlineFrom(
      now,
      durationSec ?? this.state.settings.durations.reviewSec,
    );

    this.revealAnswers(timestamp);
    this.appendTimeline(
      'answer_revealed',
      {
        answerIds: this.state.answers.map((answer) => answer.id),
      },
      undefined,
      timestamp,
    );

    this.transitionTo('REVIEW', { expiresAt: reviewDeadline }, timestamp);
    const reviewTimer = this.createTimerWindow(timestamp, reviewDeadline);
    this.updateState(
      {
        timers: this.mergeTimers(timestamp, {
          collect: null,
          review: reviewTimer,
          break: null,
        }),
      },
      timestamp,
    );

    return this.state;
  }

  revealAnswers(timestamp: string): void {
    const answers = this.state.answers.map((answer) =>
      answer.revealedAt ? answer : { ...answer, revealedAt: timestamp },
    );
    this.updateState({ answers }, timestamp);
  }

  submitVote(command: SubmitVoteCommand): VotesUpdatedPayload {
    this.ensurePhase('REVIEW');
    this.ensureParticipant(command.playerId);

    const assignment = this.getAssignmentFor(command.playerId);

    const answer = this.state.answers.find(
      (item) => item.id === command.answerId,
    );
    if (!answer) {
      throw new Error('Answer not found');
    }

    if (
      !this.state.settings.allowSelfVote &&
      answer.authorId === command.playerId
    ) {
      throw new Error('Self voting is disabled for this round');
    }

    if (assignment) {
      const targetAnswer = this.state.answers.find(
        (item) => item.authorId === assignment.targetPlayerId,
      );
      if (!targetAnswer) {
        throw Object.assign(new Error('target_answer_missing'), {
          statusCode: 409,
          code: 'target_answer_missing',
        });
      }

      if (targetAnswer.id !== command.answerId) {
        throw Object.assign(new Error('vote_assignment_mismatch'), {
          statusCode: 403,
          code: 'vote_assignment_mismatch',
        });
      }
    }

    const scoring = this.state.settings.scoring;
    const allowNegative = scoring.allowNegativeScores;
    const virtueLimits = this.resolveVirtueLimits(assignment ?? null);
    const positiveCapacity = this.computePositiveCapacity(virtueLimits);
    const fallbackApproveWeight = Math.max(0, scoring.voteWeights.approve ?? 0);
    const baseMaxScore = assignment?.maxScore ?? fallbackApproveWeight;
    const maxScore = Math.max(1, baseMaxScore, positiveCapacity);
    const minScore = allowNegative ? -maxScore : 0;

    const usingAllocations = command.allocations != null;
    const normalizedAllocations = usingAllocations
      ? this.normalizeAllocations(
          command.allocations ?? null,
          virtueLimits,
          allowNegative,
        )
      : null;

    let voteValue: RoundVoteValue = command.value;
    let voteWeight = 0;
    let allocationsSnapshot: RoundVoteAllocations | null = null;

    if (normalizedAllocations) {
      let { positive, negative, total } = this.computeAllocationTotals(
        normalizedAllocations,
      );

      if (positive > maxScore) {
        throw Object.assign(new Error('vote_weight_exceeds_assignment'), {
          statusCode: 403,
          code: 'vote_weight_exceeds_assignment',
        });
      }

      if (!allowNegative && negative < 0) {
        for (const key of VIRTUE_KEYS) {
          if ((normalizedAllocations[key] ?? 0) < 0) {
            normalizedAllocations[key] = 0;
          }
        }
        ({ positive, negative, total } = this.computeAllocationTotals(
          normalizedAllocations,
        ));
      } else if (allowNegative && negative < minScore) {
        throw Object.assign(new Error('vote_weight_exceeds_assignment'), {
          statusCode: 403,
          code: 'vote_weight_exceeds_assignment',
        });
      }

      const boundedTotal = Math.max(minScore, Math.min(maxScore, total));

      if (boundedTotal > 0) {
        voteValue = 'APPROVE';
        voteWeight = boundedTotal;
      } else if (boundedTotal < 0) {
        voteValue = 'REJECT';
        voteWeight = Math.abs(boundedTotal);
      } else {
        voteValue = 'NEUTRAL';
        voteWeight = 0;
      }

      allocationsSnapshot = this.cloneAllocations(normalizedAllocations);
    } else {
      const normalizedWeight =
        typeof command.weight === 'number' ? Math.floor(command.weight) : null;
      const requestedWeight =
        normalizedWeight !== null ? Math.max(0, normalizedWeight) : null;
      const tentativeWeight =
        requestedWeight === null
          ? command.value === 'NEUTRAL'
            ? 0
            : 1
          : requestedWeight;

      if (command.value !== 'NEUTRAL' && tentativeWeight > maxScore) {
        throw Object.assign(new Error('vote_weight_exceeds_assignment'), {
          statusCode: 403,
          code: 'vote_weight_exceeds_assignment',
        });
      }

      voteWeight =
        requestedWeight === null
          ? command.value === 'NEUTRAL'
            ? 0
            : 1
          : requestedWeight === 0 && command.value !== 'NEUTRAL'
            ? 1
            : requestedWeight;
      allocationsSnapshot = null;
    }
    const timestamp = this.nowIso();

    const votes = [...this.state.votes];
    const existingIndex = votes.findIndex(
      (vote) => vote.voterId === command.playerId,
    );
    const baseVote = existingIndex >= 0 ? votes[existingIndex] : undefined;

    const vote: RoundVote = baseVote
      ? {
          ...baseVote,
          answerId: command.answerId,
          value: voteValue,
          weight: voteWeight,
          allocations: allocationsSnapshot,
          comment: command.comment ?? baseVote.comment ?? null,
          updatedAt: timestamp,
        }
      : {
          id: this.nextId('vote'),
          voterId: command.playerId,
          answerId: command.answerId,
          value: voteValue,
          weight: voteWeight,
          allocations: allocationsSnapshot,
          comment: command.comment ?? null,
          createdAt: timestamp,
          updatedAt: timestamp,
        };

    if (existingIndex >= 0) {
      votes[existingIndex] = vote;
    } else {
      votes.push(vote);
    }

    this.updateState({ votes }, timestamp);
    if (this.hasAllAssignmentsVoted()) {
      this.shortenReviewTimer(timestamp);
    }
    this.appendTimeline(
      'vote_submitted',
      {
        voteId: vote.id,
        playerId: command.playerId,
        answerId: command.answerId,
        value: voteValue,
        weight: voteWeight,
      },
      command.playerId,
      timestamp,
    );

    return this.getVotesSnapshot();
  }

  submitAppeal(command: RoundAppealRequestPayload): RoundAppeal {
    this.ensurePhase(['SCORING', 'COMPLETE']);
    this.ensureParticipant(command.playerId);

    const requestedTone = command.tone;
    const tone: RoundAppealTone = ALLOWED_APPEAL_TONES.includes(requestedTone)
      ? requestedTone
      : 'calm';

    const answer = this.state.answers.find(
      (item) => item.id === command.answerId,
    );
    if (!answer) {
      throw Object.assign(new Error('answer_not_found'), {
        statusCode: 404,
        code: 'answer_not_found',
      });
    }

    const existing = this.state.appeals.find(
      (appeal) =>
        appeal.playerId === command.playerId &&
        appeal.answerId === command.answerId &&
        appeal.status === 'PENDING',
    );
    if (existing) {
      return existing;
    }

    const timestamp = this.nowIso();
    const appeal: RoundAppeal = {
      id: this.nextId('appeal'),
      roundId: this.state.roundId,
      answerId: command.answerId,
      ratingId: command.ratingId,
      playerId: command.playerId,
      tone,
      reason: command.reason ?? null,
      stage: 'DISCUSSION',
      status: 'PENDING',
      submittedAt: timestamp,
      discussion: [],
      votes: [],
      discussionEndsAt: null,
      votingEndsAt: null,
    };

    const appeals = [...this.state.appeals, appeal];
    this.updateState({ appeals }, timestamp);
    this.appendTimeline(
      'appeal_submitted',
      {
        appealId: appeal.id,
        answerId: command.answerId,
      },
      command.playerId,
      timestamp,
    );

    return appeal;
  }

  resolveAppeal(command: RoundAppealResolvePayload): RoundAppeal {
    this.ensurePhase(['SCORING', 'COMPLETE']);
    const resolver = this.ensureParticipant(command.playerId);

    const appeals = [...this.state.appeals];
    const index = appeals.findIndex((item) => item.id === command.appealId);
    if (index < 0) {
      throw Object.assign(new Error('appeal_not_found'), {
        statusCode: 404,
        code: 'appeal_not_found',
      });
    }

    const existing = appeals[index];
    if (existing.status !== 'PENDING') {
      return existing;
    }

    const timestamp = this.nowIso();
    const updated: RoundAppeal = {
      ...existing,
      status: command.status,
      stage: 'RESOLVED',
      resolvedAt: timestamp,
      resolutionNotes: command.notes ?? null,
      resolvedBy: resolver.playerId,
      resolvedByDisplayName: resolver.displayName ?? null,
    };

    appeals[index] = updated;
    this.updateState({ appeals }, timestamp);
    this.appendTimeline(
      'appeal_resolved',
      {
        appealId: updated.id,
        answerId: updated.answerId,
        status: updated.status,
      },
      resolver.playerId,
      timestamp,
    );

    return updated;
  }

  addAppealComment(command: RoundAppealCommentCommand): RoundAppeal {
    this.ensurePhase(['SCORING', 'COMPLETE']);
    const author = this.ensureParticipant(command.authorId);

    const appeals = [...this.state.appeals];
    const index = appeals.findIndex((item) => item.id === command.appealId);
    if (index < 0) {
      throw Object.assign(new Error('appeal_not_found'), {
        statusCode: 404,
        code: 'appeal_not_found',
      });
    }

    const existing = appeals[index];
    if (existing.status !== 'PENDING') {
      throw Object.assign(new Error('appeal_already_resolved'), {
        statusCode: 400,
        code: 'appeal_already_resolved',
      });
    }

    if (existing.stage !== 'DISCUSSION') {
      throw Object.assign(new Error('comments_only_in_discussion_stage'), {
        statusCode: 400,
        code: 'comments_only_in_discussion_stage',
      });
    }

    const timestamp = this.nowIso();
    const message: RoundAppealDiscussionMessage = {
      id: this.nextId('msg'),
      authorId: author.playerId,
      authorDisplayName: author.displayName ?? null,
      message: command.message,
      createdAt: timestamp,
    };

    const updated: RoundAppeal = {
      ...existing,
      discussion: [...existing.discussion, message],
    };

    appeals[index] = updated;
    this.updateState({ appeals }, timestamp);
    this.appendTimeline(
      'appeal_commented',
      {
        appealId: updated.id,
        authorId: author.playerId,
        messageId: message.id,
      },
      author.playerId,
      timestamp,
    );

    return updated;
  }

  addAppealVote(command: RoundAppealVoteCommand): RoundAppeal {
    this.ensurePhase(['SCORING', 'COMPLETE']);
    const voter = this.ensureParticipant(command.voterId);

    const appeals = [...this.state.appeals];
    const index = appeals.findIndex((item) => item.id === command.appealId);
    if (index < 0) {
      throw Object.assign(new Error('appeal_not_found'), {
        statusCode: 404,
        code: 'appeal_not_found',
      });
    }

    const existing = appeals[index];
    if (existing.status !== 'PENDING') {
      throw Object.assign(new Error('appeal_already_resolved'), {
        statusCode: 400,
        code: 'appeal_already_resolved',
      });
    }

    if (existing.stage !== 'VOTING') {
      throw Object.assign(new Error('appeal_not_in_voting_stage'), {
        statusCode: 400,
        code: 'appeal_not_in_voting_stage',
      });
    }

    // Prevent appellant from voting on their own appeal
    if (existing.playerId === voter.playerId) {
      throw Object.assign(new Error('cannot_vote_on_own_appeal'), {
        statusCode: 403,
        code: 'cannot_vote_on_own_appeal',
      });
    }

    const timestamp = this.nowIso();
    const votes = [...existing.votes];
    const existingVoteIndex = votes.findIndex((v) => v.voterId === voter.playerId);

    const vote: RoundAppealVote = {
      voterId: voter.playerId,
      choice: command.choice,
      submittedAt: timestamp,
    };

    if (existingVoteIndex >= 0) {
      votes[existingVoteIndex] = vote;
    } else {
      votes.push(vote);
    }

    // Calculate vote summary
    const summary: Record<RoundAppealVoteChoice, number> = {
      INCREASE: 0,
      KEEP: 0,
      DECREASE: 0,
    };
    for (const v of votes) {
      summary[v.choice]++;
    }

    const updated: RoundAppeal = {
      ...existing,
      votes,
      voteSummary: summary,
    };

    appeals[index] = updated;
    this.updateState({ appeals }, timestamp);
    this.appendTimeline(
      'appeal_voted',
      {
        appealId: updated.id,
        voterId: voter.playerId,
        choice: command.choice,
      },
      voter.playerId,
      timestamp,
    );

    return updated;
  }

  advanceAppealStage(command: RoundAppealAdvanceCommand): RoundAppeal {
    this.ensurePhase(['SCORING', 'COMPLETE']);
    const actor = this.ensureParticipant(command.actorId);

    // Only host can advance appeal stages
    if (actor.playerId !== this.state.hostId) {
      throw Object.assign(new Error('only_host_can_advance_appeal'), {
        statusCode: 403,
        code: 'only_host_can_advance_appeal',
      });
    }

    const appeals = [...this.state.appeals];
    const index = appeals.findIndex((item) => item.id === command.appealId);
    if (index < 0) {
      throw Object.assign(new Error('appeal_not_found'), {
        statusCode: 404,
        code: 'appeal_not_found',
      });
    }

    const existing = appeals[index];
    if (existing.status !== 'PENDING') {
      throw Object.assign(new Error('appeal_already_resolved'), {
        statusCode: 400,
        code: 'appeal_already_resolved',
      });
    }

    const timestamp = this.nowIso();
    const now = this.clock();
    const deadlineSeconds = command.deadlineSeconds ?? 60; // Default 60 seconds

    let discussionEndsAt = existing.discussionEndsAt;
    let votingEndsAt = existing.votingEndsAt;

    if (command.targetStage === 'VOTING') {
      // Transition from DISCUSSION to VOTING
      if (existing.stage !== 'DISCUSSION') {
        throw Object.assign(new Error('invalid_stage_transition'), {
          statusCode: 400,
          code: 'invalid_stage_transition',
          message: `Cannot transition from ${existing.stage} to VOTING`,
        });
      }
      discussionEndsAt = null; // Clear discussion deadline
      votingEndsAt = this.computeDeadlineFrom(now, deadlineSeconds);
    } else if (command.targetStage === 'DISCUSSION') {
      // Only allow setting/extending discussion deadline if already in DISCUSSION
      if (existing.stage !== 'DISCUSSION') {
        throw Object.assign(new Error('invalid_stage_transition'), {
          statusCode: 400,
          code: 'invalid_stage_transition',
          message: `Cannot transition from ${existing.stage} back to DISCUSSION`,
        });
      }
      discussionEndsAt = this.computeDeadlineFrom(now, deadlineSeconds);
    }

    const updated: RoundAppeal = {
      ...existing,
      stage: command.targetStage,
      discussionEndsAt,
      votingEndsAt,
    };

    appeals[index] = updated;
    this.updateState({ appeals }, timestamp);
    this.appendTimeline(
      'appeal_stage_changed',
      {
        appealId: updated.id,
        stage: command.targetStage,
        discussionEndsAt,
        votingEndsAt,
      },
      actor.playerId,
      timestamp,
    );

    return updated;
  }

  closeReview(reason?: string | null): RoundState {
    this.ensurePhase('REVIEW');

    const timestamp = this.nowIso();
    this.transitionTo(
      'SCORING',
      { reason: reason ?? null, expiresAt: null },
      timestamp,
    );
    this.updateState(
      {
        timers: this.mergeTimers(timestamp, {
          collect: null,
          review: null,
          break: null,
        }),
      },
      timestamp,
    );

    return this.state;
  }

  advancePhase(command: AdvanceRoundPhaseCommand): RoundState {
    if (command.force) {
      const timestamp = this.nowIso();
      this.transitionTo(
        command.targetPhase,
        { reason: command.reason ?? 'forced', expiresAt: null },
        timestamp,
      );
      return this.state;
    }

    switch (command.targetPhase) {
      case 'COLLECTING':
        return this.startCollecting();
      case 'REVIEW':
        return this.startReview();
      case 'SCORING':
        return this.closeReview(command.reason);
      case 'COMPLETE':
        this.finalizeRound();
        return this.state;
      default:
        throw new Error(
          `Unsupported phase transition to ${command.targetPhase}`,
        );
    }
  }

  finalizeRound(): RoundSummary {
    this.ensurePhase(['SCORING', 'REVIEW']);

    if (this.state.phase === 'REVIEW') {
      this.closeReview('auto-close-before-finalize');
    }

    const timestamp = this.nowIso();
    const breakdownMap = this.computeVoteBreakdownMap();

    const answerScores: AnswerScore[] = this.state.answers.map((answer) => {
      const raw = breakdownMap.get(answer.id);
      const breakdown = this.cloneBreakdown(raw);
      const votesCount =
        breakdown.approve + breakdown.neutral + breakdown.reject;
      const minimumVotes = this.state.settings.scoring.minimumVotesToScore;
      const totalScore = votesCount >= minimumVotes ? breakdown.totalWeight : 0;

      return {
        answerId: answer.id,
        authorId: answer.authorId,
        breakdown,
        totalScore: this.roundTo(totalScore),
      };
    });

    const topAnswerId = this.resolveTopAnswerId(answerScores);
    const scores = this.calculateScoreboard(answerScores);

    const summary: RoundSummary = {
      roundId: this.state.roundId,
      roundNumber: this.state.roundNumber,
      completedAt: timestamp,
      answerScores,
      topAnswerId,
      scores,
    };

    this.updateState(
      {
        summary,
        timers: this.mergeTimers(timestamp, {
          collect: null,
          review: null,
          break: null,
        }),
      },
      timestamp,
    );

    this.transitionTo(
      'COMPLETE',
      { reason: 'finalized', expiresAt: null },
      timestamp,
    );
    this.appendTimeline(
      'round_completed',
      { topAnswerId },
      undefined,
      timestamp,
    );

    return summary;
  }

  getVotesSnapshot(): VotesUpdatedPayload {
    const breakdownEntries = [...this.computeVoteBreakdownMap().entries()].map(
      ([answerId, data]) => [answerId, this.cloneBreakdown(data)] as const,
    );
    return {
      roomId: this.state.roomId,
      roundId: this.state.roundId,
      votes: this.state.votes,
      breakdown: Object.fromEntries(breakdownEntries),
    };
  }

  getResultsSnapshot(): RoundResultsPayload | null {
    if (!this.state.summary) {
      return null;
    }

    return {
      roomId: this.state.roomId,
      roundId: this.state.roundId,
      summary: this.state.summary,
      answers: this.state.answers,
    };
  }

  private ensurePhase(expected: RoundPhase | RoundPhase[]): void {
    const allowed = Array.isArray(expected) ? expected : [expected];
    if (!allowed.includes(this.state.phase)) {
      throw new Error(
        `Invalid phase transition. Expected ${allowed.join(', ')} but current phase is ${this.state.phase}`,
      );
    }
  }

  private ensureParticipant(playerId: string): Participant {
    const participant = this.participants.get(playerId);
    if (!participant) {
      throw new Error(`Player ${playerId} is not part of this round`);
    }
    return participant;
  }

  private getAssignmentFor(
    playerId: string,
  ): RoundAssignmentDetails | undefined {
    const assignments = this.getAssignments();
    return assignments ? assignments[playerId] : undefined;
  }

  private getAssignments(): RoundAssignmentsMap | undefined {
    return this.state.metadata?.assignments;
  }

  private computeVoteBreakdownMap(): Map<string, RoundVoteBreakdown> {
    const weights = this.state.settings.scoring.voteWeights;
    const map = new Map<string, RoundVoteBreakdown>();

    for (const vote of this.state.votes) {
      const entry = map.get(vote.answerId) ?? {
        approve: 0,
        neutral: 0,
        reject: 0,
        totalWeight: 0,
      };

      switch (vote.value) {
        case 'APPROVE':
          entry.approve += vote.weight;
          entry.totalWeight += vote.weight * weights.approve;
          break;
        case 'NEUTRAL':
          entry.neutral += vote.weight;
          entry.totalWeight += vote.weight * weights.neutral;
          break;
        case 'REJECT':
          entry.reject += vote.weight;
          entry.totalWeight += vote.weight * weights.reject;
          break;
      }

      map.set(vote.answerId, entry);
    }

    return map;
  }

  private calculateScoreboard(answerScores: AnswerScore[]): RoundScoreDelta[] {
    const scoring = this.state.settings.scoring;
    const scoreboard = new Map<string, RoundScoreDelta>();

    for (const participant of this.state.participants) {
      scoreboard.set(participant.playerId, {
        playerId: participant.playerId,
        honesty: 0,
        fairness: 0,
        responsibility: 0,
        total: 0,
        reason: 'votes',
      });
    }

    const clamp = (value: number) =>
      scoring.allowNegativeScores ? value : Math.max(0, value);

    // Aggregate virtue deltas per participant, clamping negatives when configuration disallows them.
    for (const score of answerScores) {
      const entry = scoreboard.get(score.authorId);
      if (!entry) {
        continue;
      }

      const honesty = clamp(score.totalScore * scoring.virtueWeights.honesty);
      const fairness = clamp(score.totalScore * scoring.virtueWeights.fairness);
      const responsibility = clamp(
        score.totalScore * scoring.virtueWeights.responsibility,
      );

      entry.honesty = this.roundTo(entry.honesty + honesty);
      entry.fairness = this.roundTo(entry.fairness + fairness);
      entry.responsibility = this.roundTo(
        entry.responsibility + responsibility,
      );
      entry.total = this.roundTo(
        entry.honesty + entry.fairness + entry.responsibility,
      );
    }

    return [...scoreboard.values()].sort((a, b) => b.total - a.total);
  }

  private resolveTopAnswerId(answerScores: AnswerScore[]): string | null {
    let winner: { id: string; score: number; createdAt: string } | null = null;

    for (const score of answerScores) {
      const answer = this.state.answers.find(
        (item) => item.id === score.answerId,
      );
      const createdAt = answer?.createdAt ?? '9999-12-31T23:59:59.999Z';

      if (
        !winner ||
        score.totalScore > winner.score ||
        (score.totalScore === winner.score && createdAt < winner.createdAt)
      ) {
        winner = { id: score.answerId, score: score.totalScore, createdAt };
      }
    }

    return winner?.id ?? null;
  }

  private transitionTo(
    phase: RoundPhase,
    options: {
      actorId?: string;
      reason?: string | null;
      expiresAt?: string | null;
    } = {},
    timestamp = this.nowIso(),
  ): void {
    const previous = this.state.phase;
    const phaseVersion = (this.state.phaseVersion ?? 0) + 1;
    this.updateState(
      {
        phase,
        phaseStartedAt: timestamp,
        phaseEndsAt: options.expiresAt ?? null,
        phaseVersion,
      },
      timestamp,
    );

    this.appendTimeline(
      'phase_changed',
      {
        from: previous,
        to: phase,
        reason: options.reason ?? null,
        phaseEndsAt: options.expiresAt ?? null,
        phaseVersion,
      },
      options.actorId,
      timestamp,
    );
  }

  private appendTimeline(
    type: RoundTimelineEventType,
    payload: TimelinePayload,
    actorId?: string,
    timestamp = this.nowIso(),
  ): void {
    this.state = {
      ...this.state,
      timeline: [
        ...this.state.timeline,
        {
          id: this.nextId('evt'),
          type,
          at: timestamp,
          actorId,
          payload,
        },
      ],
      updatedAt: timestamp,
    };
  }

  private updateState(
    partial: Partial<RoundState>,
    timestamp = this.nowIso(),
  ): void {
    this.state = {
      ...this.state,
      ...partial,
      updatedAt: timestamp,
    };
  }

  private mergeTimers(
    referenceIso: string,
    updates: Partial<Record<TimerSlot, TimerWindow | null>>,
  ): RoundTimerSnapshot {
    const current = this.state.timers ?? { version: 0 };
    const result: RoundTimerSnapshot = {
      version: current.version,
      collect: current.collect ? { ...current.collect } : undefined,
      review: current.review ? { ...current.review } : undefined,
      break: current.break ? { ...current.break } : undefined,
    };

    let changed = false;
    const slots: TimerSlot[] = ['collect', 'review', 'break'];

    for (const slot of slots) {
      if (!Object.prototype.hasOwnProperty.call(updates, slot)) {
        continue;
      }

      const value = updates[slot as keyof typeof updates];
      changed = true;

      if (value === null) {
        (result as Record<TimerSlot, TimerWindow | undefined>)[slot] =
          undefined;
        continue;
      }

      if (value === undefined) {
        continue;
      }

      (result as Record<TimerSlot, TimerWindow | undefined>)[slot] =
        this.normalizeTimerWindow(value, referenceIso);
    }

    if (!changed) {
      return current;
    }

    result.version = current.version + 1;
    return result;
  }

  private hasAllParticipantsAnswered(answers: RoundAnswer[]): boolean {
    if (this.participants.size === 0) {
      return false;
    }

    const uniqueAuthors = new Set<string>();
    for (const answer of answers) {
      if (this.participants.has(answer.authorId)) {
        uniqueAuthors.add(answer.authorId);
      }
    }

    return uniqueAuthors.size >= this.participants.size;
  }

  private resolveVirtueLimits(
    assignment: RoundAssignmentDetails | null,
  ): Record<keyof RoundAssignmentDetails['impact'], number> {
    const source =
      assignment?.impact ?? this.state.settings.scoring.virtueWeights;
    return {
      honesty: Math.max(0, source.honesty ?? 0),
      fairness: Math.max(0, source.fairness ?? 0),
      responsibility: Math.max(0, source.responsibility ?? 0),
    };
  }

  private normalizeAllocations(
    raw: RoundVoteAllocations | null,
    limits: Record<keyof RoundAssignmentDetails['impact'], number>,
    allowNegative: boolean,
  ): RoundVoteAllocations {
    const normalized: RoundVoteAllocations = {};
    for (const key of VIRTUE_KEYS) {
      const limit = Math.max(0, limits[key] ?? 0);
      const rawValue = raw?.[key] ?? 0;
      const numeric = Number.isFinite(rawValue)
        ? Math.round(rawValue as number)
        : 0;
      const min = allowNegative ? -limit : 0;
      const clamped = Math.max(min, Math.min(limit, numeric));
      normalized[key] = clamped;
    }
    return normalized;
  }

  private computeAllocationTotals(allocations: RoundVoteAllocations): {
    positive: number;
    negative: number;
    total: number;
  } {
    let positive = 0;
    let negative = 0;
    for (const key of VIRTUE_KEYS) {
      const value = allocations[key] ?? 0;
      if (!Number.isFinite(value) || value === 0) {
        continue;
      }
      if (value > 0) {
        positive += value;
      } else {
        negative += value;
      }
    }
    return { positive, negative, total: positive + negative };
  }

  private computePositiveCapacity(
    limits: Record<keyof RoundAssignmentDetails['impact'], number>,
  ): number {
    let total = 0;
    for (const key of VIRTUE_KEYS) {
      total += Math.max(0, limits[key] ?? 0);
    }
    return total;
  }

  private cloneAllocations(
    allocations: RoundVoteAllocations | null,
  ): RoundVoteAllocations | null {
    if (!allocations) {
      return null;
    }
    const clone: RoundVoteAllocations = {};
    for (const key of VIRTUE_KEYS) {
      const value = allocations[key];
      if (value == null) {
        clone[key] = 0;
      } else {
        clone[key] = value;
      }
    }
    return clone;
  }

  private hasAllAssignmentsVoted(): boolean {
    if (this.participants.size === 0) {
      return false;
    }

    const assignments = this.getAssignments();
    if (!assignments || Object.keys(assignments).length === 0) {
      return false;
    }

    const expectedVoters = new Set<string>();
    for (const participantId of this.participants.keys()) {
      const assignment = assignments[participantId];
      if (!assignment) {
        continue;
      }
      if (assignment.targetPlayerId === participantId) {
        continue;
      }
      expectedVoters.add(participantId);
    }

    if (expectedVoters.size === 0) {
      for (const participantId of this.participants.keys()) {
        expectedVoters.add(participantId);
      }
      if (expectedVoters.size === 0) {
        return false;
      }
    }

    const actualVoters = new Set<string>();
    for (const vote of this.state.votes) {
      actualVoters.add(vote.voterId);
    }

    for (const voterId of expectedVoters) {
      if (!actualVoters.has(voterId)) {
        return false;
      }
    }

    return true;
  }

  private shortenCollectTimer(timestamp: string): void {
    if (this.state.phase !== 'COLLECTING') {
      return;
    }

    const currentDeadline = this.state.phaseEndsAt
      ? new Date(this.state.phaseEndsAt).getTime()
      : null;
    const timestampMs = new Date(timestamp).getTime();
    const targetDeadlineMs = timestampMs + EARLY_COMPLETION_BUFFER_MS;

    if (currentDeadline !== null && currentDeadline <= targetDeadlineMs) {
      return;
    }

    const newDeadlineIso = new Date(targetDeadlineMs).toISOString();

    this.updateState(
      {
        phaseEndsAt: newDeadlineIso,
        timers: this.mergeTimers(timestamp, {
          collect: {
            startedAt: this.state.phaseStartedAt,
            endsAt: newDeadlineIso,
          },
        }),
      },
      timestamp,
    );
  }

  private shortenReviewTimer(timestamp: string): void {
    if (this.state.phase !== 'REVIEW') {
      return;
    }

    const currentDeadline = this.state.phaseEndsAt
      ? new Date(this.state.phaseEndsAt).getTime()
      : null;
    const timestampMs = new Date(timestamp).getTime();
    const targetDeadlineMs = timestampMs + EARLY_COMPLETION_BUFFER_MS;

    if (currentDeadline !== null && currentDeadline <= targetDeadlineMs) {
      return;
    }

    const newDeadlineIso = new Date(targetDeadlineMs).toISOString();

    this.updateState(
      {
        phaseEndsAt: newDeadlineIso,
        timers: this.mergeTimers(timestamp, {
          review: {
            startedAt: this.state.phaseStartedAt,
            endsAt: newDeadlineIso,
          },
        }),
      },
      timestamp,
    );
  }

  private createTimerWindow(
    startedAt: string,
    endsAt: string | null,
  ): TimerWindow | null {
    if (!endsAt) {
      return null;
    }
    return this.normalizeTimerWindow({ startedAt, endsAt }, startedAt);
  }

  private normalizeTimerWindow(
    window: TimerWindow,
    referenceIso: string,
  ): TimerWindow {
    const normalized: TimerWindow = {
      startedAt: window.startedAt,
      endsAt: window.endsAt,
    };

    if (window.pausedAt !== undefined) {
      normalized.pausedAt = window.pausedAt;
    }

    const referenceTime = new Date(referenceIso).getTime();
    if (window.endsAt) {
      const endTime = new Date(window.endsAt).getTime();
      if (Number.isFinite(endTime)) {
        normalized.remainingMs = Math.max(0, endTime - referenceTime);
      }
    } else if (window.remainingMs !== undefined) {
      normalized.remainingMs = window.remainingMs;
    }

    return normalized;
  }

  private cloneBreakdown(data?: RoundVoteBreakdown): RoundVoteBreakdown {
    return {
      approve: data?.approve ?? 0,
      neutral: data?.neutral ?? 0,
      reject: data?.reject ?? 0,
      totalWeight: this.roundTo(data?.totalWeight ?? 0),
    };
  }

  private computeDeadlineFrom(start: Date, seconds?: number): string | null {
    if (!seconds || seconds <= 0) {
      return null;
    }
    const deadline = new Date(start.getTime() + seconds * 1000);
    return deadline.toISOString();
  }

  private nowIso(): string {
    return this.clock().toISOString();
  }

  private nextId(prefix: string): string {
    return `${prefix}_${this.idFactory()}`;
  }

  private roundTo(value: number): number {
    return Math.round(value * 100) / 100;
  }
}
