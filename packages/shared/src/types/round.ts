import type { VirtueCategory, VirtueWeights } from './entities';

export type RoundVoteAllocations = Partial<Record<keyof VirtueWeights, number>>;

export type RoundAppealStatus = 'PENDING' | 'RESOLVED' | 'REJECTED';
export type RoundAppealStage = 'PENDING' | 'DISCUSSION' | 'VOTING' | 'RESOLVED';
export type RoundAppealTone = 'calm' | 'diplomatic' | 'firm';
export type RoundAppealVoteChoice = 'INCREASE' | 'KEEP' | 'DECREASE';

export interface RoundAppealDiscussionMessage {
  id: string;
  authorId: string;
  authorDisplayName?: string | null;
  message: string;
  createdAt: string;
}

export interface RoundAppealVote {
  voterId: string;
  choice: RoundAppealVoteChoice;
  submittedAt: string;
}

export interface RoundAppealRevision {
  id: string;
  text: string;
  submittedAt: string;
}

export interface RoundAppeal {
  id: string;
  roundId: string;
  answerId: string;
  ratingId?: string;
  playerId: string;
  tone: RoundAppealTone;
  reason?: string | null;
  stage: RoundAppealStage;
  status: RoundAppealStatus;
  submittedAt: string;
  submittedScore?: number | null;
  baseScore?: number | null;
  proposedScore?: number | null;
  resolvedAt?: string | null;
  resolutionNotes?: string | null;
  resolvedScore?: number | null;
  resolvedBy?: string | null;
  resolvedByDisplayName?: string | null;
  discussionEndsAt?: string | null;
  votingEndsAt?: string | null;
  discussion: RoundAppealDiscussionMessage[];
  votes: RoundAppealVote[];
  voteSummary?: Record<RoundAppealVoteChoice, number>;
  revision?: RoundAppealRevision | null;
  finalHonesty?: number | null;
  finalJustice?: number | null;
  finalResponsibility?: number | null;
  queuePosition?: number | null;
}

export interface RoundAppealRequestPayload {
  roomId: string;
  roundId: string;
  answerId: string;
  ratingId?: string;
  playerId: string;
  tone: RoundAppealTone;
  reason?: string | null;
}

export interface RoundAppealCommentCommand {
  roomId: string;
  roundId: string;
  appealId: string;
  authorId: string;
  message: string;
}

export interface RoundAppealVoteCommand {
  roomId: string;
  roundId: string;
  appealId: string;
  voterId: string;
  choice: RoundAppealVoteChoice;
}

export interface RoundAppealAdvanceCommand {
  roomId: string;
  roundId: string;
  appealId: string;
  actorId: string;
  targetStage: Exclude<RoundAppealStage, 'RESOLVED' | 'PENDING'>;
  deadlineSeconds?: number;
}

export interface RoundAppealResolvePayload {
  roomId: string;
  roundId: string;
  appealId: string;
  playerId: string;
  status: Exclude<RoundAppealStatus, 'PENDING'>;
  finalHonesty?: number;
  finalJustice?: number;
  finalResponsibility?: number;
  finalScore?: number | null;
  notes?: string | null;
}

export interface RoundAppealDiscussionPayload {
  roomId: string;
  roundId: string;
  appealId: string;
  message: RoundAppealDiscussionMessage;
}

export interface RoundAppealVotePayload {
  roomId: string;
  roundId: string;
  appealId: string;
  vote: RoundAppealVote;
  summary: Record<RoundAppealVoteChoice, number>;
}

export interface RoundAppealStageChangedPayload {
  roomId: string;
  roundId: string;
  appealId: string;
  stage: RoundAppealStage;
  discussionEndsAt?: string | null;
  votingEndsAt?: string | null;
}

export interface RoundAppealSubmittedPayload {
  roomId: string;
  roundId: string;
  appeal: RoundAppeal;
}

export interface RoundAppealUpdatedPayload {
  roomId: string;
  roundId: string;
  appeal: RoundAppeal;
}

export interface RoundAssignmentDetails {
  cardId: string;
  title: string;
  prompt: string;
  category: VirtueCategory;
  difficulty: 'EASY' | 'MEDIUM' | 'HARD';
  locale: string;
  targetPlayerId: string;
  guidance?: string | null;
  followUpQuestions?: string[];
  payload?: Record<string, unknown> | null;
  impact: VirtueWeights;
  maxScore: number;
}

// Maps each player to their personal card and voting target for the round.
export type RoundAssignmentsMap = Record<string, RoundAssignmentDetails>;

export interface RoundMetadata {
  assignments?: RoundAssignmentsMap;
  assignmentsIssuedAt?: string;
  [key: string]: unknown;
}

export interface RoundAssignmentsPayload {
  roomId: string;
  roundId: string;
  phaseVersion: number;
  assignments: RoundAssignmentsMap;
  issuedAt: string;
}

export type RoundPhase =
  | 'SETUP'
  | 'PROMPT'
  | 'COLLECTING'
  | 'REVIEW'
  | 'SCORING'
  | 'COMPLETE';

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
  reviewSec: number;
  breakSec: number;
}

export interface RoundSettings {
  durations: RoundDurationSettings;
  allowSelfVote: boolean;
  allowComments: boolean;
  revealAuthorsOnReview: boolean;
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
  autoGenerated?: boolean;
}

export interface RoundVote {
  id: string;
  voterId: string;
  answerId: string;
  value: RoundVoteValue;
  weight: number;
  allocations?: RoundVoteAllocations | null;
  comment?: string | null;
  createdAt: string;
  updatedAt: string;
  autoGenerated?: boolean;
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
  | 'moderation_action'
  | 'appeal_submitted'
  | 'appeal_resolved'
  | 'appeal_commented'
  | 'appeal_voted'
  | 'appeal_stage_changed';

export interface RoundTimelineEvent<TPayload = Record<string, unknown>> {
  id: string;
  type: RoundTimelineEventType;
  at: string;
  actorId?: string;
  payload: TPayload;
}

export interface RoundTimerSnapshot {
  version: number;
  collect?: TimerWindow;
  review?: TimerWindow;
  break?: TimerWindow;
}

export interface TimerWindow {
  startedAt: string;
  endsAt: string;
  pausedAt?: string | null;
  remainingMs?: number;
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
  phaseVersion: number;
  settings: RoundSettings;
  answers: RoundAnswer[];
  votes: RoundVote[];
  timeline: RoundTimelineEvent[];
  timers: RoundTimerSnapshot;
  appeals: RoundAppeal[];
  summary?: RoundSummary;
  createdAt: string;
  updatedAt: string;
  metadata?: RoundMetadata;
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
  metadata?: RoundMetadata;
  appeals?: RoundAppeal[];
}

export interface SubmitAnswerCommand {
  roomId: string;
  roundId: string;
  playerId: string;
  text: string;
  attachments?: string[];
  revision?: number;
}

export interface SubmitVoteCommand {
  roomId: string;
  roundId: string;
  playerId: string;
  answerId: string;
  value: RoundVoteValue;
  comment?: string | null;
  weight?: number;
  allocations?: RoundVoteAllocations | null;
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
  phaseVersion: number;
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

export type RoundAutomationEvent =
  | { type: 'round:answer-submitted'; payload: AnswerSubmittedPayload }
  | { type: 'round:votes-updated'; payload: VotesUpdatedPayload };

export interface RoundAutomationSnapshot {
  botAnswer?: AnswerSubmittedPayload;
  botVote?: VotesUpdatedPayload;
  events?: RoundAutomationEvent[];
}
