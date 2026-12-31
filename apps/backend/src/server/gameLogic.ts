import { EventEmitter } from 'events';
import { randomUUID } from 'crypto';
import type {
  GameAppealDiscussionEventPayload,
  GameAppealResolvedEventPayload,
  GameAppealSessionPayload,
  GameAppealStageEventPayload,
  GameAppealVoteEventPayload,
  GameConfig,
  GameFinalResultsEventPayload,
  GameFlowPhase,
  GameFlowState,
  GameScoreboardEntry,
  GamePlayerTitle,
  GameRatingAppealPayload,
  GameRoundCollectingEventPayload,
  GameRoundLifecycleEventPayload,
  GameRoundPhase,
  GameRoundRating,
  GameRoundResultsEventPayload,
  GameRoundReviewAssignment,
  GameRoundReviewEventPayload,
  GameRoundScore,
  GameRoundSnapshot,
  GameStatsCommittedPayload,
  GameVirtueCard,
  RoundAppeal,
  RoundAppealDiscussionMessage,
  RoundAppealStage,
  RoundAppealStatus,
  RoundAppealTone,
  RoundAppealVote,
  RoundAppealVoteChoice,
  VirtueCategory,
} from '@fairpath/shared';
import type { PlayerState, Room } from '@fairpath/shared';
import { listCards } from '../services/cardService';
import { BOT_USER_ID } from '../services/botService';

const DEFAULT_CONFIG: GameConfig = {
  totalRounds: 3,
  answerDurationSec: 60,
  reviewDurationSec: 45,
  locale: 'ru',
};

const BOT_FALLBACK_ANSWERS: Record<string, string> = {
  en: 'I would look for an honest solution and talk it over with the others.',
  ru: 'Я поищу честное решение и обсужу его с остальными.',
  kk: 'Адал шешім іздеп, оны басқалармен талқылаймын.',
};

const ANSWER_FAST_FORWARD_MS = 5_000;
const REVIEW_FAST_FORWARD_MS = 5_000;

export type GameManagerEventMap = {
  'round:start': [GameRoundLifecycleEventPayload];
  'round:collecting': [GameRoundCollectingEventPayload];
  'round:review': [GameRoundReviewEventPayload];
  'round:results': [GameRoundResultsEventPayload];
  'game:finalResults': [GameFinalResultsEventPayload];
  'game:statsCommitted': [GameStatsCommittedPayload];
  'game:appeal-session': [GameAppealSessionPayload];
  'game:appeal-commented': [GameAppealDiscussionEventPayload];
  'game:appeal-voted': [GameAppealVoteEventPayload];
  'game:appeal-stage': [GameAppealStageEventPayload];
  'game:appeal-resolved': [GameAppealResolvedEventPayload];
};

type GamePlayer = {
  id: string;
  userId: string;
  displayName: string;
  avatarUrl?: string | null;
  order: number;
  isBot: boolean;
};

type ScoreAccumulator = {
  playerId: string;
  displayName?: string;
  avatarUrl?: string | null;
  totalPoints: number;
  honestyTotal: number;
  justiceTotal: number;
  responsibilityTotal: number;
  rounds: GameRoundScore[];
};

type RoundInternal = {
  roundNumber: number;
  phase: GameRoundPhase;
  startedAt: number;
  answerDeadline: number;
  reviewDeadline?: number;
  completedAt?: number;
  assignments: RoundAssignmentInternal[];
  answers: RoundAnswerInternal[];
  reviewAssignments: RoundReviewAssignmentInternal[];
  ratings: RoundRatingInternal[];
  scores: GameRoundScore[];
  activeAppeal: RoundAppeal | null;
  appealQueue: RoundAppeal[];
  appealHistory: RoundAppeal[];
};

type RoundAssignmentInternal = {
  playerId: string;
  card: GameVirtueCard;
};

type RoundAnswerInternal = {
  id: string;
  translations?: Record<string, string>;
  roundNumber: number;
  playerId: string;
  cardId: string;
  text: string;
  submittedAt: number;
};

type RoundReviewAssignmentInternal = GameRoundReviewAssignment & {
  assignedAt: number;
};

type RoundRatingInternal = GameRoundRating & { updatedAtMs: number };

type GameSession = {
  roomId: string;
  hostId: string;
  config: GameConfig;
  players: Map<string, GamePlayer>;
  phase: GameFlowPhase;
  currentRound: RoundInternal | null;
  completedRounds: RoundInternal[];
  scoreboard: Map<string, ScoreAccumulator>;
  timer: NodeJS.Timeout | null;
  /** The running start of a round. */
  starting: Promise<GameRoundSnapshot> | null;
  startedAt: number;
  updatedAt: number;
  finalResults: GameFinalResultsEventPayload['results'] | null;
  statsCommittedAt: number | null;
  /** The running write of the final results. */
  statsCommit: Promise<GameStatsCommittedPayload> | null;
};

type CardProvider = (input: {
  room: Room;
  roundNumber: number;
  playerCount: number;
  locale?: string;
}) => Promise<GameVirtueCard[]>;

export type GameManagerOptions = {
  defaultConfig?: Partial<GameConfig>;
  now?: () => number;
  cardProvider?: CardProvider;
  /** Whether a person is connected to the room; everybody is by default. */
  isPresent?: (roomId: string, userId: string) => boolean;
};

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function clampRating(value: number, max: number): number {
  const cap = Number.isFinite(max) && max > 0 ? max : 1;
  const numeric = Number.isFinite(value) ? value : 0;
  return clamp(numeric, 0, cap);
}

function clampUnit(value: number): number {
  return clampRating(value, 1);
}

function resolveCardValue(value: unknown, fallback: number): number {
  const numeric =
    typeof value === 'number' && Number.isFinite(value) ? value : fallback;
  const rounded = Math.round(numeric);
  return clamp(rounded, 1, 6);
}

function shuffle<T>(items: T[]): T[] {
  const array = [...items];
  for (let i = array.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }
  return array;
}

function toIso(timestamp: number): string {
  return new Date(timestamp).toISOString();
}

type CardTranslationSource = {
  locale: string;
  title: string;
  body: string;
};

type CardSource = {
  id: string;
  category?: string | null;
  impactHonesty?: number | null;
  impactFairness?: number | null;
  impactResponsibility?: number | null;
  payload?: Record<string, unknown> | null;
  translations?: CardTranslationSource[];
};

async function defaultCardProvider({
  room,
  playerCount,
  locale,
}: Parameters<CardProvider>[0]): Promise<GameVirtueCard[]> {
  const resolvedLocale = (locale ?? 'ru').toLowerCase();
  const rawCards = await listCards();
  const cards = (Array.isArray(rawCards)
    ? rawCards
    : []) as unknown as CardSource[];
  const shuffled = shuffle(cards);
  const mapped: GameVirtueCard[] = [];

  for (const card of shuffled) {
    if (mapped.length >= playerCount) {
      break;
    }
    const translations = Array.isArray(card.translations)
      ? card.translations
      : [];
    const translation =
      translations.find(
        (item) => item.locale.toLowerCase() === resolvedLocale,
      ) ??
      translations.find((item) =>
        item.locale.toLowerCase().startsWith(resolvedLocale.slice(0, 2)),
      ) ??
      translations[0];

    if (!translation) {
      continue;
    }

    const botAnswer = (card.payload as { botAnswer?: unknown } | null)
      ?.botAnswer;

    const localizedTranslations = translations
      .map((item) => ({
        locale: item.locale,
        title: item.title,
        description: item.body,
      }))
      .filter((item) => Boolean(item.title) && Boolean(item.description));

    const honesty = resolveCardValue(card.impactHonesty ?? 3, 3);
    const justice = resolveCardValue(card.impactFairness ?? 3, 3);
    const responsibility = resolveCardValue(card.impactResponsibility ?? 3, 3);

    mapped.push({
      id: card.id,
      title: translation.title,
      description: translation.body,
      honesty,
      justice,
      responsibility,
      category: card.category ?? undefined,
      locale: translation.locale,
      botAnswer:
        botAnswer && typeof botAnswer === 'object'
          ? (botAnswer as Record<string, string>)
          : undefined,
      translations:
        localizedTranslations.length > 0 ? localizedTranslations : undefined,
    });
  }

  if (mapped.length < playerCount) {
    throw Object.assign(new Error('not_enough_cards'), {
      code: 'not_enough_cards',
    });
  }

  return mapped;
}

export class GameManager extends EventEmitter<GameManagerEventMap> {
  private readonly sessions = new Map<string, GameSession>();

  private readonly defaultConfig: GameConfig;

  private readonly now: () => number;

  private readonly cardProvider: CardProvider;

  private readonly isPresent: (roomId: string, userId: string) => boolean;

  constructor(options: GameManagerOptions = {}) {
    super();
    this.now = options.now ?? (() => Date.now());
    this.defaultConfig = {
      ...DEFAULT_CONFIG,
      ...(options.defaultConfig ?? {}),
    };
    this.cardProvider = options.cardProvider ?? defaultCardProvider;
    this.isPresent = options.isPresent ?? (() => true);
  }

  /** A call during a running start gets its result; if it fails, it can be repeated. */
  async startRound(
    room: Room,
    configOverride?: Partial<GameConfig>,
  ): Promise<GameRoundSnapshot> {
    const starting = this.sessions.get(room.id)?.starting;
    if (starting) {
      return starting;
    }

    const session = this.ensureSession(room, configOverride);

    if (session.currentRound && session.currentRound.phase !== 'complete') {
      throw Object.assign(new Error('round_in_progress'), {
        code: 'round_in_progress',
      });
    }

    return this.openRound(session, room);
  }

  private openRound(
    session: GameSession,
    room: Room,
  ): Promise<GameRoundSnapshot> {
    session.starting = this.loadRound(session, room).finally(() => {
      session.starting = null;
    });
    return session.starting;
  }

  private async loadRound(
    session: GameSession,
    room: Room,
  ): Promise<GameRoundSnapshot> {
    const finished = session.currentRound;
    const roundNumber =
      ((finished ?? session.completedRounds.at(-1))?.roundNumber ?? 0) + 1;
    if (roundNumber > session.config.totalRounds) {
      throw Object.assign(new Error('round_limit_reached'), {
        code: 'round_limit_reached',
      });
    }

    const assignments = await this.buildRoundAssignments(
      session,
      room,
      roundNumber,
    );
    const startedAt = this.now();
    const answerDeadline = startedAt + session.config.answerDurationSec * 1000;

    const round: RoundInternal = {
      roundNumber,
      phase: 'answer',
      startedAt,
      answerDeadline,
      assignments,
      answers: [],
      reviewAssignments: [],
      ratings: [],
      scores: [],
      activeAppeal: null,
      appealQueue: [],
      appealHistory: [],
    };

    // The finished round stays current until the next one is ready.
    if (finished) {
      this.completeRound(session, finished);
    }
    session.currentRound = round;
    session.phase = 'answerPhase';
    session.startedAt = session.startedAt || startedAt;
    session.updatedAt = startedAt;
    session.finalResults = null;
    session.statsCommittedAt = null;

    this.scheduleAnswerDeadline(session, round);

    const snapshot = this.toRoundSnapshot(round);
    const scoreboard = this.getScoreboardArray(session);

    this.emit('round:start', {
      roomId: session.roomId,
      round: snapshot,
      scoreboard,
    });

    this.emit('round:collecting', {
      roomId: session.roomId,
      round: snapshot,
      scoreboard,
      deadline: toIso(round.answerDeadline),
    });

    this.autoSubmitPendingBotAnswers(session, round);

    if (
      round.phase === 'answer' &&
      round.answers.length >= round.assignments.length
    ) {
      this.transitionToReview(session);
    }

    return this.toRoundSnapshot(round);
  }

  endRound(roomId: string): GameRoundSnapshot {
    const session = this.getSession(roomId);
    const round = this.ensureActiveRound(session);

    if (round.phase === 'answer') {
      this.transitionToReview(session);
    }

    if (round.phase === 'review') {
      this.finalizeRound(session);
    }

    return this.toRoundSnapshot(round);
  }

  async nextRound(
    room: Room,
    configOverride?: Partial<GameConfig>,
  ): Promise<GameRoundSnapshot | null> {
    const starting = this.sessions.get(room.id)?.starting;
    if (starting) {
      return starting;
    }

    const session = this.ensureSession(room, configOverride);

    const round = this.ensureActiveRound(session);
    if (session.phase === 'finalPhase') {
      // Finalizing twice would commit the statistics twice.
      throw Object.assign(new Error('game_finished'), {
        code: 'game_finished',
        statusCode: 409,
      });
    }
    if (round.phase !== 'results' && round.phase !== 'complete') {
      throw Object.assign(new Error('round_not_completed'), {
        code: 'round_not_completed',
      });
    }

    if (round.roundNumber >= session.config.totalRounds) {
      this.completeRound(session, round);
      this.finalizeGame(session);
      return null;
    }

    return this.openRound(session, room);
  }

  private completeRound(session: GameSession, round: RoundInternal) {
    round.phase = 'complete';
    round.completedAt = round.completedAt ?? this.now();
    session.completedRounds.push(round);
    session.currentRound = null;
  }

  submitAnswer(
    roomId: string,
    playerId: string,
    text: string,
  ): GameRoundSnapshot {
    const session = this.getSession(roomId);
    const round = this.ensureActiveRound(session);

    if (round.phase !== 'answer') {
      throw Object.assign(new Error('phase_not_collecting'), {
        code: 'phase_not_collecting',
      });
    }

    const assignment = round.assignments.find(
      (item) => item.playerId === playerId,
    );
    if (!assignment) {
      throw Object.assign(new Error('player_not_assigned'), {
        code: 'player_not_assigned',
      });
    }

    const alreadyAnswered = round.answers.find(
      (answer) => answer.playerId === playerId,
    );
    if (alreadyAnswered) {
      throw Object.assign(new Error('answer_already_submitted'), {
        code: 'answer_already_submitted',
      });
    }

    const now = this.now();
    round.answers.push({
      id: randomUUID(),
      roundNumber: round.roundNumber,
      playerId,
      cardId: assignment.card.id,
      text: text.trim(),
      submittedAt: now,
    });

    session.updatedAt = now;

    const botAnswersAdded = this.autoSubmitPendingBotAnswers(session, round);

    if (round.phase !== 'answer') {
      return this.toRoundSnapshot(round);
    }

    if (round.answers.length >= round.assignments.length) {
      if (!botAnswersAdded) {
        this.handleAllAnswersCollected(session, round);
      }
      return this.toRoundSnapshot(round);
    }

    if (!botAnswersAdded) {
      const snapshot = this.toRoundSnapshot(round);
      const scoreboard = this.getScoreboardArray(session);

      this.emit('round:collecting', {
        roomId: session.roomId,
        round: snapshot,
        scoreboard,
        deadline: toIso(round.answerDeadline),
      });

      return snapshot;
    }

    return this.toRoundSnapshot(round);
  }

  submitRating(
    roomId: string,
    payload: {
      reviewerId: string;
      answerId: string;
      honesty: number;
      justice: number;
      responsibility: number;
    },
  ): GameRoundSnapshot {
    const session = this.getSession(roomId);
    const round = this.ensureActiveRound(session);

    if (round.phase !== 'review') {
      throw Object.assign(new Error('phase_not_review'), {
        code: 'phase_not_review',
      });
    }

    const assignment = round.reviewAssignments.find(
      (item) =>
        item.reviewerId === payload.reviewerId &&
        item.answerId === payload.answerId,
    );
    if (!assignment) {
      throw Object.assign(new Error('review_assignment_missing'), {
        code: 'review_assignment_missing',
      });
    }

    const targetCard =
      round.assignments.find((item) => item.card.id === assignment.cardId)
        ?.card ?? null;
    const maxHonesty = targetCard?.honesty ?? 1;
    const maxJustice = targetCard?.justice ?? 1;
    const maxResponsibility = targetCard?.responsibility ?? 1;

    const existing = round.ratings.find(
      (rating) =>
        rating.reviewerId === payload.reviewerId &&
        rating.answerId === payload.answerId,
    );
    if (existing) {
      existing.honesty = clampRating(payload.honesty, maxHonesty);
      existing.justice = clampRating(payload.justice, maxJustice);
      existing.responsibility = clampRating(
        payload.responsibility,
        maxResponsibility,
      );
      existing.updatedAt = toIso(this.now());
      existing.updatedAtMs = this.now();
    } else {
      const now = this.now();
      round.ratings.push({
        id: randomUUID(),
        roundNumber: round.roundNumber,
        answerId: payload.answerId,
        reviewerId: payload.reviewerId,
        honesty: clampRating(payload.honesty, maxHonesty),
        justice: clampRating(payload.justice, maxJustice),
        responsibility: clampRating(
          payload.responsibility,
          maxResponsibility,
        ),
        submittedAt: toIso(now),
        updatedAt: toIso(now),
        updatedAtMs: now,
      });
    }

    this.autoSubmitPendingBotRatings(session, round);

    const hasAssignments = round.reviewAssignments.length > 0;
    const allRatingsSubmitted =
      hasAssignments &&
      round.ratings.length >= round.reviewAssignments.length;

    if (allRatingsSubmitted) {
      this.accelerateReviewDeadline(session, round);
    }

    const snapshot = this.toRoundSnapshot(round);
    const scoreboard = this.getScoreboardArray(session);

    this.emit('round:review', {
      roomId: session.roomId,
      round: snapshot,
      scoreboard,
      assignments: round.reviewAssignments,
      deadline: round.reviewDeadline ? toIso(round.reviewDeadline) : undefined,
    });

    if (allRatingsSubmitted && !round.reviewDeadline) {
      this.finalizeRound(session);
      return this.toRoundSnapshot(round);
    }

    return snapshot;
  }

  applyAppeal(payload: GameRatingAppealPayload): GameRoundSnapshot {
    const session = this.getSession(payload.roomId);
    const round = this.findRoundByNumber(session, payload.roundNumber);
    if (!round) {
      throw Object.assign(new Error('round_not_found'), {
        code: 'round_not_found',
      });
    }

    const rating = round.ratings.find((item) => item.id === payload.ratingId);
    if (!rating) {
      throw Object.assign(new Error('rating_not_found'), {
        code: 'rating_not_found',
      });
    }

    const answer = round.answers.find((item) => item.id === rating.answerId) ?? null;
    const targetCard = answer
      ? round.assignments.find((item) => item.card.id === answer.cardId)?.card ?? null
      : null;
    const maxHonesty = targetCard?.honesty ?? 1;
    const maxJustice = targetCard?.justice ?? 1;
    const maxResponsibility = targetCard?.responsibility ?? 1;

    // Debug logging: Track appeal changes
    if (process.env.NODE_ENV !== 'production') {
      console.log(`[GameManager] Appeal applied in round ${payload.roundNumber}:`, {
        ratingId: payload.ratingId,
        answerId: rating.answerId,
        before: {
          honesty: rating.honesty,
          justice: rating.justice,
          responsibility: rating.responsibility,
        },
        after: {
          honesty: clampRating(payload.honesty, maxHonesty),
          justice: clampRating(payload.justice, maxJustice),
          responsibility: clampRating(payload.responsibility, maxResponsibility),
        },
        appealedBy: payload.updatedBy,
        reason: payload.reason,
      });
    }

    const now = this.now();
    rating.honesty = clampRating(payload.honesty, maxHonesty);
    rating.justice = clampRating(payload.justice, maxJustice);
    rating.responsibility = clampRating(
      payload.responsibility,
      maxResponsibility,
    );
    rating.appealedBy = payload.updatedBy;
    rating.appealReason = payload.reason;
    rating.updatedAt = toIso(now);
    rating.updatedAtMs = now;

    this.recalculateRoundScores(session, round);
    this.updateScoreboard(session);

    const snapshot = this.toRoundSnapshot(round);
    const scoreboard = this.getScoreboardArray(session);

    this.emit('round:results', {
      roomId: session.roomId,
      round: snapshot,
      scoreboard,
      roundScoreboard: round.scores,
    });

    if (session.phase === 'finalPhase' && session.finalResults) {
      this.finalizeGame(session);
    }

    return snapshot;
  }

  getPlayerId(roomId: string, userId: string): string | null {
    for (const player of this.sessions.get(roomId)?.players.values() ?? []) {
      if (player.userId === userId) {
        return player.id;
      }
    }
    return null;
  }

  getState(roomId: string): GameFlowState | null {
    const session = this.sessions.get(roomId);
    if (!session) {
      return null;
    }
    return this.toGameState(session);
  }

  destroy(roomId: string): void {
    const session = this.sessions.get(roomId);
    if (!session) {
      return;
    }
    this.clearTimer(session);
    this.sessions.delete(roomId);
  }

  private ensureSession(
    room: Room,
    configOverride?: Partial<GameConfig>,
  ): GameSession {
    let session = this.sessions.get(room.id);
    const mergedConfig: GameConfig = {
      ...this.defaultConfig,
      ...(configOverride ?? {}),
      totalRounds:
        configOverride?.totalRounds ??
        this.defaultConfig.totalRounds ??
        DEFAULT_CONFIG.totalRounds,
      answerDurationSec:
        configOverride?.answerDurationSec ??
        this.defaultConfig.answerDurationSec ??
        DEFAULT_CONFIG.answerDurationSec,
      reviewDurationSec:
        configOverride?.reviewDurationSec ??
        this.defaultConfig.reviewDurationSec ??
        DEFAULT_CONFIG.reviewDurationSec,
      locale:
        configOverride?.locale ??
        this.defaultConfig.locale ??
        DEFAULT_CONFIG.locale,
    };

    if (!session) {
      session = {
        roomId: room.id,
        hostId: room.hostId,
        config: mergedConfig,
        players: new Map<string, GamePlayer>(),
        phase: 'idle',
        currentRound: null,
        completedRounds: [],
        scoreboard: new Map<string, ScoreAccumulator>(),
        timer: null,
        starting: null,
        startedAt: 0,
        updatedAt: this.now(),
        finalResults: null,
        statsCommittedAt: null,
        statsCommit: null,
      };
      this.sessions.set(room.id, session);
    } else {
      session.hostId = room.hostId;
      session.config = mergedConfig;
      session.updatedAt = this.now();
    }

    this.syncPlayers(session, room.players);
    this.updateScoreboard(session);
    return session;
  }

  private syncPlayers(session: GameSession, players: PlayerState[]) {
    const existingIds = new Set(session.players.keys());
    const ordered = [...players].sort(
      (a, b) => (a.position ?? 0) - (b.position ?? 0),
    );

    ordered.forEach((player, index) => {
      if (player.role === 'SPECTATOR' || player.status === 'LEFT') {
        session.players.delete(player.id);
        existingIds.delete(player.id);
        return;
      }
      const record: GamePlayer = {
        id: player.id,
        userId: player.userId,
        displayName:
          player.displayName ?? player.nickname ?? `Player ${index + 1}`,
        avatarUrl: player.avatarUrl ?? null,
        order: player.position ?? index,
        isBot: player.userId === BOT_USER_ID || player.role === 'BOT',
      };
      session.players.set(player.id, record);
      existingIds.delete(player.id);
    });

    existingIds.forEach((id) => session.players.delete(id));
  }

  private async buildRoundAssignments(
    session: GameSession,
    room: Room,
    roundNumber: number,
  ) {
    const cards = await this.cardProvider({
      room,
      roundNumber,
      playerCount: session.players.size,
      locale: session.config.locale,
    });

    const shuffledPlayers = shuffle([...session.players.values()]);
    const assignments: RoundAssignmentInternal[] = [];

    shuffledPlayers.forEach((player, index) => {
      const card = cards[index];
      assignments.push({ playerId: player.id, card });
    });

    return assignments;
  }

  private scheduleAnswerDeadline(session: GameSession, round: RoundInternal) {
    this.clearTimer(session);
    const now = this.now();
    const delay = Math.max(0, round.answerDeadline - now);
    session.timer = setTimeout(() => {
      try {
        const current = this.ensureActiveRound(session);
        if (
          current.roundNumber === round.roundNumber &&
          current.phase === 'answer'
        ) {
          this.transitionToReview(session);
        }
      } catch (error) {
        if (process.env.NODE_ENV !== 'production') {
          console.error('[GameManager] answer deadline handler failed', error);
        }
      }
    }, delay);
  }

  private scheduleReviewDeadline(session: GameSession, round: RoundInternal) {
    if (!round.reviewDeadline) {
      return;
    }

    const now = this.now();
    const delay = Math.max(0, round.reviewDeadline - now);
    session.timer = setTimeout(() => {
      try {
        const current = this.ensureActiveRound(session);
        if (
          current.roundNumber === round.roundNumber &&
          current.phase === 'review'
        ) {
          this.finalizeRound(session);
        }
      } catch (error) {
        if (process.env.NODE_ENV !== 'production') {
          console.error('[GameManager] review deadline handler failed', error);
        }
      }
    }, delay);
  }

  private handleAllAnswersCollected(
    session: GameSession,
    round: RoundInternal,
  ): void {
    const accelerated = this.accelerateAnswerDeadline(session, round);
    const snapshot = this.toRoundSnapshot(round);
    const scoreboard = this.getScoreboardArray(session);

    this.emit('round:collecting', {
      roomId: session.roomId,
      round: snapshot,
      scoreboard,
      deadline: toIso(round.answerDeadline),
    });

    if (!accelerated) {
      this.transitionToReview(session);
    }
  }

  private accelerateAnswerDeadline(
    session: GameSession,
    round: RoundInternal,
  ): boolean {
    const now = this.now();
    const targetDeadline = now + ANSWER_FAST_FORWARD_MS;

    if (round.answerDeadline <= targetDeadline) {
      return false;
    }

    round.answerDeadline = targetDeadline;
    session.updatedAt = now;
    this.scheduleAnswerDeadline(session, round);
    return true;
  }

  private accelerateReviewDeadline(
    session: GameSession,
    round: RoundInternal,
  ): boolean {
    const now = this.now();
    const targetDeadline = now + REVIEW_FAST_FORWARD_MS;

    if (!round.reviewDeadline || round.reviewDeadline > targetDeadline) {
      round.reviewDeadline = targetDeadline;
      session.updatedAt = now;
      this.scheduleReviewDeadline(session, round);
      return true;
    }

    return false;
  }

  private transitionToReview(session: GameSession) {
    const round = this.ensureActiveRound(session);
    if (round.phase !== 'answer') {
      return;
    }

    const now = this.now();
    round.phase = 'review';
    round.reviewDeadline = now + session.config.reviewDurationSec * 1000;
    round.reviewAssignments = this.distributeAnswers(session, round);
    session.phase = 'reviewPhase';
    session.updatedAt = now;
    this.clearTimer(session);

    if (round.reviewAssignments.length === 0) {
      this.finalizeRound(session);
      return;
    }

    this.scheduleReviewDeadline(session, round);

    const snapshot = this.toRoundSnapshot(round);
    const scoreboard = this.getScoreboardArray(session);

    this.emit('round:review', {
      roomId: session.roomId,
      round: snapshot,
      scoreboard,
      assignments: round.reviewAssignments,
      deadline: round.reviewDeadline ? toIso(round.reviewDeadline) : undefined,
    });

    this.autoSubmitPendingBotRatings(session, round);

    const shouldAccelerate =
      round.phase === 'review' &&
      round.reviewAssignments.length > 0 &&
      round.ratings.length >= round.reviewAssignments.length;

    if (!shouldAccelerate) {
      return;
    }

    this.accelerateReviewDeadline(session, round);

    const acceleratedSnapshot = this.toRoundSnapshot(round);
    const acceleratedScoreboard = this.getScoreboardArray(session);

    this.emit('round:review', {
      roomId: session.roomId,
      round: acceleratedSnapshot,
      scoreboard: acceleratedScoreboard,
      assignments: round.reviewAssignments,
      deadline: round.reviewDeadline ? toIso(round.reviewDeadline) : undefined,
    });

    if (!round.reviewDeadline) {
      this.finalizeRound(session);
    }
  }

  private finalizeRound(session: GameSession) {
    const round = this.ensureActiveRound(session);
    if (round.phase === 'results' || round.phase === 'complete') {
      return;
    }

    this.recalculateRoundScores(session, round);

    // Debug logging: Capture raw data immediately after score calculation
    if (process.env.NODE_ENV !== 'production') {
      console.log(`[GameManager] Round ${round.roundNumber} finalized:`, {
        roundNumber: round.roundNumber,
        answersCount: round.answers.length,
        ratingsCount: round.ratings.length,
        scoresCount: round.scores.length,
        rawData: {
          answers: round.answers.map((a) => ({ id: a.id, playerId: a.playerId })),
          ratings: round.ratings.map((r) => ({
            id: r.id,
            answerId: r.answerId,
            reviewerId: r.reviewerId,
            honesty: r.honesty,
            justice: r.justice,
            responsibility: r.responsibility,
          })),
          scores: round.scores.map((s) => ({
            playerId: s.playerId,
            honestyScore: s.honestyScore,
            justiceScore: s.justiceScore,
            responsibilityScore: s.responsibilityScore,
            totalPoints: s.totalPoints,
            ratingsCount: s.ratingsCount,
          })),
        },
      });
    }

    round.phase = 'results';
    round.completedAt = this.now();
    session.phase = 'resultsPhase';
    session.updatedAt = round.completedAt;
    this.clearTimer(session);

    this.updateScoreboard(session);

    const snapshot = this.toRoundSnapshot(round);
    const scoreboard = this.getScoreboardArray(session);

    this.emit('round:results', {
      roomId: session.roomId,
      round: snapshot,
      scoreboard,
      roundScoreboard: round.scores,
    });

    if (round.roundNumber >= session.config.totalRounds) {
      this.finalizeGame(session);
    }
  }

  private recalculateRoundScores(session: GameSession, round: RoundInternal) {
    const scoreByPlayer = new Map<string, GameRoundScore>();

    const answersByPlayer = new Map(
      round.answers.map((answer) => [answer.playerId, answer] as const),
    );

    // Debug logging: Track calculation inputs
    if (process.env.NODE_ENV !== 'production') {
      console.log(`[GameManager] Recalculating scores for round ${round.roundNumber}:`, {
        assignmentsCount: round.assignments.length,
        answersCount: round.answers.length,
        ratingsCount: round.ratings.length,
      });
    }

    for (const assignment of round.assignments) {
      const answer = answersByPlayer.get(assignment.playerId);
      const ratings = round.ratings.filter(
        (rating) => rating.answerId === answer?.id,
      );

      const rawHonesty = ratings.length
        ? ratings.reduce((sum, item) => sum + item.honesty, 0) / ratings.length
        : 0;
      const rawJustice = ratings.length
        ? ratings.reduce((sum, item) => sum + item.justice, 0) / ratings.length
        : 0;
      const rawResponsibility = ratings.length
        ?
            ratings.reduce((sum, item) => sum + item.responsibility, 0) /
            ratings.length
        : 0;

      const averageHonesty =
        assignment.card.honesty > 0
          ? rawHonesty / assignment.card.honesty
          : 0;
      const averageJustice =
        assignment.card.justice > 0
          ? rawJustice / assignment.card.justice
          : 0;
      const averageResponsibility =
        assignment.card.responsibility > 0
          ? rawResponsibility / assignment.card.responsibility
          : 0;

      const honestyScore = rawHonesty;
      const justiceScore = rawJustice;
      const responsibilityScore = rawResponsibility;
      const totalPoints = honestyScore + justiceScore + responsibilityScore;

      // Debug logging: Track each player's score calculation
      if (process.env.NODE_ENV !== 'production') {
        console.log(`[GameManager] Score for ${assignment.playerId}:`, {
          cardId: assignment.card.id,
          cardMaxValues: {
            honesty: assignment.card.honesty,
            justice: assignment.card.justice,
            responsibility: assignment.card.responsibility,
          },
          ratingsReceived: ratings.length,
          ratingValues: ratings.map((r) => ({
            reviewerId: r.reviewerId,
            honesty: r.honesty,
            justice: r.justice,
            responsibility: r.responsibility,
          })),
          averages: { rawHonesty, rawJustice, rawResponsibility },
          normalizedAverages: {
            averageHonesty,
            averageJustice,
            averageResponsibility,
          },
          finalScores: { honestyScore, justiceScore, responsibilityScore, totalPoints },
        });
      }

      scoreByPlayer.set(assignment.playerId, {
        roundNumber: round.roundNumber,
        playerId: assignment.playerId,
        cardId: assignment.card.id,
        cardHonesty: assignment.card.honesty,
        cardJustice: assignment.card.justice,
        cardResponsibility: assignment.card.responsibility,
        averageHonesty,
        averageJustice,
        averageResponsibility,
        honestyScore,
        justiceScore,
        responsibilityScore,
        totalPoints,
        ratingsCount: ratings.length,
      });
    }

    round.scores = [...scoreByPlayer.values()];
    this.updateScoreboard(session);
  }

  private updateScoreboard(session: GameSession) {
    const roundsByNumber = new Map<number, RoundInternal>();
    for (const round of session.completedRounds) {
      roundsByNumber.set(round.roundNumber, round);
    }
    if (
      session.currentRound &&
      (session.currentRound.phase === 'results' ||
        session.currentRound.phase === 'complete')
    ) {
      roundsByNumber.set(session.currentRound.roundNumber, session.currentRound);
    }

    const accumulators = new Map<string, ScoreAccumulator>();

    for (const player of session.players.values()) {
      accumulators.set(player.id, {
        playerId: player.id,
        displayName: player.displayName,
        avatarUrl: player.avatarUrl ?? null,
        totalPoints: 0,
        honestyTotal: 0,
        justiceTotal: 0,
        responsibilityTotal: 0,
        rounds: [],
      });
    }

    const scoresByPlayer = new Map<string, Map<number, GameRoundScore>>();

    for (const round of roundsByNumber.values()) {
      for (const score of round.scores) {
        if (!accumulators.has(score.playerId)) {
          continue;
        }
        let perRound = scoresByPlayer.get(score.playerId);
        if (!perRound) {
          perRound = new Map<number, GameRoundScore>();
          scoresByPlayer.set(score.playerId, perRound);
        }
        perRound.set(round.roundNumber, score);
      }
    }

    for (const [playerId, accumulator] of accumulators) {
      const perRound = scoresByPlayer.get(playerId);
      if (!perRound || perRound.size === 0) {
        continue;
      }

      const orderedScores = [...perRound.entries()]
        .sort((a, b) => a[0] - b[0])
        .map(([, score]) => score);

      let totalPoints = 0;
      let honestyTotal = 0;
      let justiceTotal = 0;
      let responsibilityTotal = 0;

      for (const score of orderedScores) {
        totalPoints += score.totalPoints;
        honestyTotal += score.honestyScore;
        justiceTotal += score.justiceScore;
        responsibilityTotal += score.responsibilityScore;
      }

      // Averages leave a tiny error that depends on the order of the scores;
      // equal totals must compare as equal.
      accumulator.totalPoints = Number(totalPoints.toFixed(6));
      accumulator.honestyTotal = honestyTotal;
      accumulator.justiceTotal = justiceTotal;
      accumulator.responsibilityTotal = responsibilityTotal;
      accumulator.rounds = orderedScores;
    }

    session.scoreboard = accumulators;
  }

  setActiveAppeal(
    roomId: string,
    roundNumber: number,
    appeal: RoundAppeal,
  ): boolean {
    const session = this.sessions.get(roomId);
    if (!session) {
      return false;
    }
    const round = this.findRoundByNumber(session, roundNumber);
    if (!round) {
      return false;
    }
    const cloned = this.cloneAppeal(appeal);
    if (!cloned) {
      return false;
    }

    const now = this.now();
    const queue = [...round.appealQueue];
    const queueIndex = queue.findIndex((entry) => entry.id === cloned.id);
    const historyWithout = round.appealHistory.filter(
      (entry) => entry.id !== cloned.id,
    );

    let updated = false;

    const activePending =
      round.activeAppeal &&
      round.activeAppeal.status === 'PENDING' &&
      round.activeAppeal.stage !== 'RESOLVED';

    if (round.activeAppeal && round.activeAppeal.id === cloned.id) {
      round.activeAppeal = { ...cloned, queuePosition: null };
      updated = true;
    } else if (activePending) {
      if (queueIndex >= 0) {
        queue[queueIndex] = cloned;
      } else {
        queue.push(cloned);
      }
      updated = true;
    } else {
      round.activeAppeal = { ...cloned, queuePosition: null };
      updated = true;
    }

    if (round.activeAppeal && round.activeAppeal.id !== cloned.id) {
      if (queueIndex >= 0) {
        queue[queueIndex] = cloned;
      }
    }

    const activeId = round.activeAppeal?.id ?? null;
    round.appealQueue = this.normalizeAppealQueue(
      queue.filter(
        (entry) => entry.status === 'PENDING' && entry.id !== activeId,
      ),
    );
    round.appealHistory = historyWithout;
    session.updatedAt = now;
    this.syncAppealPhase(session, round);
    return updated;
  }

  appendAppealDiscussion(
    roomId: string,
    roundNumber: number,
    appealId: string,
    message: RoundAppealDiscussionMessage,
  ): boolean {
    const session = this.sessions.get(roomId);
    if (!session) {
      return false;
    }
    const round = this.findRoundByNumber(session, roundNumber);
    if (!round) {
      return false;
    }

    const clonedMessage = { ...message };
    let updated = false;

    if (round.activeAppeal && round.activeAppeal.id === appealId) {
      const exists = round.activeAppeal.discussion.some(
        (entry) => entry.id === clonedMessage.id,
      );
      if (!exists) {
        round.activeAppeal = {
          ...round.activeAppeal,
          discussion: [...round.activeAppeal.discussion, clonedMessage],
        };
        updated = true;
      }
    }

    const nextHistory = round.appealHistory.map((entry) => {
      if (entry.id !== appealId) {
        return entry;
      }
      const exists = entry.discussion.some(
        (item) => item.id === clonedMessage.id,
      );
      if (exists) {
        return entry;
      }
      updated = true;
      return {
        ...entry,
        discussion: [...entry.discussion, clonedMessage],
      };
    });

    let queueUpdated = false;
    const nextQueue = round.appealQueue.map((entry) => {
      if (entry.id !== appealId) {
        return entry;
      }
      const exists = entry.discussion.some(
        (item) => item.id === clonedMessage.id,
      );
      if (exists) {
        return entry;
      }
      queueUpdated = true;
      return {
        ...entry,
        discussion: [...entry.discussion, clonedMessage],
      };
    });

    if (queueUpdated) {
      updated = true;
      round.appealQueue = this.normalizeAppealQueue(nextQueue);
    }

    if (updated) {
      round.appealHistory = nextHistory;
      session.updatedAt = this.now();
    }

    return updated;
  }

  updateAppealVote(
    roomId: string,
    roundNumber: number,
    appealId: string,
    vote: RoundAppealVote,
    summary: Record<RoundAppealVoteChoice, number>,
  ): boolean {
    const session = this.sessions.get(roomId);
    if (!session) {
      return false;
    }
    const round = this.findRoundByNumber(session, roundNumber);
    if (!round) {
      return false;
    }

    const applyVote = (appeal: RoundAppeal): RoundAppeal => {
      const filtered = appeal.votes.filter(
        (existing) => existing.voterId !== vote.voterId,
      );
      const nextVotes = [...filtered, { ...vote }];
      return {
        ...appeal,
        votes: nextVotes,
        voteSummary: { ...summary },
      };
    };

    let updated = false;

    if (round.activeAppeal && round.activeAppeal.id === appealId) {
      round.activeAppeal = applyVote(round.activeAppeal);
      updated = true;
    }

    const nextHistory = round.appealHistory.map((entry) => {
      if (entry.id !== appealId) {
        return entry;
      }
      updated = true;
      return applyVote(entry);
    });

    let queueUpdated = false;
    const nextQueue = round.appealQueue.map((entry) => {
      if (entry.id !== appealId) {
        return entry;
      }
      queueUpdated = true;
      return applyVote(entry);
    });

    if (queueUpdated) {
      updated = true;
      round.appealQueue = this.normalizeAppealQueue(nextQueue);
    }

    if (updated) {
      round.appealHistory = nextHistory;
      session.updatedAt = this.now();
    }

    return updated;
  }

  updateAppealStage(
    roomId: string,
    roundNumber: number,
    appealId: string,
    stage: RoundAppealStage,
    discussionEndsAt?: string | null,
    votingEndsAt?: string | null,
  ): boolean {
    const session = this.sessions.get(roomId);
    if (!session) {
      return false;
    }
    const round = this.findRoundByNumber(session, roundNumber);
    if (!round) {
      return false;
    }

    const applyStage = (appeal: RoundAppeal): RoundAppeal => {
      const nextDiscussionEndsAt =
        discussionEndsAt !== undefined
          ? discussionEndsAt ?? null
          : appeal.discussionEndsAt ?? null;
      const nextVotingEndsAt =
        votingEndsAt !== undefined
          ? votingEndsAt ?? null
          : appeal.votingEndsAt ?? null;
      return {
        ...appeal,
        stage,
        discussionEndsAt: nextDiscussionEndsAt,
        votingEndsAt: nextVotingEndsAt,
      };
    };

    let updated = false;

    if (round.activeAppeal && round.activeAppeal.id === appealId) {
      round.activeAppeal = applyStage(round.activeAppeal);
      updated = true;
    }

    const nextHistory = round.appealHistory.map((entry) => {
      if (entry.id !== appealId) {
        return entry;
      }
      updated = true;
      return applyStage(entry);
    });

    let queueUpdated = false;
    const nextQueue = round.appealQueue.map((entry) => {
      if (entry.id !== appealId) {
        return entry;
      }
      queueUpdated = true;
      return applyStage(entry);
    });

    if (queueUpdated) {
      updated = true;
      round.appealQueue = this.normalizeAppealQueue(nextQueue);
    }

    if (updated) {
      round.appealHistory = nextHistory;
      session.updatedAt = this.now();
    }

    return updated;
  }

  resolveAppeal(
    roomId: string,
    roundNumber: number,
    appeal: RoundAppeal,
    roundScores?: GameRoundScore[],
  ): boolean {
    const session = this.sessions.get(roomId);
    if (!session) {
      return false;
    }
    const round = this.findRoundByNumber(session, roundNumber);
    if (!round) {
      return false;
    }

    const cloned = this.cloneAppeal(appeal);
    if (!cloned) {
      return false;
    }

    if (round.activeAppeal && round.activeAppeal.id === cloned.id) {
      round.activeAppeal = null;
    }

    const filteredHistory = round.appealHistory.filter(
      (entry) => entry.id !== cloned.id,
    );

    const pendingQueue = round.appealQueue.filter(
      (entry) => entry.id !== cloned.id,
    );
    round.appealQueue = this.normalizeAppealQueue(pendingQueue);

    round.appealHistory = [
      ...filteredHistory,
      {
        ...cloned,
        queuePosition: null,
      },
    ];

    if (!round.activeAppeal) {
      const nextActive = this.promoteNextAppeal(round);
      if (nextActive) {
        round.activeAppeal = nextActive;
      }
    }

    if (Array.isArray(roundScores) && roundScores.length > 0) {
      round.scores = roundScores.map((score) => ({ ...score }));
    }

    session.updatedAt = this.now();
    this.syncAppealPhase(session, round);
    this.updateScoreboard(session);
    return true;
  }

  private cloneAppeal(appeal: RoundAppeal | null): RoundAppeal | null {
    if (!appeal) {
      return null;
    }
    return {
      ...appeal,
      discussion: appeal.discussion.map((message) => ({ ...message })),
      votes: appeal.votes.map((vote) => ({ ...vote })),
      voteSummary: appeal.voteSummary ? { ...appeal.voteSummary } : undefined,
      revision: appeal.revision ? { ...appeal.revision } : null,
    };
  }

  private normalizeAppealQueue(queue: RoundAppeal[]): RoundAppeal[] {
    const normalized: RoundAppeal[] = [];
    queue.forEach((entry, index) => {
      const cloned = this.cloneAppeal(entry);
      if (!cloned) {
        return;
      }
      normalized.push({
        ...cloned,
        queuePosition: index + 1,
      });
    });
    return normalized;
  }

  private promoteNextAppeal(round: RoundInternal): RoundAppeal | null {
    if (round.appealQueue.length === 0) {
      return null;
    }
    const [head, ...rest] = round.appealQueue;
    round.appealQueue = this.normalizeAppealQueue(rest);
    const cloned = this.cloneAppeal(head);
    if (!cloned) {
      return null;
    }
    return {
      ...cloned,
      queuePosition: null,
    };
  }

  private syncAppealPhase(session: GameSession, round: RoundInternal): void {
    if (session.phase === 'finalPhase') {
      return;
    }
    const hasActive = Boolean(
      round.activeAppeal &&
        round.activeAppeal.status === 'PENDING' &&
        round.activeAppeal.stage !== 'RESOLVED',
    );
    if (hasActive) {
      session.phase = 'appealPhase';
      return;
    }
    if (session.phase === 'appealPhase') {
      session.phase = 'resultsPhase';
    }
  }

  private computeAppealVoteSummary(
    votes: RoundAppealVote[],
  ): Record<RoundAppealVoteChoice, number> {
    return {
      INCREASE: votes.filter((vote) => vote.choice === 'INCREASE').length,
      KEEP: votes.filter((vote) => vote.choice === 'KEEP').length,
      DECREASE: votes.filter((vote) => vote.choice === 'DECREASE').length,
    };
  }

  private finalizeGame(session: GameSession) {
    const scoreboard = this.getScoreboardArray(session);
    const rounds = [...session.completedRounds];
    if (session.currentRound && session.currentRound.phase === 'results') {
      rounds.push(session.currentRound);
    }

    const titles = this.determineTitles(scoreboard);
    session.phase = 'finalPhase';
    session.updatedAt = this.now();
    session.finalResults = {
      roomId: session.roomId,
      scoreboard,
      titles,
      rounds: rounds.map((round) => this.toRoundSnapshot(round)),
    };
    session.statsCommittedAt = null;

    this.emit('game:finalResults', {
      roomId: session.roomId,
      results: session.finalResults,
    });
  }

  /** A call during a running `save` gets its result; if it fails, it can be repeated. */
  async commitFinalResults(
    roomId: string,
    save: (committedAt: string) => Promise<unknown>,
  ): Promise<GameStatsCommittedPayload> {
    const session = this.sessions.get(roomId);
    if (!session) {
      throw Object.assign(new Error('game_session_not_found'), {
        code: 'game_session_not_found',
        statusCode: 404,
      });
    }
    if (session.phase !== 'finalPhase' || !session.finalResults) {
      throw Object.assign(new Error('final_results_unavailable'), {
        code: 'final_results_unavailable',
        statusCode: 400,
      });
    }
    if (session.statsCommittedAt) {
      throw Object.assign(new Error('stats_already_committed'), {
        code: 'stats_already_committed',
        statusCode: 409,
      });
    }

    session.statsCommit ??= this.saveFinalResults(session, save).finally(() => {
      session.statsCommit = null;
    });
    return session.statsCommit;
  }

  private async saveFinalResults(
    session: GameSession,
    save: (committedAt: string) => Promise<unknown>,
  ): Promise<GameStatsCommittedPayload> {
    // `updatedAt` stays: the final table shows the game's duration up to it.
    const now = this.now();
    const payload: GameStatsCommittedPayload = {
      roomId: session.roomId,
      committedAt: toIso(now),
    };
    await save(payload.committedAt);
    session.statsCommittedAt = now;
    this.emit('game:statsCommitted', payload);
    return payload;
  }

  private determineTitles(
    scoreboard: GameScoreboardEntry[],
  ): GamePlayerTitle[] {
    const titles: GamePlayerTitle[] = [];
    if (scoreboard.length === 0) {
      return titles;
    }

    const maxJustice = Math.max(...scoreboard.map((item) => item.justiceTotal));
    const maxResponsibility = Math.max(
      ...scoreboard.map((item) => item.responsibilityTotal),
    );
    const maxTotal = Math.max(...scoreboard.map((item) => item.totalPoints));

    scoreboard
      .filter((item) => item.justiceTotal === maxJustice)
      .forEach((item) =>
        titles.push({
          type: 'most-just',
          playerId: item.playerId,
          value: item.justiceTotal,
        }),
      );

    scoreboard
      .filter((item) => item.responsibilityTotal === maxResponsibility)
      .forEach((item) =>
        titles.push({
          type: 'most-responsible',
          playerId: item.playerId,
          value: item.responsibilityTotal,
        }),
      );

    scoreboard
      .filter((item) => item.totalPoints === maxTotal)
      .forEach((item) =>
        titles.push({
          type: 'best-answer',
          playerId: item.playerId,
          value: item.totalPoints,
        }),
      );

    return titles;
  }

  private getPlayer(
    session: GameSession,
    playerId: string,
  ): GamePlayer | undefined {
    return session.players.get(playerId);
  }

  private isBotPlayer(session: GameSession, playerId: string): boolean {
    return Boolean(this.getPlayer(session, playerId)?.isBot);
  }

  private botAnswerFor(card: GameVirtueCard) {
    const translations = { ...BOT_FALLBACK_ANSWERS, ...card.botAnswer };
    const locale = card.locale ?? 'ru';
    return {
      text: translations[locale] ?? translations.ru,
      translations,
    };
  }

  private generateBotRatingValues(
    round: RoundInternal,
    assignment: RoundReviewAssignmentInternal,
  ): { honesty: number; justice: number; responsibility: number } {
    const answer =
      round.answers.find((item) => item.id === assignment.answerId) ?? null;
    const targetCard = answer
      ? round.assignments.find((item) => item.playerId === answer.playerId)
          ?.card ?? null
      : null;

    const maxHonesty = targetCard?.honesty ?? 1;
    const maxJustice = targetCard?.justice ?? 1;
    const maxResponsibility = targetCard?.responsibility ?? 1;
    if (!targetCard) {
      return {
        honesty: clampRating(0.5, maxHonesty),
        justice: clampRating(0.5, maxJustice),
        responsibility: clampRating(0.5, maxResponsibility),
      };
    }

    return {
      honesty: clampRating(maxHonesty, maxHonesty),
      justice: clampRating(maxJustice, maxJustice),
      responsibility: clampRating(maxResponsibility, maxResponsibility),
    };
  }

  private autoSubmitPendingBotAnswers(
    session: GameSession,
    round: RoundInternal,
  ): boolean {
    if (round.phase !== 'answer') {
      return false;
    }

    let changed = false;

    for (const assignment of round.assignments) {
      if (!this.isBotPlayer(session, assignment.playerId)) {
        continue;
      }

      const alreadyAnswered = round.answers.some(
        (answer) => answer.playerId === assignment.playerId,
      );
      if (alreadyAnswered) {
        continue;
      }

      const now = this.now();
      round.answers.push({
        id: randomUUID(),
        roundNumber: round.roundNumber,
        playerId: assignment.playerId,
        cardId: assignment.card.id,
        ...this.botAnswerFor(assignment.card),
        submittedAt: now,
      });
      session.updatedAt = now;
      changed = true;
    }

    if (changed) {
      if (round.answers.length >= round.assignments.length) {
        this.handleAllAnswersCollected(session, round);
      } else {
        const snapshot = this.toRoundSnapshot(round);
        const scoreboard = this.getScoreboardArray(session);

        this.emit('round:collecting', {
          roomId: session.roomId,
          round: snapshot,
          scoreboard,
          deadline: toIso(round.answerDeadline),
        });
      }
    }

    return changed;
  }

  private autoSubmitPendingBotRatings(
    session: GameSession,
    round: RoundInternal,
  ): boolean {
    if (round.phase !== 'review' || round.reviewAssignments.length === 0) {
      return false;
    }

    let changed = false;

    for (const assignment of round.reviewAssignments) {
      if (!this.isBotPlayer(session, assignment.reviewerId)) {
        continue;
      }

      const existing = round.ratings.find(
        (rating) =>
          rating.reviewerId === assignment.reviewerId &&
          rating.answerId === assignment.answerId,
      );
      if (existing) {
        continue;
      }

      const values = this.generateBotRatingValues(round, assignment);
      const now = this.now();
      round.ratings.push({
        id: randomUUID(),
        roundNumber: round.roundNumber,
        answerId: assignment.answerId,
        reviewerId: assignment.reviewerId,
        honesty: values.honesty,
        justice: values.justice,
        responsibility: values.responsibility,
        submittedAt: toIso(now),
        updatedAt: toIso(now),
        updatedAtMs: now,
      });
      session.updatedAt = now;
      changed = true;
    }

    if (changed) {
      const snapshot = this.toRoundSnapshot(round);
      const scoreboard = this.getScoreboardArray(session);

      this.emit('round:review', {
        roomId: session.roomId,
        round: snapshot,
        scoreboard,
        assignments: round.reviewAssignments,
        deadline: round.reviewDeadline
          ? toIso(round.reviewDeadline)
          : undefined,
      });
    }

    return changed;
  }

  /**
   * Who rates whose answer. Each player rates one answer, never their own. The
   * authors, in random order, rate one another in a circle, so every answer is
   * assigned a reviewer; players without an answer then take the least reviewed
   * ones. A reviewer who is not connected now does not count as one: when nobody
   * is free to stand in, the connected authors rate one another and the answers
   * of the absent ones stay unrated. An answer also stays unrated when its only
   * reviewer leaves or does not rate.
   */
  private distributeAnswers(
    session: GameSession,
    round: RoundInternal,
  ): RoundReviewAssignmentInternal[] {
    const canReview = (playerId: string) => {
      const player = session.players.get(playerId);
      return Boolean(
        player && (player.isBot || this.isPresent(session.roomId, player.userId)),
      );
    };
    const shuffled = shuffle(round.answers);
    const present = shuffled.filter((answer) => canReview(answer.playerId));
    const absent = shuffled.filter((answer) => !present.includes(answer));
    // In one circle at most one answer of a connected author waits for an absent
    // reviewer, and it is the first one: a free player takes it first.
    const answers = [...present, ...absent];
    const authors = new Set(answers.map((answer) => answer.playerId));
    const others = [...session.players.keys()].filter((id) => !authors.has(id));
    const circles =
      present.length > 1 && !others.some(canReview)
        ? [present, absent]
        : [answers];
    const reviewsOf = new Map<string, number>(
      answers.map((answer) => [answer.id, 0]),
    );
    const assignments: RoundReviewAssignmentInternal[] = [];

    const assign = (reviewerId: string, answer: RoundAnswerInternal) => {
      if (canReview(reviewerId)) {
        reviewsOf.set(answer.id, (reviewsOf.get(answer.id) ?? 0) + 1);
      }
      assignments.push({
        id: randomUUID(),
        reviewerId,
        answerId: answer.id,
        roundNumber: round.roundNumber,
        cardId: answer.cardId,
        assignedAt: this.now(),
      });
    };

    for (const circle of circles) {
      circle.forEach((own, index) => {
        const next = circle[(index + 1) % circle.length];
        // The only absent author still gets an answer to rate after coming back.
        const answer = next === own ? answers.find((item) => item !== own) : next;
        if (answer && session.players.has(own.playerId)) {
          assign(own.playerId, answer);
        }
      });
    }

    for (const id of answers.length > 0 ? shuffle(others) : []) {
      assign(
        id,
        answers.reduce((least, answer) =>
          (reviewsOf.get(answer.id) ?? 0) < (reviewsOf.get(least.id) ?? 0)
            ? answer
            : least,
        ),
      );
    }

    return assignments;
  }

  private getScoreboardArray(session: GameSession): GameScoreboardEntry[] {
    return [...session.scoreboard.values()].sort((a, b) => {
      if (b.totalPoints !== a.totalPoints) {
        return b.totalPoints - a.totalPoints;
      }
      if (b.honestyTotal !== a.honestyTotal) {
        return b.honestyTotal - a.honestyTotal;
      }
      if (b.justiceTotal !== a.justiceTotal) {
        return b.justiceTotal - a.justiceTotal;
      }
      return b.responsibilityTotal - a.responsibilityTotal;
    });
  }

  private ensureActiveRound(session: GameSession): RoundInternal {
    if (!session.currentRound) {
      throw Object.assign(new Error('round_not_active'), {
        code: 'round_not_active',
      });
    }
    return session.currentRound;
  }

  private getSession(roomId: string): GameSession {
    const session = this.sessions.get(roomId);
    if (!session) {
      throw Object.assign(new Error('game_not_started'), {
        code: 'game_not_started',
      });
    }
    return session;
  }

  private toRoundSnapshot(round: RoundInternal): GameRoundSnapshot {
    return {
      roundNumber: round.roundNumber,
      phase: round.phase,
      startedAt: toIso(round.startedAt),
      answerDeadline: toIso(round.answerDeadline),
      reviewDeadline: round.reviewDeadline
        ? toIso(round.reviewDeadline)
        : undefined,
      completedAt: round.completedAt ? toIso(round.completedAt) : undefined,
      assignments: round.assignments.map((item) => ({
        playerId: item.playerId,
        card: item.card,
      })),
      answers: round.answers.map((item) => ({
        id: item.id,
        roundNumber: item.roundNumber,
        playerId: item.playerId,
        cardId: item.cardId,
        text: item.text,
        translations: item.translations,
        submittedAt: toIso(item.submittedAt),
      })),
      reviewAssignments: round.reviewAssignments.map((item) => ({
        id: item.id,
        reviewerId: item.reviewerId,
        answerId: item.answerId,
        roundNumber: item.roundNumber,
        cardId: item.cardId,
      })),
      ratings: round.ratings.map((item) => ({
        id: item.id,
        roundNumber: item.roundNumber,
        answerId: item.answerId,
        reviewerId: item.reviewerId,
        honesty: item.honesty,
        justice: item.justice,
        responsibility: item.responsibility,
        submittedAt: item.submittedAt,
        updatedAt: item.updatedAt,
        appealedBy: item.appealedBy,
        appealReason: item.appealReason,
      })),
      scores: round.scores,
      activeAppeal: this.cloneAppeal(round.activeAppeal),
      appealQueue: round.appealQueue
        .map((appeal) => this.cloneAppeal(appeal))
        .filter((item): item is RoundAppeal => Boolean(item)),
      appealHistory: round.appealHistory
        .map((appeal) => this.cloneAppeal(appeal))
        .filter((item): item is RoundAppeal => Boolean(item)),
    };
  }

  private toGameState(session: GameSession): GameFlowState {
    return {
      roomId: session.roomId,
      hostId: session.hostId,
      phase: session.phase,
      config: session.config,
      currentRound: session.currentRound
        ? this.toRoundSnapshot(session.currentRound)
        : null,
      completedRounds: session.completedRounds.map((round) =>
        this.toRoundSnapshot(round),
      ),
      scoreboard: this.getScoreboardArray(session),
      finalResults: session.finalResults,
      statsCommittedAt: session.statsCommittedAt
        ? toIso(session.statsCommittedAt)
        : null,
      startedAt: session.startedAt
        ? toIso(session.startedAt)
        : toIso(session.updatedAt),
      updatedAt: toIso(session.updatedAt),
    };
  }

  private findRoundByNumber(
    session: GameSession,
    roundNumber: number,
  ): RoundInternal | null {
    if (session.currentRound?.roundNumber === roundNumber) {
      return session.currentRound;
    }
    return (
      session.completedRounds.find(
        (round) => round.roundNumber === roundNumber,
      ) ?? null
    );
  }

  private clearTimer(session: GameSession) {
    if (session.timer) {
      clearTimeout(session.timer);
      session.timer = null;
    }
  }
}
