import { randomUUID } from 'crypto';
import { RoundEngine } from '@fairpath/game-engine';
import type {
  AdvanceRoundPhaseCommand,
  AnswerSubmittedPayload,
  RoundAutomationEvent,
  RoundAutomationSnapshot,
  Room as SharedRoom,
  RoundNextHostPayload,
  RoundPhaseChangedPayload,
  RoundResultsPayload,
  RoundScenario,
  RoundState,
  RoundSummary,
  RoundVoteValue,
  SubmitAnswerCommand,
  SubmitVoteCommand,
  VirtueCategory,
  VirtueWeights,
  VotesUpdatedPayload
} from '@fairpath/shared';
import { listCards } from './cardService';
import {
  BOT_USER_ID,
  generateBotAnswer,
  generateBotVoteComment,
  generateBotVoteWeight,
  pickBotVoteValue
} from './botService';
import { roomManager } from './roomManager';

type RoundTimerKey = 'collect' | 'showcase' | 'vote' | 'break';

type RoundSession = {
  engine: RoundEngine;
  automationQueue: RoundAutomationSnapshot[];
  autoAdvance: boolean;
  bot?: {
    enabled: boolean;
    playerId: string | null;
  };
};

type RoundCard = {
  id: string;
  title: string;
  body: string;
  locale: string;
  category: string;
  difficulty?: number | null;
  payload?: Record<string, unknown> | null;
};

const sessions = new Map<string, RoundSession>();

type AutoTransitionPlan = {
  timerId: RoundTimerKey;
  targetPhase: RoundState['phase'];
  reason: string;
};

const AUTO_TRANSITIONS: Partial<Record<RoundState['phase'], AutoTransitionPlan>> = {
  COLLECTING: { timerId: 'collect', targetPhase: 'SHOWCASE', reason: 'auto_collect_timeout' },
  SHOWCASE: { timerId: 'showcase', targetPhase: 'VOTING', reason: 'auto_showcase_timeout' },
  VOTING: { timerId: 'vote', targetPhase: 'SCORING', reason: 'auto_vote_timeout' }
};

const ROUND_TIMER_KEYS: RoundTimerKey[] = ['collect', 'showcase', 'vote', 'break'];
const STALE_PHASE_GRACE_MS = 1000;

type RoundPhaseAdvanceListener = (
  roomId: string,
  result: AdvanceRoundPhaseResult,
  reason: string | null
) => Promise<void> | void;

let phaseAdvanceListener: RoundPhaseAdvanceListener | null = null;

export function registerRoundPhaseAdvanceListener(listener: RoundPhaseAdvanceListener | null) {
  phaseAdvanceListener = listener;
}

type GetRoomByIdFn = (roomId: string) => Promise<SharedRoom | null>;

let loadRoomById: GetRoomByIdFn | null = null;

export type AnswerSubmissionResult = {
  submission: AnswerSubmittedPayload;
  automation: RoundAutomationSnapshot[];
};

export type VoteSubmissionResult = {
  update: VotesUpdatedPayload;
  automation: RoundAutomationSnapshot[];
};

export type AdvanceRoundPhaseResult = {
  phase: RoundPhaseChangedPayload;
  state: RoundState;
  votes?: VotesUpdatedPayload | null;
  summary?: RoundSummary | null;
  results?: RoundResultsPayload | null;
  automation: RoundAutomationSnapshot[];
};

export function updateRoundSessionAutoAdvance(roomId: string, autoAdvance: boolean): void {
  const session = sessions.get(roomId);
  if (!session) {
    return;
  }
  session.autoAdvance = autoAdvance;
}

function schedulePhaseTimer(roomId: string, session: RoundSession): void {
  const state = session.engine.getState();
  const plan = AUTO_TRANSITIONS[state.phase];

  for (const key of ROUND_TIMER_KEYS) {
    if (!plan || key !== plan.timerId) {
      roomManager.clearTimer(roomId, key);
    }
  }

  if (!plan) {
    return;
  }

  if (!state.phaseEndsAt) {
    roomManager.clearTimer(roomId, plan.timerId);
    return;
  }

  const deadline = Date.parse(state.phaseEndsAt);
  if (Number.isNaN(deadline)) {
    roomManager.clearTimer(roomId, plan.timerId);
    return;
  }

  const delay = Math.max(0, deadline - Date.now());
  const expectedRoundId = state.roundId;
  const expectedPhase = state.phase;

  roomManager.scheduleTimer(roomId, plan.timerId, delay, () => {
    void handlePhaseTimerExpired(roomId, expectedRoundId, expectedPhase, session, plan);
  });
}

function maybeAutoAdvanceExpiredPhase(roomId: string, session: RoundSession): void {
  if (!session.autoAdvance) {
    return;
  }

  const state = session.engine.getState();
  const plan = AUTO_TRANSITIONS[state.phase];
  if (!plan || !state.phaseEndsAt) {
    return;
  }

  const deadline = Date.parse(state.phaseEndsAt);
  if (Number.isNaN(deadline)) {
    return;
  }

  if (deadline + STALE_PHASE_GRACE_MS > Date.now()) {
    return;
  }

  void handlePhaseTimerExpired(roomId, state.roundId, state.phase, session, plan);
}

async function handlePhaseTimerExpired(
  roomId: string,
  expectedRoundId: string,
  expectedPhase: RoundState['phase'],
  session: RoundSession,
  plan: AutoTransitionPlan
) {
  const current = session.engine.getState();
  if (current.roundId !== expectedRoundId || current.phase !== expectedPhase) {
    schedulePhaseTimer(roomId, session);
    return;
  }

  if (!session.autoAdvance) {
    return;
  }

  const command: AdvanceRoundPhaseCommand = {
    roomId,
    roundId: current.roundId,
    targetPhase: plan.targetPhase,
    reason: plan.reason
  };

  try {
    const result = advanceRoundPhase(roomId, command);
    if (phaseAdvanceListener) {
      await phaseAdvanceListener(roomId, result, command.reason ?? null);
    }
  } catch (error) {
    if (process.env.NODE_ENV !== 'production') {
      console.error(
        `[roundSessionService] failed to auto advance room ${roomId} from phase ${expectedPhase}`,
        error
      );
    }
  }
}

async function resolveRoom(roomId: string): Promise<SharedRoom> {
  if (!loadRoomById) {
    const roomModule = await import('./roomService');
    loadRoomById = roomModule.getRoomById as GetRoomByIdFn;
  }

  const room = await loadRoomById(roomId);
  if (!room) {
    throw Object.assign(new Error('room_not_found'), { statusCode: 404, code: 'room_not_found' });
  }

  return room;
}

export async function ensureRoundSession(roomId: string): Promise<RoundState> {
  const existing = sessions.get(roomId);
  if (existing) {
    schedulePhaseTimer(roomId, existing);
    maybeAutoAdvanceExpiredPhase(roomId, existing);
    triggerBotAutomation(roomId);
    drainAutomationQueue(roomId);
    return existing.engine.getState();
  }

  const room = await resolveRoom(roomId);

  const participants = room.players
    .filter((player) => player.status === 'ACTIVE')
    .map((player, index) => ({
      playerId: player.id,
      displayName: player.displayName,
      avatarUrl: undefined,
      isHost: player.role === 'HOST',
      order: player.position ?? index
    }))
    .sort((a, b) => a.order - b.order);

  if (participants.length === 0) {
    throw Object.assign(new Error('no_active_players'), { statusCode: 409, code: 'no_active_players' });
  }

  const scenario = await resolveScenario(participants.length);
  const roundNumber = room.currentRound ?? 1;
  const activeParticipantId = room.currentPlayerId ?? participants[0].playerId;
  const settings = resolveRoundSettings(room, participants.length);

  const engine = new RoundEngine({
    roundId: randomUUID(),
    roomId: room.id,
    roundNumber,
    hostId: room.hostId ?? participants[0].playerId,
    activePlayerId: activeParticipantId,
    scenario,
    participants,
    settings,
    startedAt: room.updatedAt
  });

  const state = engine.startCollecting(settings.durations.collectSec);
  const botPlayer = room.players.find((player) => player.userId === BOT_USER_ID && player.status === 'ACTIVE');
  const autoAdvance = room.config?.autoAdvance !== false;
  const session: RoundSession = {
    engine,
    automationQueue: [],
    autoAdvance,
    bot: {
      enabled: Boolean(room.config?.botEnabled),
      playerId: botPlayer?.id ?? null
    }
  };
  sessions.set(roomId, session);
  schedulePhaseTimer(roomId, session);
  maybeAutoAdvanceExpiredPhase(roomId, session);
  triggerBotAutomation(roomId);
  drainAutomationQueue(roomId);
  return session.engine.getState();
}

export function getRoundState(roomId: string): RoundState | null {
  const session = sessions.get(roomId);
  if (!session) {
    return null;
  }
  maybeAutoAdvanceExpiredPhase(roomId, session);
  return session.engine.getState();
}

export function submitAnswer(roomId: string, command: SubmitAnswerCommand): AnswerSubmissionResult {
  const engine = getEngineOrThrow(roomId);
  ensureRound(command.roundId, engine.getState());
  const submission = engine.submitAnswer(command);
  triggerBotAutomation(roomId);
  const session = sessions.get(roomId);
  if (session) {
    maybeAutoAdvanceExpiredPhase(roomId, session);
  }
  const automation = drainAutomationQueue(roomId);
  return { submission, automation };
}

export function submitVote(roomId: string, command: SubmitVoteCommand): VoteSubmissionResult {
  const engine = getEngineOrThrow(roomId);
  ensureRound(command.roundId, engine.getState());
  validateVoteValue(command.value);
  const update = engine.submitVote({ ...command, weight: command.weight ?? 1 });
  triggerBotAutomation(roomId);
  const session = sessions.get(roomId);
  if (session) {
    maybeAutoAdvanceExpiredPhase(roomId, session);
  }
  const automation = drainAutomationQueue(roomId);
  return { update, automation };
}

export function advanceRoundPhase(roomId: string, command: AdvanceRoundPhaseCommand): AdvanceRoundPhaseResult {
  const engine = getEngineOrThrow(roomId);
  const session = sessions.get(roomId);
  ensureRound(command.roundId, engine.getState());
  const state = engine.advancePhase(command);

  let votes: VotesUpdatedPayload | null = null;
  let summary: RoundSummary | null = null;
  let results: RoundResultsPayload | null = null;

  if (state.phase === 'SCORING') {
    votes = engine.getVotesSnapshot();
  }

  if (state.phase === 'COMPLETE') {
    votes = engine.getVotesSnapshot();
    summary = state.summary ?? null;
    results = engine.getResultsSnapshot();
  }

  const phase = toPhasePayload(state, command.reason ?? null);

  triggerBotAutomation(roomId);
  const updatedState = sessions.get(roomId)?.engine.getState() ?? state;
  const automation = drainAutomationQueue(roomId);

  if (session) {
    schedulePhaseTimer(roomId, session);
  }

  return {
    phase,
    state: updatedState,
    votes,
    summary,
    results,
    automation
  };
}

export function finalizeRound(roomId: string) {
  const engine = getEngineOrThrow(roomId);
  const summary = engine.finalizeRound();
  const snapshot = engine.getResultsSnapshot();
  return {
    state: engine.getState(),
    summary,
    results: snapshot
  };
}

export function getRoundResults(roomId: string): RoundResultsPayload | null {
  const engine = getEngineOrThrow(roomId);
  return engine.getResultsSnapshot();
}

export function getPendingAutomation(roomId: string): RoundAutomationSnapshot[] {
  const session = sessions.get(roomId);
  if (!session || session.automationQueue.length === 0) {
    return [];
  }
  return [...session.automationQueue];
}

function drainAutomationQueue(roomId: string): RoundAutomationSnapshot[] {
  const session = sessions.get(roomId);
  if (!session || session.automationQueue.length === 0) {
    return [];
  }
  const snapshots = [...session.automationQueue];
  session.automationQueue.length = 0;
  return snapshots;
}

function triggerBotAutomation(roomId: string): RoundAutomationSnapshot | null {
  const session = sessions.get(roomId);
  if (!session || !session.bot?.enabled || !session.bot.playerId) {
    return null;
  }

  const partial: RoundAutomationSnapshot = {};

  try {
    const botAnswer = autoSubmitBotAnswer(session);
    if (botAnswer) {
      partial.botAnswer = botAnswer;
    }

    const botVote = autoSubmitBotVote(session);
    if (botVote) {
      partial.botVote = botVote;
    }
  } catch (error) {
    if (process.env.NODE_ENV !== 'production') {
      console.error(`[roundSessionService] bot automation failed for room ${roomId}`, error);
    }
  }

  if (partial.botAnswer || partial.botVote) {
    const snapshot = enrichAutomationSnapshot(partial);
    session.automationQueue.push(snapshot);
    return snapshot;
  }

  return null;
}

function enrichAutomationSnapshot(snapshot: RoundAutomationSnapshot): RoundAutomationSnapshot {
  const events = buildAutomationEvents(snapshot);
  if (events.length === 0) {
    return { ...snapshot };
  }
  return { ...snapshot, events };
}

function buildAutomationEvents(snapshot: RoundAutomationSnapshot): RoundAutomationEvent[] {
  const events: RoundAutomationEvent[] = [];
  if (snapshot.botAnswer) {
    events.push({ type: 'round:answer-submitted', payload: snapshot.botAnswer });
  }
  if (snapshot.botVote) {
    events.push({ type: 'round:votes-updated', payload: snapshot.botVote });
  }
  return events;
}

function autoSubmitBotAnswer(session: RoundSession): AnswerSubmittedPayload | null {
  const bot = session.bot;
  if (!bot?.enabled || !bot.playerId) {
    return null;
  }

  const state = session.engine.getState();
  if (state.phase !== 'COLLECTING') {
    return null;
  }

  const alreadyAnswered = state.answers.some((answer) => answer.authorId === bot.playerId);
  if (alreadyAnswered) {
    return null;
  }

  const text = generateBotAnswer(state);

  try {
    const result = session.engine.submitAnswer({
      roomId: state.roomId,
      roundId: state.roundId,
      playerId: bot.playerId,
      text,
      attachments: []
    });
    return {
      ...result,
      answer: {
        ...result.answer,
        autoGenerated: true
      }
    };
  } catch (error) {
    if (process.env.NODE_ENV !== 'production') {
      console.error('[roundSessionService] bot failed to submit answer', error);
    }
  }

  return null;
}

function autoSubmitBotVote(session: RoundSession): VotesUpdatedPayload | null {
  const bot = session.bot;
  if (!bot?.enabled || !bot.playerId) {
    return null;
  }

  const state = session.engine.getState();
  if (state.phase !== 'VOTING') {
    return null;
  }

  const hasVote = state.votes.some((vote) => vote.voterId === bot.playerId);
  if (hasVote) {
    return null;
  }

  const candidate = state.answers.find((answer) => answer.authorId !== bot.playerId);
  if (!candidate) {
    return null;
  }

  const value = pickBotVoteValue(candidate.authorId, bot.playerId);
  const comment = generateBotVoteComment(value, state.scenario);
  const weight = generateBotVoteWeight();

  try {
    const result = session.engine.submitVote({
      roomId: state.roomId,
      roundId: state.roundId,
      playerId: bot.playerId,
      answerId: candidate.id,
      value,
      comment: comment ?? undefined,
      weight
    });
    const votes = result.votes.map((vote) =>
      vote.voterId === bot.playerId ? { ...vote, autoGenerated: true } : vote
    );
    return { ...result, votes };
  } catch (error) {
    if (process.env.NODE_ENV !== 'production') {
      console.error('[roundSessionService] bot failed to submit vote', error);
    }
  }

  return null;
}

export function disposeRoundSession(roomId: string): void {
  sessions.delete(roomId);
}

export function resolveNextHost(state: RoundState): RoundNextHostPayload {
  const participants = [...state.participants].sort((a, b) => a.order - b.order);
  if (participants.length === 0) {
    throw new Error('No participants available to resolve next host');
  }

  const currentIndex = participants.findIndex((participant) => participant.playerId === state.hostId);
  const nextIndex = currentIndex >= 0 ? (currentIndex + 1) % participants.length : 0;
  const nextHost = participants[nextIndex];

  return {
    roomId: state.roomId,
    roundId: state.roundId,
    nextHostId: nextHost.playerId,
    nextRoundNumber: state.roundNumber + 1
  };
}

function getEngineOrThrow(roomId: string): RoundEngine {
  const session = sessions.get(roomId);
  if (!session) {
    throw Object.assign(new Error('round_not_started'), { statusCode: 409, code: 'round_not_started' });
  }
  return session.engine;
}

function ensureRound(roundId: string, state: RoundState): void {
  if (state.roundId !== roundId) {
    throw Object.assign(new Error('round_mismatch'), { statusCode: 409, code: 'round_mismatch' });
  }
}

async function resolveScenario(participants: number): Promise<RoundScenario> {
  const cards = await listCards();
  if (!cards.length) {
    throw Object.assign(new Error('no_cards_available'), { statusCode: 500, code: 'no_cards_available' });
  }

  const randomIndex = Math.floor(Math.random() * cards.length);
  const card = cards[randomIndex] as unknown as RoundCard;
  const category = normalizeCategory(card.category);

  return {
    id: randomUUID(),
    cardId: card.id,
    title: card.title,
    prompt: card.body,
    category,
    difficulty: mapDifficulty(card.difficulty),
    locale: card.locale,
    metadata: {
      participants,
      ...(card.payload ?? {})
    }
  };
}

function resolveRoundSettings(room: SharedRoom, participants: number): RoundState['settings'] {
  const config = room.config ?? ({} as Partial<SharedRoom['config']>);
  const collectSec = config.collectTimerSec ?? (config as Partial<{ turnTimerSec: number }>).turnTimerSec ?? 120;
  const voteSec = config.voteTimerSec ?? 60;
  const showcaseSec = config.showcaseTimerSec ?? Math.max(15, Math.round(voteSec / 2));
  const breakSec = config.breakTimerSec ?? Math.max(30, Math.round(collectSec / 2));
  const minVotes = Math.max(1, Math.min(participants - 1, Math.ceil(participants / 2)));
  const virtueWeights: VirtueWeights = {
    honesty: config.virtueWeights?.honesty ?? 1,
    fairness: config.virtueWeights?.fairness ?? 1,
    responsibility: config.virtueWeights?.responsibility ?? 1
  };

  return {
    durations: {
      collectSec,
      showcaseSec,
      voteSec,
      breakSec
    },
    allowSelfVote: !(config.modifiers ?? []).includes('no_self_vote'),
    allowComments: true,
    revealAuthorsOnShowcase: false,
    scoring: {
      minimumVotesToScore: minVotes,
      allowNegativeScores: false,
      voteWeights: {
        approve: 1,
        neutral: 0,
        reject: -1
      },
      virtueWeights
    }
  };
}

function toPhasePayload(state: RoundState, reason: string | null): RoundPhaseChangedPayload {
  return {
    roomId: state.roomId,
    roundId: state.roundId,
    phase: state.phase,
    phaseStartedAt: state.phaseStartedAt,
    phaseEndsAt: state.phaseEndsAt ?? null,
    phaseVersion: state.phaseVersion,
    reason
  };
}

function normalizeCategory(category: string): VirtueCategory {
  switch ((category ?? '').toUpperCase()) {
    case 'HONESTY':
      return 'HONESTY';
    case 'FAIRNESS':
      return 'FAIRNESS';
    case 'RESPONSIBILITY':
    default:
      return 'RESPONSIBILITY';
  }
}

function mapDifficulty(value?: number | null): 'EASY' | 'MEDIUM' | 'HARD' {
  if (!value || value <= 1) {
    return 'EASY';
  }
  if (value <= 2) {
    return 'MEDIUM';
  }
  return 'HARD';
}

function validateVoteValue(value: RoundVoteValue): void {
  if (value !== 'APPROVE' && value !== 'NEUTRAL' && value !== 'REJECT') {
    throw Object.assign(new Error('invalid_vote_value'), { statusCode: 400, code: 'invalid_vote_value' });
  }
}
