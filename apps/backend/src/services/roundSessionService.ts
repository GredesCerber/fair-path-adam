import { randomUUID } from 'crypto';
import { RoundEngine } from '@fairpath/game-engine';
import type {
  AdvanceRoundPhaseCommand,
  AnswerSubmittedPayload,
  RoundAppeal,
  RoundAppealRequestPayload,
  RoundAppealResolvePayload,
  RoundAppealCommentCommand,
  RoundAppealVoteCommand,
  RoundAppealAdvanceCommand,
  RoundAppealSubmittedPayload,
  RoundAppealUpdatedPayload,
  RoundAppealDiscussionPayload,
  RoundAppealVotePayload,
  RoundAppealStageChangedPayload,
  RoundAnswer,
  RoundAssignmentDetails,
  RoundAssignmentsMap,
  RoundAssignmentsPayload,
  RoundAutomationEvent,
  RoundAutomationSnapshot,
  Room as SharedRoom,
  RoundMetadata,
  RoundNextHostPayload,
  RoundPhaseChangedPayload,
  RoundParticipant,
  RoundResultsPayload,
  RoundScenario,
  RoundState,
  RoundSummary,
  RoundVoteValue,
  SubmitAnswerCommand,
  SubmitVoteCommand,
  VirtueCategory,
  VirtueWeights,
  VotesUpdatedPayload,
} from '@fairpath/shared';
import { listCards } from './cardService';
import {
  BOT_USER_ID,
  generateBotAnswer,
  generateBotVoteComment,
  generateBotVoteWeight,
  pickBotVoteValue,
} from './botService';
import { roomManager } from './roomManager';

type RoundTimerKey = 'collect' | 'review' | 'break';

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
  impactHonesty?: number | null;
  impactFairness?: number | null;
  impactResponsibility?: number | null;
  payload?: Record<string, unknown> | null;
};

const sessions = new Map<string, RoundSession>();

function mapRoomParticipants(room: SharedRoom): RoundParticipant[] {
  return room.players
    .filter((player) => player.status === 'ACTIVE')
    .map((player, index) => ({
      playerId: player.id,
      displayName: player.displayName,
      avatarUrl: player.avatarUrl ?? null,
      isHost: player.role === 'HOST' || Boolean(player.isHost),
      order: typeof player.position === 'number' ? player.position : index,
    }))
    .sort((a, b) => a.order - b.order);
}

type AutoTransitionPlan = {
  timerId: RoundTimerKey;
  targetPhase: RoundState['phase'];
  reason: string;
};

const AUTO_TRANSITIONS: Partial<
  Record<RoundState['phase'], AutoTransitionPlan>
> = {
  COLLECTING: {
    timerId: 'collect',
    targetPhase: 'REVIEW',
    reason: 'auto_collect_timeout',
  },
  REVIEW: {
    timerId: 'review',
    targetPhase: 'SCORING',
    reason: 'auto_review_timeout',
  },
};

const ROUND_TIMER_KEYS: RoundTimerKey[] = ['collect', 'review', 'break'];
const STALE_PHASE_GRACE_MS = 1000;

type RoundPhaseAdvanceListener = (
  roomId: string,
  result: AdvanceRoundPhaseResult,
  reason: string | null,
) => Promise<void> | void;

let phaseAdvanceListener: RoundPhaseAdvanceListener | null = null;

export function registerRoundPhaseAdvanceListener(
  listener: RoundPhaseAdvanceListener | null,
) {
  phaseAdvanceListener = listener;
}

type GetRoomByIdFn = (roomId: string) => Promise<SharedRoom | null>;

let loadRoomById: GetRoomByIdFn | null = null;

type PrepareRoomForNextRoundFn = (
  roomId: string,
  input: {
    nextRoundNumber: number;
    nextPlayerId: string | null;
    reason?: string | null;
  },
) => Promise<SharedRoom | null>;

let prepareRoomForNextRoundFn: PrepareRoomForNextRoundFn | null = null;

export type AnswerSubmissionResult = {
  submission: AnswerSubmittedPayload;
  automation: RoundAutomationSnapshot[];
};

export type VoteSubmissionResult = {
  update: VotesUpdatedPayload;
  automation: RoundAutomationSnapshot[];
};

export type AppealSubmissionResult = {
  submission: RoundAppealSubmittedPayload;
  automation: RoundAutomationSnapshot[];
};

export type AppealResolutionResult = {
  update: RoundAppealUpdatedPayload;
  automation: RoundAutomationSnapshot[];
};

export type AppealCommentResult = {
  payload: RoundAppealDiscussionPayload;
  automation: RoundAutomationSnapshot[];
};

export type AppealVoteResult = {
  payload: RoundAppealVotePayload;
  automation: RoundAutomationSnapshot[];
};

export type AppealStageAdvanceResult = {
  payload: RoundAppealStageChangedPayload;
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

export function updateRoundSessionAutoAdvance(
  roomId: string,
  autoAdvance: boolean,
): void {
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
    void handlePhaseTimerExpired(
      roomId,
      expectedRoundId,
      expectedPhase,
      session,
      plan,
    );
  });
}

function maybeAutoAdvanceExpiredPhase(
  roomId: string,
  session: RoundSession,
): void {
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

  void handlePhaseTimerExpired(
    roomId,
    state.roundId,
    state.phase,
    session,
    plan,
  );
}

async function handlePhaseTimerExpired(
  roomId: string,
  expectedRoundId: string,
  expectedPhase: RoundState['phase'],
  session: RoundSession,
  plan: AutoTransitionPlan,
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
    reason: plan.reason,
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
        error,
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
    throw Object.assign(new Error('room_not_found'), {
      statusCode: 404,
      code: 'room_not_found',
    });
  }

  return room;
}

async function prepareRoomMetadataForNextRound(
  roomId: string,
  input: {
    nextRoundNumber: number;
    nextPlayerId: string | null;
    reason?: string | null;
  },
): Promise<SharedRoom | null> {
  if (!prepareRoomForNextRoundFn) {
    const roomModule = await import('./roomService');
    prepareRoomForNextRoundFn =
      roomModule.prepareRoomForNextRound as PrepareRoomForNextRoundFn;
  }

  return prepareRoomForNextRoundFn(roomId, input);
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

  const participants = mapRoomParticipants(room);

  if (participants.length === 0) {
    throw Object.assign(new Error('no_active_players'), {
      statusCode: 409,
      code: 'no_active_players',
    });
  }

  const roomLocale = room.config?.locale ?? 'ru';
  const { scenario, metadata } = await resolveRoundBlueprint(
    participants,
    roomLocale,
  );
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
    startedAt: room.updatedAt,
    metadata,
  });

  const state = engine.startCollecting(settings.durations.collectSec);
  const botPlayer = room.players.find(
    (player) => player.userId === BOT_USER_ID && player.status === 'ACTIVE',
  );
  const autoAdvance = room.config?.autoAdvance !== false;
  const session: RoundSession = {
    engine,
    automationQueue: [],
    autoAdvance,
    bot: {
      enabled: Boolean(room.config?.botEnabled),
      playerId: botPlayer?.id ?? null,
    },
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

export function submitAnswer(
  roomId: string,
  command: SubmitAnswerCommand,
): AnswerSubmissionResult {
  const engine = getEngineOrThrow(roomId);
  ensureRound(command.roundId, engine.getState());
  const submission = engine.submitAnswer(command);
  triggerBotAutomation(roomId);
  const session = sessions.get(roomId);
  if (session) {
    schedulePhaseTimer(roomId, session);
    maybeAutoAdvanceExpiredPhase(roomId, session);
  }
  const automation = drainAutomationQueue(roomId);
  return { submission, automation };
}

export function submitVote(
  roomId: string,
  command: SubmitVoteCommand,
): VoteSubmissionResult {
  const engine = getEngineOrThrow(roomId);
  const state = engine.getState();
  ensureRound(command.roundId, state);
  validateVoteValue(command.value);

  const assignments = state.metadata?.assignments ?? null;
  const assignment = assignments ? assignments[command.playerId] : undefined;
  const usesAllocations = command.allocations != null;
  if (assignment && command.value !== 'NEUTRAL' && !usesAllocations) {
    const requestedWeight =
      typeof command.weight === 'number'
        ? Math.max(0, Math.floor(Math.abs(command.weight)))
        : 1;
    if (requestedWeight > assignment.maxScore) {
      throw Object.assign(new Error('vote_weight_exceeds_assignment'), {
        statusCode: 403,
        code: 'vote_weight_exceeds_assignment',
      });
    }
  }

  const normalizedWeight = usesAllocations
    ? command.weight
    : typeof command.weight === 'number'
      ? Math.max(0, Math.floor(command.weight))
      : command.value === 'NEUTRAL'
        ? 0
        : 1;
  const update = engine.submitVote({
    ...command,
    weight: normalizedWeight ?? undefined,
  });
  triggerBotAutomation(roomId);
  const session = sessions.get(roomId);
  if (session) {
    schedulePhaseTimer(roomId, session);
    maybeAutoAdvanceExpiredPhase(roomId, session);
  }
  const automation = drainAutomationQueue(roomId);
  return { update, automation };
}

export function submitAppeal(
  roomId: string,
  command: RoundAppealRequestPayload,
): AppealSubmissionResult {
  const engine = getEngineOrThrow(roomId);
  const state = engine.getState();
  ensureRound(command.roundId, state);

  const appeal: RoundAppeal = engine.submitAppeal(command);
  triggerBotAutomation(roomId);
  const session = sessions.get(roomId);
  if (session) {
    schedulePhaseTimer(roomId, session);
    maybeAutoAdvanceExpiredPhase(roomId, session);
  }
  const automation = drainAutomationQueue(roomId);
  const nextState = engine.getState();
  const submission: RoundAppealSubmittedPayload = {
    roomId,
    roundId: nextState.roundId,
    appeal,
  };
  return { submission, automation };
}

export function resolveAppeal(
  roomId: string,
  command: RoundAppealResolvePayload,
): AppealResolutionResult {
  const engine = getEngineOrThrow(roomId);
  const state = engine.getState();
  ensureRound(command.roundId, state);

  const appeal: RoundAppeal = engine.resolveAppeal(command);
  triggerBotAutomation(roomId);
  const session = sessions.get(roomId);
  if (session) {
    schedulePhaseTimer(roomId, session);
    maybeAutoAdvanceExpiredPhase(roomId, session);
  }
  const automation = drainAutomationQueue(roomId);
  const nextState = engine.getState();
  const update: RoundAppealUpdatedPayload = {
    roomId,
    roundId: nextState.roundId,
    appeal,
  };
  return { update, automation };
}

export function addAppealComment(
  roomId: string,
  command: RoundAppealCommentCommand,
): AppealCommentResult {
  const engine = getEngineOrThrow(roomId);
  const state = engine.getState();
  ensureRound(command.roundId, state);

  const appeal = engine.addAppealComment(command);
  triggerBotAutomation(roomId);
  const session = sessions.get(roomId);
  if (session) {
    schedulePhaseTimer(roomId, session);
    maybeAutoAdvanceExpiredPhase(roomId, session);
  }
  const automation = drainAutomationQueue(roomId);
  const nextState = engine.getState();
  
  const message = appeal.discussion[appeal.discussion.length - 1];
  const payload: RoundAppealDiscussionPayload = {
    roomId,
    roundId: nextState.roundId,
    appealId: appeal.id,
    message,
  };
  return { payload, automation };
}

export function addAppealVote(
  roomId: string,
  command: RoundAppealVoteCommand,
): AppealVoteResult {
  const engine = getEngineOrThrow(roomId);
  const state = engine.getState();
  ensureRound(command.roundId, state);

  const appeal = engine.addAppealVote(command);
  triggerBotAutomation(roomId);
  const session = sessions.get(roomId);
  if (session) {
    schedulePhaseTimer(roomId, session);
    maybeAutoAdvanceExpiredPhase(roomId, session);
  }
  const automation = drainAutomationQueue(roomId);
  const nextState = engine.getState();
  
  const vote = appeal.votes.find((v) => v.voterId === command.voterId);
  if (!vote) {
    throw new Error('Vote not found after submission');
  }
  
  const payload: RoundAppealVotePayload = {
    roomId,
    roundId: nextState.roundId,
    appealId: appeal.id,
    vote,
    summary: appeal.voteSummary ?? { INCREASE: 0, KEEP: 0, DECREASE: 0 },
  };
  return { payload, automation };
}

export function advanceAppealStage(
  roomId: string,
  command: RoundAppealAdvanceCommand,
): AppealStageAdvanceResult {
  const engine = getEngineOrThrow(roomId);
  const state = engine.getState();
  ensureRound(command.roundId, state);

  const appeal = engine.advanceAppealStage(command);
  triggerBotAutomation(roomId);
  const session = sessions.get(roomId);
  if (session) {
    schedulePhaseTimer(roomId, session);
    maybeAutoAdvanceExpiredPhase(roomId, session);
  }
  const automation = drainAutomationQueue(roomId);
  const nextState = engine.getState();
  
  const payload: RoundAppealStageChangedPayload = {
    roomId,
    roundId: nextState.roundId,
    appealId: appeal.id,
    stage: appeal.stage,
    discussionEndsAt: appeal.discussionEndsAt ?? null,
    votingEndsAt: appeal.votingEndsAt ?? null,
  };
  return { payload, automation };
}

export function advanceRoundPhase(
  roomId: string,
  command: AdvanceRoundPhaseCommand,
): AdvanceRoundPhaseResult {
  const engine = getEngineOrThrow(roomId);
  const session = sessions.get(roomId);
  ensureRound(command.roundId, engine.getState());
  let state = engine.advancePhase(command);

  let votes: VotesUpdatedPayload | null = null;
  let summary: RoundSummary | null = null;
  let results: RoundResultsPayload | null = null;

  if (state.phase === 'SCORING') {
    summary = engine.finalizeRound();
    state = engine.getState();
  }

  if (state.phase === 'COMPLETE') {
    votes = engine.getVotesSnapshot();
    summary = summary ?? state.summary ?? null;
    results = engine.getResultsSnapshot();
  }

  const phase = toPhasePayload(state, command.reason ?? null);

  triggerBotAutomation(roomId);
  const updatedState = sessions.get(roomId)?.engine.getState() ?? state;
  const automation = drainAutomationQueue(roomId);

  if (session) {
    schedulePhaseTimer(roomId, session);
  }

  if (updatedState.phase === 'COMPLETE') {
    void scheduleNextRound(roomId, updatedState);
  }

  return {
    phase,
    state: updatedState,
    votes,
    summary,
    results,
    automation,
  };
}

export function finalizeRound(roomId: string) {
  const engine = getEngineOrThrow(roomId);
  const summary = engine.finalizeRound();
  const snapshot = engine.getResultsSnapshot();
  return {
    state: engine.getState(),
    summary,
    results: snapshot,
  };
}

export function getRoundResults(roomId: string): RoundResultsPayload | null {
  const engine = getEngineOrThrow(roomId);
  return engine.getResultsSnapshot();
}

export function getPendingAutomation(
  roomId: string,
): RoundAutomationSnapshot[] {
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
      console.error(
        `[roundSessionService] bot automation failed for room ${roomId}`,
        error,
      );
    }
  }

  if (partial.botAnswer || partial.botVote) {
    const snapshot = enrichAutomationSnapshot(partial);
    session.automationQueue.push(snapshot);
    return snapshot;
  }

  return null;
}

function enrichAutomationSnapshot(
  snapshot: RoundAutomationSnapshot,
): RoundAutomationSnapshot {
  const events = buildAutomationEvents(snapshot);
  if (events.length === 0) {
    return { ...snapshot };
  }
  return { ...snapshot, events };
}

function buildAutomationEvents(
  snapshot: RoundAutomationSnapshot,
): RoundAutomationEvent[] {
  const events: RoundAutomationEvent[] = [];
  if (snapshot.botAnswer) {
    events.push({
      type: 'round:answer-submitted',
      payload: snapshot.botAnswer,
    });
  }
  if (snapshot.botVote) {
    events.push({ type: 'round:votes-updated', payload: snapshot.botVote });
  }
  return events;
}

function autoSubmitBotAnswer(
  session: RoundSession,
): AnswerSubmittedPayload | null {
  const bot = session.bot;
  if (!bot?.enabled || !bot.playerId) {
    return null;
  }

  const state = session.engine.getState();
  if (state.phase !== 'COLLECTING') {
    return null;
  }

  const alreadyAnswered = state.answers.some(
    (answer) => answer.authorId === bot.playerId,
  );
  if (alreadyAnswered) {
    return null;
  }

  const text = generateBotAnswer(state, bot.playerId);

  try {
    const result = session.engine.submitAnswer({
      roomId: state.roomId,
      roundId: state.roundId,
      playerId: bot.playerId,
      text,
      attachments: [],
    });
    return {
      ...result,
      answer: {
        ...result.answer,
        autoGenerated: true,
      },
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
  if (state.phase !== 'REVIEW') {
    return null;
  }

  const hasVote = state.votes.some((vote) => vote.voterId === bot.playerId);
  if (hasVote) {
    return null;
  }

  const assignments = getAssignmentsFromState(state);
  let candidate: RoundAnswer | undefined;

  if (assignments && assignments[bot.playerId]) {
    const targetId = assignments[bot.playerId].targetPlayerId;
    candidate = state.answers.find(
      (answer: RoundAnswer) => answer.authorId === targetId,
    );
  }

  if (!candidate) {
    candidate = state.answers.find(
      (answer: RoundAnswer) => answer.authorId !== bot.playerId,
    );
  }

  if (!candidate) {
    return null;
  }

  const value = pickBotVoteValue(candidate.authorId, bot.playerId);
  const comment = generateBotVoteComment(value, state.scenario);

  const assignmentDetails = assignments?.[bot.playerId] ?? null;
  const scoring = state.settings?.scoring;
  const fallbackApproveWeight = scoring?.voteWeights?.approve ?? 1;
  const baseMaxScore = assignmentDetails?.maxScore ?? fallbackApproveWeight;
  const maxAllowedWeight = Math.max(1, Math.round(baseMaxScore));
  const rawWeight = generateBotVoteWeight();
  const normalizedWeight = Math.max(1, Math.round(rawWeight));
  const weight =
    value === 'NEUTRAL' ? 0 : Math.min(maxAllowedWeight, normalizedWeight);

  try {
    const result = session.engine.submitVote({
      roomId: state.roomId,
      roundId: state.roundId,
      playerId: bot.playerId,
      answerId: candidate.id,
      value,
      comment: comment ?? undefined,
      weight,
    });
    const votes = result.votes.map((vote) =>
      vote.voterId === bot.playerId ? { ...vote, autoGenerated: true } : vote,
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
  const participants = [...state.participants].sort(
    (a, b) => a.order - b.order,
  );
  if (participants.length === 0) {
    throw new Error('No participants available to resolve next host');
  }

  const currentIndex = participants.findIndex(
    (participant) => participant.playerId === state.hostId,
  );
  const nextIndex =
    currentIndex >= 0 ? (currentIndex + 1) % participants.length : 0;
  const nextHost = participants[nextIndex];

  return {
    roomId: state.roomId,
    roundId: state.roundId,
    nextHostId: nextHost.playerId,
    nextRoundNumber: state.roundNumber + 1,
  };
}

async function scheduleNextRound(
  roomId: string,
  completedState: RoundState,
): Promise<void> {
  const session = sessions.get(roomId);
  if (!session || !session.autoAdvance) {
    return;
  }

  try {
    const room = await resolveRoom(roomId);
    const currentRoundNumber = Math.max(
      room.currentRound ?? 0,
      completedState.roundNumber,
    );
    const roundLimit =
      room.roundLimit ?? room.config?.roundLimit ?? currentRoundNumber;
    if (currentRoundNumber >= roundLimit) {
      return;
    }

    const nextRoundNumber = currentRoundNumber + 1;
    const reason = 'auto_next_round';

    const triggerNextRound = async () => {
      const result = await startNextRound(
        roomId,
        completedState,
        nextRoundNumber,
        reason,
      );
      if (result && phaseAdvanceListener) {
        await phaseAdvanceListener(roomId, result, reason);
      }
    };

    const breakSeconds = completedState.settings?.durations?.breakSec ?? 0;

    if (breakSeconds > 0) {
      roomManager.scheduleTimer(roomId, 'break', breakSeconds * 1000, () => {
        const latest = sessions.get(roomId)?.engine.getState();
        if (
          !latest ||
          latest.roundId !== completedState.roundId ||
          latest.phase !== 'COMPLETE'
        ) {
          return;
        }
        void triggerNextRound();
      });
    } else {
      await triggerNextRound();
    }
  } catch (error) {
    if (process.env.NODE_ENV !== 'production') {
      console.error(
        '[roundSessionService] failed to schedule next round',
        error,
      );
    }
  }
}

async function startNextRound(
  roomId: string,
  previousState: RoundState,
  nextRoundNumber: number,
  reason: string,
): Promise<AdvanceRoundPhaseResult | null> {
  const session = sessions.get(roomId);
  if (!session) {
    return null;
  }

  try {
    const nextHost = resolveNextHost(previousState);
    const preparedRoom = await prepareRoomMetadataForNextRound(roomId, {
      nextRoundNumber,
      nextPlayerId: nextHost.nextHostId ?? null,
      reason,
    });

    if (!preparedRoom) {
      return null;
    }

    const participants = mapRoomParticipants(preparedRoom);
    if (participants.length === 0) {
      return null;
    }

    const activePlayerId = participants.some(
      (participant) => participant.playerId === nextHost.nextHostId,
    )
      ? nextHost.nextHostId
      : participants[0].playerId;

    const hostId = participants.some(
      (participant) => participant.playerId === nextHost.nextHostId,
    )
      ? nextHost.nextHostId
      : (preparedRoom.hostId ?? participants[0].playerId);

    const roomLocale = preparedRoom.config?.locale ?? 'ru';
    const { scenario, metadata } = await resolveRoundBlueprint(
      participants,
      roomLocale,
    );
    const settings = resolveRoundSettings(preparedRoom, participants.length);

    const engine = new RoundEngine({
      roundId: randomUUID(),
      roomId,
      roundNumber: nextRoundNumber,
      hostId,
      activePlayerId,
      scenario,
      participants,
      settings,
      startedAt: new Date().toISOString(),
      metadata,
    });

    session.engine = engine;
    session.automationQueue = [];
    session.autoAdvance = preparedRoom.config.autoAdvance !== false;
    const botPlayer = preparedRoom.players.find(
      (player) => player.userId === BOT_USER_ID && player.status === 'ACTIVE',
    );
    session.bot = {
      enabled: Boolean(preparedRoom.config.botEnabled),
      playerId: botPlayer?.id ?? null,
    };

    const state = engine.startCollecting(settings.durations.collectSec);

    schedulePhaseTimer(roomId, session);
    maybeAutoAdvanceExpiredPhase(roomId, session);
    triggerBotAutomation(roomId);
    const automation = drainAutomationQueue(roomId);

    const phase: RoundPhaseChangedPayload = {
      roomId,
      roundId: state.roundId,
      phase: state.phase,
      phaseStartedAt: state.phaseStartedAt,
      phaseEndsAt: state.phaseEndsAt ?? null,
      reason,
      phaseVersion: state.phaseVersion,
    };

    return {
      phase,
      state,
      votes: null,
      summary: null,
      results: null,
      automation,
    };
  } catch (error) {
    if (process.env.NODE_ENV !== 'production') {
      console.error('[roundSessionService] failed to start next round', error);
    }
    return null;
  }
}

function getEngineOrThrow(roomId: string): RoundEngine {
  const session = sessions.get(roomId);
  if (!session) {
    throw Object.assign(new Error('round_not_started'), {
      statusCode: 409,
      code: 'round_not_started',
    });
  }
  return session.engine;
}

function ensureRound(roundId: string, state: RoundState): void {
  if (state.roundId !== roundId) {
    throw Object.assign(new Error('round_mismatch'), {
      statusCode: 409,
      code: 'round_mismatch',
    });
  }
}

function getAssignmentsFromState(
  state: RoundState,
): RoundAssignmentsMap | null {
  return state.metadata?.assignments ?? null;
}

export function getRoundAssignmentsPayload(
  roomId: string,
): RoundAssignmentsPayload | null {
  const session = sessions.get(roomId);
  if (!session) {
    return null;
  }
  return buildAssignmentsPayloadFromState(session.engine.getState());
}

export function buildAssignmentsPayloadFromState(
  state: RoundState,
): RoundAssignmentsPayload | null {
  const assignments = getAssignmentsFromState(state);
  if (!assignments || Object.keys(assignments).length === 0) {
    return null;
  }

  const issuedAt =
    typeof state.metadata?.assignmentsIssuedAt === 'string'
      ? state.metadata?.assignmentsIssuedAt
      : state.updatedAt;

  return {
    roomId: state.roomId,
    roundId: state.roundId,
    phaseVersion: state.phaseVersion,
    assignments,
    issuedAt,
  };
}

async function resolveRoundBlueprint(
  participants: RoundParticipant[],
  locale?: string,
): Promise<{ scenario: RoundScenario; metadata: RoundMetadata }> {
  const preferredLocale = locale ?? 'ru'; // Default to 'ru' if not specified
  const cards = await listCards();
  if (!cards.length) {
    throw Object.assign(new Error('no_cards_available'), {
      statusCode: 500,
      code: 'no_cards_available',
    });
  }

  // Transform cards with translations to flat structure with selected locale
  const cardsWithLocale = cards
    .map((card) => {
      // Find translation for preferred locale, fallback to first available
      const translation =
        card.translations?.find((t) => t.locale === preferredLocale) ??
        card.translations?.[0];

      if (!translation) {
        return null; // Skip cards without translations
      }

      const roundCard: RoundCard = {
        id: card.id,
        title: translation.title,
        body: translation.body,
        locale: translation.locale,
        category: card.category,
        difficulty: card.difficulty ?? 1,
        impactHonesty: card.impactHonesty ?? 0,
        impactFairness: card.impactFairness ?? 0,
        impactResponsibility: card.impactResponsibility ?? 0,
        payload: card.payload ?? {},
      };
      return roundCard;
    })
    .filter((card): card is RoundCard => card !== null);

  if (cardsWithLocale.length === 0) {
    throw Object.assign(new Error('no_cards_with_translations'), {
      statusCode: 500,
      code: 'no_cards_with_translations',
    });
  }

  const assignments = buildRoundAssignments(participants, cardsWithLocale);
  const firstParticipant = participants[0];
  const firstAssignment = assignments[firstParticipant.playerId];
  const issuedAt = new Date().toISOString();

  const scenario: RoundScenario = {
    id: randomUUID(),
    cardId: firstAssignment.cardId,
    title: firstAssignment.title,
    prompt: firstAssignment.prompt,
    category: firstAssignment.category,
    difficulty: firstAssignment.difficulty,
    locale: firstAssignment.locale,
    metadata: {
      assignmentsIssuedAt: issuedAt,
      assignmentPreviewPlayerId: firstParticipant.playerId,
    },
  };

  const metadata: RoundMetadata = {
    assignments,
    assignmentsIssuedAt: issuedAt,
  };

  return { scenario, metadata };
}

function buildRoundAssignments(
  participants: RoundParticipant[],
  cards: RoundCard[],
): RoundAssignmentsMap {
  const ordered = [...participants].sort((a, b) => a.order - b.order);
  if (ordered.length === 0) {
    return {};
  }

  let cardPool = shuffleArray(cards);
  if (cardPool.length >= ordered.length) {
    cardPool = cardPool.slice(0, ordered.length);
  } else {
    while (cardPool.length < ordered.length) {
      cardPool = cardPool.concat(shuffleArray(cards));
    }
    cardPool = cardPool.slice(0, ordered.length);
  }

  const targetMap = buildTargetAssignmentMap(
    ordered.map((participant) => participant.playerId),
  );

  const assignments: RoundAssignmentsMap = {};

  ordered.forEach((participant, index) => {
    const card = cardPool[index];
    const payload = (card.payload ?? {}) as Record<string, unknown>;
    const guidance =
      typeof payload.guidance === 'string' ? payload.guidance : null;
    const followUp = Array.isArray(payload.followUpQuestions)
      ? (payload.followUpQuestions as unknown[]).map((item) => String(item))
      : undefined;
    const assignmentPayload = Object.keys(payload).length > 0 ? payload : null;
    const impact = extractCardImpact(card);
    const maxScore = calculateMaxScore(impact);

    const details: RoundAssignmentDetails = {
      cardId: card.id,
      title: card.title,
      prompt: card.body,
      category: normalizeCategory(card.category),
      difficulty: mapDifficulty(card.difficulty),
      locale: card.locale,
      targetPlayerId: targetMap[participant.playerId] ?? participant.playerId,
      guidance,
      followUpQuestions: followUp,
      payload: assignmentPayload,
      impact,
      maxScore,
    };

    assignments[participant.playerId] = details;
  });

  return assignments;
}

function buildTargetAssignmentMap(playerIds: string[]): Record<string, string> {
  if (playerIds.length === 0) {
    return {};
  }

  if (playerIds.length === 1) {
    return { [playerIds[0]]: playerIds[0] };
  }

  const shuffled = shuffleArray(playerIds);

  for (let index = 0; index < shuffled.length; index += 1) {
    if (shuffled[index] === playerIds[index]) {
      const swapIndex = (index + 1) % shuffled.length;
      const temp = shuffled[index];
      shuffled[index] = shuffled[swapIndex];
      shuffled[swapIndex] = temp;
    }
  }

  const mapping: Record<string, string> = {};
  for (let index = 0; index < playerIds.length; index += 1) {
    if (shuffled[index] === playerIds[index]) {
      const swapIndex = (index + 1) % shuffled.length;
      const temp = shuffled[index];
      shuffled[index] = shuffled[swapIndex];
      shuffled[swapIndex] = temp;
    }
    mapping[playerIds[index]] = shuffled[index];
  }

  return mapping;
}

function shuffleArray<T>(input: T[]): T[] {
  const array = [...input];
  for (let i = array.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }
  return array;
}

function resolveRoundSettings(
  room: SharedRoom,
  participants: number,
): RoundState['settings'] {
  const config = room.config ?? ({} as Partial<SharedRoom['config']>);
  const collectSec =
    config.collectTimerSec ??
    (config as Partial<{ turnTimerSec: number }>).turnTimerSec ??
    120;
  const reviewSec =
    config.reviewTimerSec ?? Math.max(60, Math.round(collectSec * 0.75));
  const breakSec =
    config.breakTimerSec ?? Math.max(30, Math.round(collectSec / 2));
  const minVotes = Math.max(
    1,
    Math.min(participants - 1, Math.ceil(participants / 2)),
  );
  const virtueWeights: VirtueWeights = {
    honesty: config.virtueWeights?.honesty ?? 1,
    fairness: config.virtueWeights?.fairness ?? 1,
    responsibility: config.virtueWeights?.responsibility ?? 1,
  };

  return {
    durations: {
      collectSec,
      reviewSec,
      breakSec,
    },
    allowSelfVote: !(config.modifiers ?? []).includes('no_self_vote'),
    allowComments: true,
    revealAuthorsOnReview: false,
    scoring: {
      minimumVotesToScore: minVotes,
      allowNegativeScores: false,
      voteWeights: {
        approve: 1,
        neutral: 0,
        reject: -1,
      },
      virtueWeights,
    },
  };
}

function toPhasePayload(
  state: RoundState,
  reason: string | null,
): RoundPhaseChangedPayload {
  return {
    roomId: state.roomId,
    roundId: state.roundId,
    phase: state.phase,
    phaseStartedAt: state.phaseStartedAt,
    phaseEndsAt: state.phaseEndsAt ?? null,
    phaseVersion: state.phaseVersion,
    reason,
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

function extractCardImpact(card: RoundCard): VirtueWeights {
  return {
    honesty: normalizeImpactValue(card.impactHonesty),
    fairness: normalizeImpactValue(card.impactFairness),
    responsibility: normalizeImpactValue(card.impactResponsibility),
  };
}

function normalizeImpactValue(value?: number | null): number {
  if (typeof value !== 'number' || Number.isNaN(value)) {
    return 0;
  }
  return Math.max(0, Math.round(value));
}

function calculateMaxScore(impact: VirtueWeights): number {
  const total = impact.honesty + impact.fairness + impact.responsibility;
  return total > 0 ? total : 1;
}

function validateVoteValue(value: RoundVoteValue): void {
  if (value !== 'APPROVE' && value !== 'NEUTRAL' && value !== 'REJECT') {
    throw Object.assign(new Error('invalid_vote_value'), {
      statusCode: 400,
      code: 'invalid_vote_value',
    });
  }
}
