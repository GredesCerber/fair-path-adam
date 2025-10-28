import { randomUUID } from 'crypto';
import { RoundEngine } from '@fairpath/game-engine';
import type {
  AdvanceRoundPhaseCommand,
  AnswerSubmittedPayload,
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
import { BOT_USER_ID, generateBotAnswer, generateBotVoteComment, pickBotVoteValue } from './botService';

type RoundSession = {
  engine: RoundEngine;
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

type GetRoomByIdFn = (roomId: string) => Promise<SharedRoom | null>;

let loadRoomById: GetRoomByIdFn | null = null;

export type AdvanceRoundPhaseResult = {
  phase: RoundPhaseChangedPayload;
  state: RoundState;
  votes?: VotesUpdatedPayload | null;
  summary?: RoundSummary | null;
  results?: RoundResultsPayload | null;
};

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
    triggerBotAutomation(roomId);
    return existing.engine.getState();
  }

  const room = await resolveRoom(roomId);

  const participants = room.players
    .filter((player) => player.status === 'ACTIVE')
    .map((player, index) => ({
      playerId: player.id,
      displayName: player.displayName,
      avatarUrl: undefined,
      isHost: Boolean(player.isHost),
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
  const session: RoundSession = {
    engine,
    bot: {
      enabled: Boolean(room.config?.botEnabled),
      playerId: botPlayer?.id ?? null
    }
  };
  sessions.set(roomId, session);
  triggerBotAutomation(roomId);
  return session.engine.getState();
}

export function getRoundState(roomId: string): RoundState | null {
  const session = sessions.get(roomId);
  return session ? session.engine.getState() : null;
}

export function submitAnswer(roomId: string, command: SubmitAnswerCommand): AnswerSubmittedPayload {
  const engine = getEngineOrThrow(roomId);
  ensureRound(command.roundId, engine.getState());
  const payload = engine.submitAnswer(command);
  triggerBotAutomation(roomId);
  return payload;
}

export function submitVote(roomId: string, command: SubmitVoteCommand): VotesUpdatedPayload {
  const engine = getEngineOrThrow(roomId);
  ensureRound(command.roundId, engine.getState());
  validateVoteValue(command.value);
  const payload = engine.submitVote({ ...command, weight: command.weight ?? 1 });
  triggerBotAutomation(roomId);
  return payload;
}

export function advanceRoundPhase(roomId: string, command: AdvanceRoundPhaseCommand): AdvanceRoundPhaseResult {
  const engine = getEngineOrThrow(roomId);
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

  return {
    phase,
    state: updatedState,
    votes,
    summary,
    results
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

function triggerBotAutomation(roomId: string): void {
  const session = sessions.get(roomId);
  if (!session || !session.bot?.enabled || !session.bot.playerId) {
    return;
  }

  try {
    autoSubmitBotAnswer(session);
    autoSubmitBotVote(session);
  } catch (error) {
    if (process.env.NODE_ENV !== 'production') {
      console.error(`[roundSessionService] bot automation failed for room ${roomId}`, error);
    }
  }
}

function autoSubmitBotAnswer(session: RoundSession): void {
  const bot = session.bot;
  if (!bot?.enabled || !bot.playerId) {
    return;
  }

  const state = session.engine.getState();
  if (state.phase !== 'COLLECTING') {
    return;
  }

  const alreadyAnswered = state.answers.some((answer) => answer.authorId === bot.playerId);
  if (alreadyAnswered) {
    return;
  }

  const text = generateBotAnswer(state);

  try {
    session.engine.submitAnswer({
      roomId: state.roomId,
      roundId: state.roundId,
      playerId: bot.playerId,
      text,
      attachments: []
    });
  } catch (error) {
    if (process.env.NODE_ENV !== 'production') {
      console.error('[roundSessionService] bot failed to submit answer', error);
    }
  }
}

function autoSubmitBotVote(session: RoundSession): void {
  const bot = session.bot;
  if (!bot?.enabled || !bot.playerId) {
    return;
  }

  const state = session.engine.getState();
  if (state.phase !== 'VOTING') {
    return;
  }

  const hasVote = state.votes.some((vote) => vote.voterId === bot.playerId);
  if (hasVote) {
    return;
  }

  const candidate = state.answers.find((answer) => answer.authorId !== bot.playerId);
  if (!candidate) {
    return;
  }

  const value = pickBotVoteValue(candidate.authorId, bot.playerId);
  const comment = generateBotVoteComment(value, state.scenario);

  try {
    session.engine.submitVote({
      roomId: state.roomId,
      roundId: state.roundId,
      playerId: bot.playerId,
      answerId: candidate.id,
      value,
      comment: comment ?? undefined,
      weight: 1
    });
  } catch (error) {
    if (process.env.NODE_ENV !== 'production') {
      console.error('[roundSessionService] bot failed to submit vote', error);
    }
  }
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

function resolveRoundSettings(room: SharedRoom, participants: number): {
  durations: { collectSec: number; showcaseSec: number; voteSec: number };
  allowSelfVote: boolean;
  allowComments: boolean;
  revealAuthorsOnShowcase: boolean;
  scoring: {
    minimumVotesToScore: number;
    allowNegativeScores: boolean;
    voteWeights: { approve: number; neutral: number; reject: number };
    virtueWeights: VirtueWeights;
  };
} {
  const config = room.config ?? {};
  const collectSec = config.turnTimerSec ?? 120;
  const voteSec = config.voteTimerSec ?? 60;
  const showcaseSec = Math.max(15, Math.round(voteSec / 2));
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
      voteSec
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
