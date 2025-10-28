import type { VirtueCategory, VirtueWeights } from './entities';

export type RoundPhase = 'PREPARE' | 'COLLECTING' | 'SHOWCASE' | 'VOTING' | 'SCORING' | 'COMPLETE';

export interface RoundScenario {
  id: string;
  cardId: string;
  title: string;
  prompt: string;
  category: VirtueCategory;
  difficulty: 'EASY' | 'MEDIUM' | 'HARD';
  locale: string;
  metadata?: Record<string, unknown>;
}

export interface RoundParticipant {
  playerId: string;
  displayName: string;
  avatarUrl?: string | null;
  isHost: boolean;
  order: number;
}

export interface RoundVoteWeightConfig {
  approve: number;
  neutral: number;
  reject: number;
}

export interface RoundScoringSettings {
  minimumVotesToScore: number;
  allowNegativeScores: boolean;
  voteWeights: RoundVoteWeightConfig;
  virtueWeights: VirtueWeights;
}

export interface RoundDurationSettings {
  collectSec: number;
  showcaseSec: number;
  voteSec: number;
}

export interface RoundSettings {
  durations: RoundDurationSettings;
  allowSelfVote: boolean;
  allowComments: boolean;
  revealAuthorsOnShowcase: boolean;
  scoring: RoundScoringSettings;
}

export type RoundVoteValue = 'APPROVE' | 'NEUTRAL' | 'REJECT';

export interface RoundAnswer {
  id: string;
  authorId: string;
  text: string;
  createdAt: string;
  updatedAt: string;
  isAnonymous: boolean;
  attachments?: string[];
  revision?: number;
  revealedAt?: string | null;
}

export interface RoundVote {
  id: string;
  voterId: string;
  answerId: string;
  value: RoundVoteValue;
  weight: number;
  comment?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface RoundVoteBreakdown {
  approve: number;
  neutral: number;
  reject: number;
  totalWeight: number;
}

export interface AnswerScore {
  answerId: string;
  authorId: string;
  breakdown: RoundVoteBreakdown;
  totalScore: number;
}

export interface RoundScoreDelta {
  playerId: string;
  honesty: number;
  fairness: number;
  responsibility: number;
  total: number;
  reason?: string | null;
}

export interface RoundSummary {
  roundId: string;
  roundNumber: number;
  completedAt: string;
  answerScores: AnswerScore[];
  topAnswerId?: string | null;
  scores: RoundScoreDelta[];
  notes?: string | null;
}

export type RoundTimelineEventType =
  | 'phase_changed'
  | 'answer_submitted'
  | 'answer_updated'
  | 'answer_revealed'
  | 'vote_submitted'
  | 'vote_retracted'
  | 'phase_timeout'
  | 'round_completed'
  | 'moderation_action';

export interface RoundTimelineEvent<TPayload = Record<string, unknown>> {
  id: string;
  type: RoundTimelineEventType;
  at: string;
  actorId?: string;
  payload: TPayload;
}

export interface RoundTimerSnapshot {
  collectEndsAt?: string | null;
  showcaseEndsAt?: string | null;
  voteEndsAt?: string | null;
}

export interface RoundState {
  roundId: string;
  roomId: string;
  roundNumber: number;
  hostId: string;
  activePlayerId: string;
  scenario: RoundScenario;
  participants: RoundParticipant[];
  phase: RoundPhase;
  phaseStartedAt: string;
  phaseEndsAt?: string | null;
  settings: RoundSettings;
  answers: RoundAnswer[];
  votes: RoundVote[];
  timeline: RoundTimelineEvent[];
  timers: RoundTimerSnapshot;
  summary?: RoundSummary;
  createdAt: string;
  updatedAt: string;
  metadata?: Record<string, unknown>;
}

export interface RoundBootstrap {
  roundId: string;
  roomId: string;
  roundNumber: number;
  hostId: string;
  activePlayerId: string;
  scenario: RoundScenario;
  participants: RoundParticipant[];
  settings: RoundSettings;
  startedAt?: string;
}

export interface SubmitAnswerCommand {
  roomId: string;
  roundId: string;
  playerId: string;
  text: string;
  attachments?: string[];
}

export interface SubmitVoteCommand {
  roomId: string;
  roundId: string;
  playerId: string;
  answerId: string;
  value: RoundVoteValue;
  comment?: string | null;
  weight?: number;
}

export interface AdvanceRoundPhaseCommand {
  roomId: string;
  roundId: string;
  targetPhase: RoundPhase;
  reason?: string | null;
  force?: boolean;
}

export interface RoundSyncRequest {
  roomId: string;
  roundId: string;
}

export interface RoundPhaseTransition {
  from: RoundPhase | null;
  to: RoundPhase;
  reason?: string | null;
  scheduledAt: string;
  effectiveAt: string;
  expiresAt?: string | null;
}

export interface RoundPhaseChangedPayload {
  roomId: string;
  roundId: string;
  phase: RoundPhase;
  phaseStartedAt: string;
  phaseEndsAt?: string | null;
  reason?: string | null;
}

export interface AnswerSubmittedPayload {
  roomId: string;
  roundId: string;
  answer: RoundAnswer;
  totalAnswers: number;
}

export interface VotesUpdatedPayload {
  roomId: string;
  roundId: string;
  votes: RoundVote[];
  breakdown: Record<string, RoundVoteBreakdown>;
}

export interface RoundResultsPayload {
  roomId: string;
  roundId: string;
  summary: RoundSummary;
  answers: RoundAnswer[];
}

export interface RoundNextHostPayload {
  roomId: string;
  roundId: string;
  nextHostId: string;
  nextRoundNumber: number;
}
