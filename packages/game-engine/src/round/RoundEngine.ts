import type {
  AdvanceRoundPhaseCommand,
  AnswerScore,
  AnswerSubmittedPayload,
  RoundAnswer,
  RoundBootstrap,
  RoundPhase,
  RoundResultsPayload,
  RoundScoreDelta,
  RoundState,
  RoundSummary,
  RoundTimerSnapshot,
  RoundTimelineEventType,
  RoundVote,
  RoundVoteBreakdown,
  SubmitAnswerCommand,
  SubmitVoteCommand,
  TimerWindow,
  VotesUpdatedPayload
} from '@fairpath/shared';

interface RoundEngineOptions extends RoundBootstrap {
  idFactory?: () => string;
  clock?: () => Date;
}

type Participant = RoundBootstrap['participants'][number];

type TimelinePayload = Record<string, unknown>;

type TimerSlot = 'collect' | 'showcase' | 'vote' | 'break';

export class RoundEngine {
  private state: RoundState;
  private readonly idFactory: () => string;
  private readonly clock: () => Date;
  private readonly participants: Map<string, Participant>;

  constructor(config: RoundEngineOptions) {
    this.clock = config.clock ?? (() => new Date());
    this.idFactory = config.idFactory ?? (() => Math.random().toString(36).slice(2, 10));

    const participants = [...config.participants].sort((a, b) => a.order - b.order);
    this.participants = new Map(participants.map((participant) => [participant.playerId, participant]));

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
      summary: undefined,
      createdAt,
      updatedAt: createdAt,
      metadata: undefined
    };

    this.appendTimeline('phase_changed', { from: null, to: 'SETUP', phaseVersion: this.state.phaseVersion });
  }

  getState(): RoundState {
    return this.state;
  }

  startCollecting(durationSec?: number): RoundState {
    this.ensurePhase('SETUP');

    const now = this.clock();
    const timestamp = now.toISOString();
    const collectDeadline = this.computeDeadlineFrom(now, durationSec ?? this.state.settings.durations.collectSec);

    this.transitionTo('COLLECTING', { expiresAt: collectDeadline }, timestamp);
    const collectTimer = this.createTimerWindow(timestamp, collectDeadline);
    this.updateState(
      {
        timers: this.mergeTimers(timestamp, {
          collect: collectTimer,
          showcase: null,
          vote: null,
          break: null
        })
      },
      timestamp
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
    const answers = [...this.state.answers];
    const existingIndex = answers.findIndex((answer) => answer.authorId === command.playerId);

    const baseAnswer: RoundAnswer | undefined = existingIndex >= 0 ? answers[existingIndex] : undefined;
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
      revealedAt: baseAnswer?.revealedAt ?? null
    };

    if (existingIndex >= 0) {
      answers[existingIndex] = answer;
    } else {
      answers.push(answer);
    }

    this.updateState({ answers }, timestamp);
    this.appendTimeline(
      existingIndex >= 0 ? 'answer_updated' : 'answer_submitted',
      {
        answerId,
        playerId: participant.playerId,
        attachments: answer.attachments?.length ?? 0
      },
      participant.playerId,
      timestamp
    );

    return {
      roomId: this.state.roomId,
      roundId: this.state.roundId,
      answer,
      totalAnswers: answers.length
    };
  }

  startShowcase(durationSec?: number): RoundState {
    this.ensurePhase('COLLECTING');
    if (this.state.answers.length === 0) {
      throw new Error('Cannot showcase without answers');
    }

    const now = this.clock();
    const timestamp = now.toISOString();
    const showcaseDeadline = this.computeDeadlineFrom(now, durationSec ?? this.state.settings.durations.showcaseSec);

    const answers = this.state.answers.map((answer) =>
      answer.revealedAt ? answer : { ...answer, revealedAt: timestamp }
    );

    this.transitionTo('SHOWCASE', { expiresAt: showcaseDeadline }, timestamp);
    const showcaseTimer = this.createTimerWindow(timestamp, showcaseDeadline);
    this.updateState(
      {
        answers,
        timers: this.mergeTimers(timestamp, {
          collect: null,
          showcase: showcaseTimer,
          vote: null
        })
      },
      timestamp
    );

    return this.state;
  }

  startVoting(durationSec?: number): RoundState {
    this.ensurePhase('SHOWCASE');

    const now = this.clock();
    const timestamp = now.toISOString();
    const voteDeadline = this.computeDeadlineFrom(now, durationSec ?? this.state.settings.durations.voteSec);

    this.transitionTo('VOTING', { expiresAt: voteDeadline }, timestamp);
    const voteTimer = this.createTimerWindow(timestamp, voteDeadline);
    this.updateState(
      {
        timers: this.mergeTimers(timestamp, {
          collect: null,
          showcase: null,
          vote: voteTimer
        })
      },
      timestamp
    );

    return this.state;
  }

  submitVote(command: SubmitVoteCommand): VotesUpdatedPayload {
    this.ensurePhase('VOTING');
    this.ensureParticipant(command.playerId);

    const answer = this.state.answers.find((item) => item.id === command.answerId);
    if (!answer) {
      throw new Error('Answer not found');
    }

    if (!this.state.settings.allowSelfVote && answer.authorId === command.playerId) {
      throw new Error('Self voting is disabled for this round');
    }

    const weight = typeof command.weight === 'number' && command.weight > 0 ? command.weight : 1;
    const timestamp = this.nowIso();

    const votes = [...this.state.votes];
    const existingIndex = votes.findIndex((vote) => vote.voterId === command.playerId);
    const baseVote = existingIndex >= 0 ? votes[existingIndex] : undefined;

    const vote: RoundVote = baseVote
      ? {
          ...baseVote,
          answerId: command.answerId,
          value: command.value,
          weight,
          comment: command.comment ?? baseVote.comment ?? null,
          updatedAt: timestamp
        }
      : {
          id: this.nextId('vote'),
          voterId: command.playerId,
          answerId: command.answerId,
          value: command.value,
          weight,
          comment: command.comment ?? null,
          createdAt: timestamp,
          updatedAt: timestamp
        };

    if (existingIndex >= 0) {
      votes[existingIndex] = vote;
    } else {
      votes.push(vote);
    }

    this.updateState({ votes }, timestamp);
    this.appendTimeline(
      'vote_submitted',
      {
        voteId: vote.id,
        playerId: command.playerId,
        answerId: command.answerId,
        value: command.value,
        weight
      },
      command.playerId,
      timestamp
    );

    return this.getVotesSnapshot();
  }

  closeVoting(reason?: string | null): RoundState {
    this.ensurePhase('VOTING');

    const timestamp = this.nowIso();
    this.transitionTo('SCORING', { reason: reason ?? null, expiresAt: null }, timestamp);
    this.updateState(
      {
        timers: this.mergeTimers(timestamp, {
          collect: null,
          showcase: null,
          vote: null
        })
      },
      timestamp
    );

    return this.state;
  }

  advancePhase(command: AdvanceRoundPhaseCommand): RoundState {
    if (command.force) {
      const timestamp = this.nowIso();
      this.transitionTo(command.targetPhase, { reason: command.reason ?? 'forced', expiresAt: null }, timestamp);
      return this.state;
    }

    switch (command.targetPhase) {
      case 'COLLECTING':
        return this.startCollecting();
      case 'SHOWCASE':
        return this.startShowcase();
      case 'VOTING':
        return this.startVoting();
      case 'SCORING':
        return this.closeVoting(command.reason);
      case 'COMPLETE':
        this.finalizeRound();
        return this.state;
      default:
        throw new Error(`Unsupported phase transition to ${command.targetPhase}`);
    }
  }

  finalizeRound(): RoundSummary {
    this.ensurePhase(['SCORING', 'VOTING']);

    if (this.state.phase === 'VOTING') {
      this.closeVoting('auto-close-before-finalize');
    }

    const timestamp = this.nowIso();
    const breakdownMap = this.computeVoteBreakdownMap();

    const answerScores: AnswerScore[] = this.state.answers.map((answer) => {
      const raw = breakdownMap.get(answer.id);
      const breakdown = this.cloneBreakdown(raw);
      const votesCount = breakdown.approve + breakdown.neutral + breakdown.reject;
      const minimumVotes = this.state.settings.scoring.minimumVotesToScore;
      const totalScore = votesCount >= minimumVotes ? breakdown.totalWeight : 0;

      return {
        answerId: answer.id,
        authorId: answer.authorId,
        breakdown,
        totalScore: this.roundTo(totalScore)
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
      scores
    };

    this.updateState(
      {
        summary,
        timers: this.mergeTimers(timestamp, {
          collect: null,
          showcase: null,
          vote: null,
          break: null
        })
      },
      timestamp
    );

    this.transitionTo('COMPLETE', { reason: 'finalized', expiresAt: null }, timestamp);
    this.appendTimeline('round_completed', { topAnswerId }, undefined, timestamp);

    return summary;
  }

  getVotesSnapshot(): VotesUpdatedPayload {
    const breakdownEntries = [...this.computeVoteBreakdownMap().entries()].map(([answerId, data]) => [answerId, this.cloneBreakdown(data)] as const);
    return {
      roomId: this.state.roomId,
      roundId: this.state.roundId,
      votes: this.state.votes,
      breakdown: Object.fromEntries(breakdownEntries)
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
      answers: this.state.answers
    };
  }

  private ensurePhase(expected: RoundPhase | RoundPhase[]): void {
    const allowed = Array.isArray(expected) ? expected : [expected];
    if (!allowed.includes(this.state.phase)) {
      throw new Error(`Invalid phase transition. Expected ${allowed.join(', ')} but current phase is ${this.state.phase}`);
    }
  }

  private ensureParticipant(playerId: string): Participant {
    const participant = this.participants.get(playerId);
    if (!participant) {
      throw new Error(`Player ${playerId} is not part of this round`);
    }
    return participant;
  }

  private computeVoteBreakdownMap(): Map<string, RoundVoteBreakdown> {
    const weights = this.state.settings.scoring.voteWeights;
    const map = new Map<string, RoundVoteBreakdown>();

    for (const vote of this.state.votes) {
      const entry = map.get(vote.answerId) ?? {
        approve: 0,
        neutral: 0,
        reject: 0,
        totalWeight: 0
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
        reason: 'votes'
      });
    }

    const clamp = (value: number) => (scoring.allowNegativeScores ? value : Math.max(0, value));

    // Aggregate virtue deltas per participant, clamping negatives when configuration disallows them.
    for (const score of answerScores) {
      const entry = scoreboard.get(score.authorId);
      if (!entry) {
        continue;
      }

      const honesty = clamp(score.totalScore * scoring.virtueWeights.honesty);
      const fairness = clamp(score.totalScore * scoring.virtueWeights.fairness);
      const responsibility = clamp(score.totalScore * scoring.virtueWeights.responsibility);

      entry.honesty = this.roundTo(entry.honesty + honesty);
      entry.fairness = this.roundTo(entry.fairness + fairness);
      entry.responsibility = this.roundTo(entry.responsibility + responsibility);
      entry.total = this.roundTo(entry.honesty + entry.fairness + entry.responsibility);
    }

    return [...scoreboard.values()].sort((a, b) => b.total - a.total);
  }

  private resolveTopAnswerId(answerScores: AnswerScore[]): string | null {
    let winner: { id: string; score: number; createdAt: string } | null = null;

    for (const score of answerScores) {
      const answer = this.state.answers.find((item) => item.id === score.answerId);
      const createdAt = answer?.createdAt ?? '9999-12-31T23:59:59.999Z';

      if (!winner || score.totalScore > winner.score || (score.totalScore === winner.score && createdAt < winner.createdAt)) {
        winner = { id: score.answerId, score: score.totalScore, createdAt };
      }
    }

    return winner?.id ?? null;
  }

  private transitionTo(phase: RoundPhase, options: { actorId?: string; reason?: string | null; expiresAt?: string | null } = {}, timestamp = this.nowIso()): void {
    const previous = this.state.phase;
    const phaseVersion = (this.state.phaseVersion ?? 0) + 1;
    this.updateState(
      {
        phase,
        phaseStartedAt: timestamp,
        phaseEndsAt: options.expiresAt ?? null,
        phaseVersion
      },
      timestamp
    );

    this.appendTimeline(
      'phase_changed',
      {
        from: previous,
        to: phase,
        reason: options.reason ?? null,
        phaseEndsAt: options.expiresAt ?? null,
        phaseVersion
      },
      options.actorId,
      timestamp
    );
  }

  private appendTimeline(type: RoundTimelineEventType, payload: TimelinePayload, actorId?: string, timestamp = this.nowIso()): void {
    this.state = {
      ...this.state,
      timeline: [
        ...this.state.timeline,
        {
          id: this.nextId('evt'),
          type,
          at: timestamp,
          actorId,
          payload
        }
      ],
      updatedAt: timestamp
    };
  }

  private updateState(partial: Partial<RoundState>, timestamp = this.nowIso()): void {
    this.state = {
      ...this.state,
      ...partial,
      updatedAt: timestamp
    };
  }

  private mergeTimers(referenceIso: string, updates: Partial<Record<TimerSlot, TimerWindow | null>>): RoundTimerSnapshot {
    const current = this.state.timers ?? { version: 0 };
    const result: RoundTimerSnapshot = {
      version: current.version,
      collect: current.collect ? { ...current.collect } : undefined,
      showcase: current.showcase ? { ...current.showcase } : undefined,
      vote: current.vote ? { ...current.vote } : undefined,
      break: current.break ? { ...current.break } : undefined
    };

    let changed = false;
    const slots: TimerSlot[] = ['collect', 'showcase', 'vote', 'break'];

    for (const slot of slots) {
      if (!Object.prototype.hasOwnProperty.call(updates, slot)) {
        continue;
      }

      const value = updates[slot as keyof typeof updates];
      changed = true;

      if (value === null) {
        (result as Record<TimerSlot, TimerWindow | undefined>)[slot] = undefined;
        continue;
      }

      if (value === undefined) {
        continue;
      }

      (result as Record<TimerSlot, TimerWindow | undefined>)[slot] = this.normalizeTimerWindow(value, referenceIso);
    }

    if (!changed) {
      return current;
    }

    result.version = current.version + 1;
    return result;
  }

  private createTimerWindow(startedAt: string, endsAt: string | null): TimerWindow | null {
    if (!endsAt) {
      return null;
    }
    return this.normalizeTimerWindow({ startedAt, endsAt }, startedAt);
  }

  private normalizeTimerWindow(window: TimerWindow, referenceIso: string): TimerWindow {
    const normalized: TimerWindow = {
      startedAt: window.startedAt,
      endsAt: window.endsAt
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
      totalWeight: this.roundTo(data?.totalWeight ?? 0)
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
