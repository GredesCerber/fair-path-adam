import { EventEmitter } from 'events';
import type {
  GameConfig,
  GameFinalResultsEventPayload,
  GameFlowState,
  GameFlowStatePayload,
  GameRatingAppealPayload,
  GameRoundCollectingEventPayload,
  GameRoundLifecycleEventPayload,
  GameRoundResultsEventPayload,
  GameRoundSnapshot,
  GameRoundReviewEventPayload,
  GameStatsCommittedPayload,
  GameAppealStartCommand,
  GameAppealCommentCommand,
  GameAppealVoteCommand,
  GameAppealAdvanceCommand,
  GameAppealResolveCommand,
  GameAppealSessionPayload,
  GameAppealDiscussionEventPayload,
  GameAppealVoteEventPayload,
  GameAppealStageEventPayload,
  GameAppealResolvedEventPayload,
  PlayerState,
  Room,
} from '@fairpath/shared';
import { GameManager, type GameManagerEventMap } from '../server/gameLogic';
import { getRoomById } from './roomService';

type PresenceCheck = (roomId: string, userId: string) => boolean;

let isPresent: PresenceCheck = () => true;

/** Tells the game who is connected to a room right now. */
export function setPresenceCheck(check: PresenceCheck): void {
  isPresent = check;
}

const manager = new GameManager({
  isPresent: (roomId, userId) => isPresent(roomId, userId),
});

const eventBus = new EventEmitter<
  GameManagerEventMap & {
    'game:flowState': [GameFlowStatePayload];
  }
>();

type GameFlowEvents = GameManagerEventMap & {
  'game:flowState': [GameFlowStatePayload];
};

function emitFlowState(roomId: string) {
  const state = manager.getState(roomId);
  if (!state) {
    return;
  }
  eventBus.emit('game:flowState', { roomId, state });
}

manager.on('round:start', (payload) => {
  eventBus.emit('round:start', payload);
  emitFlowState(payload.roomId);
});

manager.on('round:collecting', (payload) => {
  eventBus.emit('round:collecting', payload);
  emitFlowState(payload.roomId);
});

manager.on('round:review', (payload) => {
  eventBus.emit('round:review', payload);
  emitFlowState(payload.roomId);
});

manager.on('round:results', (payload) => {
  eventBus.emit('round:results', payload);
  emitFlowState(payload.roomId);
});

manager.on('game:finalResults', (payload) => {
  eventBus.emit('game:finalResults', payload);
  emitFlowState(payload.roomId);
});

manager.on('game:statsCommitted', (payload) => {
  eventBus.emit('game:statsCommitted', payload);
  emitFlowState(payload.roomId);
});

export function onGameFlowEvent<K extends keyof GameFlowEvents>(
  event: K,
  listener: (...args: GameFlowEvents[K]) => void,
) {
  eventBus.on(event as any, listener as any);
}

export function offGameFlowEvent<K extends keyof GameFlowEvents>(
  event: K,
  listener: (...args: GameFlowEvents[K]) => void,
) {
  eventBus.off(event as any, listener as any);
}

function resolveConfig(room: Room, override?: Partial<GameConfig>): GameConfig {
  const roundLimit = override?.totalRounds ?? room.config?.roundLimit ?? 3;
  const answerDurationSec =
    override?.answerDurationSec ?? room.config?.turnTimerSec ?? 60;
  const reviewDurationSec =
    override?.reviewDurationSec ??
    room.config?.reviewTimerSec ??
    room.config?.voteTimerSec ??
    45;
  const locale =
    override?.locale ??
    room.config?.locale ??
    room.config?.cardPackIds?.[0] ??
    'ru';

  return {
    totalRounds: roundLimit,
    answerDurationSec,
    reviewDurationSec,
    locale,
  };
}

function toInitialState(
  room: Room,
  override?: Partial<GameConfig>,
): GameFlowState {
  const config = resolveConfig(room, override);
  const scoreboard = room.players.map((player) => ({
    playerId: player.id,
    displayName: player.displayName ?? player.nickname ?? 'Player',
    avatarUrl: player.avatarUrl ?? null,
    totalPoints: 0,
    honestyTotal: 0,
    justiceTotal: 0,
    responsibilityTotal: 0,
    rounds: [],
  }));

  return {
    roomId: room.id,
    hostId: room.hostId,
    phase: 'idle',
    config,
    currentRound: null,
    completedRounds: [],
    scoreboard,
    finalResults: null,
    statsCommittedAt: null,
    startedAt: room.updatedAt,
    updatedAt: room.updatedAt,
  };
}

function buildLifecyclePayload(
  roomId: string,
  round: GameRoundSnapshot,
): GameRoundLifecycleEventPayload {
  const state = manager.getState(roomId);
  const scoreboard = state?.scoreboard ?? [];
  return {
    roomId,
    round,
    scoreboard,
  };
}

function buildResultsPayload(
  roomId: string,
  round: GameRoundSnapshot,
): GameRoundResultsEventPayload {
  const state = manager.getState(roomId);
  const scoreboard = state?.scoreboard ?? [];
  const roundScoreboard = round.scores ?? [];
  return {
    roomId,
    round,
    scoreboard,
    roundScoreboard,
  };
}

export function getFlowPlayerId(
  roomId: string,
  userId: string,
): string | null {
  return manager.getPlayerId(roomId, userId);
}

export function getFlowState(roomId: string) {
  return manager.getState(roomId);
}

export async function startGameFlowRound(
  roomId: string,
  config?: Partial<GameConfig>,
): Promise<GameRoundLifecycleEventPayload> {
  const room = await getRoomOrThrow(roomId);
  await manager.startRound(room, resolveConfig(room, config));
  const round = manager.getState(roomId)?.currentRound;
  if (!round) {
    throw Object.assign(new Error('round_not_initialized'), {
      code: 'round_not_initialized',
    });
  }
  return buildLifecyclePayload(roomId, round);
}

export function endGameFlowRound(
  roomId: string,
): GameRoundLifecycleEventPayload | GameRoundResultsEventPayload {
  const round = manager.endRound(roomId);
  if (round.phase === 'review') {
    return buildLifecyclePayload(roomId, round);
  }
  return buildResultsPayload(roomId, round);
}

export async function nextGameFlowRound(
  roomId: string,
  config?: Partial<GameConfig>,
): Promise<GameRoundLifecycleEventPayload | null> {
  const room = await getRoomOrThrow(roomId);
  const nextRound = await manager.nextRound(room, resolveConfig(room, config));
  if (!nextRound) {
    return null;
  }
  return buildLifecyclePayload(roomId, nextRound);
}

export function submitGameFlowAnswer(
  roomId: string,
  playerId: string,
  text: string,
): GameRoundLifecycleEventPayload {
  const round = manager.submitAnswer(roomId, playerId, text);
  return buildLifecyclePayload(roomId, round);
}

export function submitGameFlowRating(payload: {
  roomId: string;
  reviewerId: string;
  answerId: string;
  honesty: number;
  justice: number;
  responsibility: number;
}): GameRoundLifecycleEventPayload | GameRoundResultsEventPayload {
  const round = manager.submitRating(payload.roomId, {
    reviewerId: payload.reviewerId,
    answerId: payload.answerId,
    honesty: payload.honesty,
    justice: payload.justice,
    responsibility: payload.responsibility,
  });

  if (round.phase === 'results' || round.phase === 'complete') {
    return buildResultsPayload(payload.roomId, round);
  }

  return buildLifecyclePayload(payload.roomId, round);
}

export function applyGameFlowAppeal(
  payload: GameRatingAppealPayload,
): GameRoundResultsEventPayload {
  const round = manager.applyAppeal(payload);
  return buildResultsPayload(payload.roomId, round);
}

export function syncAppealSession(
  payload: GameAppealSessionPayload,
): GameAppealSessionPayload {
  const updated = manager.setActiveAppeal(
    payload.roomId,
    payload.roundNumber,
    payload.appeal,
  );
  eventBus.emit('game:appeal-session', payload);
  if (updated) {
    emitFlowState(payload.roomId);
  }
  return payload;
}

export function syncAppealDiscussion(
  payload: GameAppealDiscussionEventPayload,
): GameAppealDiscussionEventPayload {
  const updated = manager.appendAppealDiscussion(
    payload.roomId,
    payload.roundNumber,
    payload.appealId,
    payload.message,
  );
  eventBus.emit('game:appeal-commented', payload);
  if (updated) {
    emitFlowState(payload.roomId);
  }
  return payload;
}

export function syncAppealVote(
  payload: GameAppealVoteEventPayload,
): GameAppealVoteEventPayload {
  const updated = manager.updateAppealVote(
    payload.roomId,
    payload.roundNumber,
    payload.appealId,
    payload.vote,
    payload.summary,
  );
  eventBus.emit('game:appeal-voted', payload);
  if (updated) {
    emitFlowState(payload.roomId);
  }
  return payload;
}

export function syncAppealStage(
  payload: GameAppealStageEventPayload,
): GameAppealStageEventPayload {
  const updated = manager.updateAppealStage(
    payload.roomId,
    payload.roundNumber,
    payload.appealId,
    payload.stage,
    payload.discussionEndsAt,
    payload.votingEndsAt,
  );
  eventBus.emit('game:appeal-stage', payload);
  if (updated) {
    emitFlowState(payload.roomId);
  }
  return payload;
}

export function syncAppealResolved(
  payload: GameAppealResolvedEventPayload,
): GameAppealResolvedEventPayload {
  const updated = manager.resolveAppeal(
    payload.roomId,
    payload.roundNumber,
    payload.appeal,
    payload.roundScoreboard,
  );
  eventBus.emit('game:appeal-resolved', payload);
  if (updated) {
    emitFlowState(payload.roomId);
  }
  return payload;
}

export function commitGameFlowFinalResults(
  roomId: string,
  save: (committedAt: string) => Promise<unknown>,
): Promise<GameStatsCommittedPayload> {
  return manager.commitFinalResults(roomId, save);
}

export async function syncGameFlowState(
  roomId: string,
): Promise<GameFlowStatePayload> {
  const existing = manager.getState(roomId);
  if (existing) {
    return { roomId, state: existing };
  }
  const room = await getRoomOrThrow(roomId);
  const initial = toInitialState(room);
  return { roomId, state: initial };
}

export function disposeGameFlow(roomId: string): void {
  manager.destroy(roomId);
}

async function getRoomOrThrow(roomId: string): Promise<Room> {
  const room = await getRoomById(roomId);
  if (!room) {
    throw Object.assign(new Error('room_not_found'), {
      statusCode: 404,
      code: 'room_not_found',
    });
  }
  return room;
}
