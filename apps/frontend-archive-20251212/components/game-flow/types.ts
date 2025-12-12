import type {
  RoundAppealStatus,
  RoundAppealVoteChoice,
} from '@fairpath/shared';

export type ActionStatus = {
  isPending: boolean;
  error: string | null;
};

export type TranslateFn = (key: string, options?: Record<string, unknown>) => string;

export type SubmitRatingInput = {
  answerId: string;
  honesty: number;
  justice: number;
  responsibility: number;
};

export type AppealCommentInput = {
  appealId: string;
  roundNumber: number;
  message: string;
};

export type AppealVoteInput = {
  appealId: string;
  roundNumber: number;
  choice: RoundAppealVoteChoice;
};

export type AppealAdvanceInput = {
  appealId: string;
  roundNumber: number;
  targetStage: 'DISCUSSION' | 'VOTING';
  deadlineSeconds?: number;
};

export type AppealResolveInput = {
  appealId: string;
  roundNumber: number;
  status: Exclude<RoundAppealStatus, 'PENDING'>;
  finalHonesty?: number;
  finalJustice?: number;
  finalResponsibility?: number;
  finalScore?: number;
  notes?: string;
};

export type AppealVoteStatus = ActionStatus & {
  choice: RoundAppealVoteChoice | null;
};

export type ScoreboardLabels = {
  player: string;
  points: string;
  honesty: string;
  justice: string;
  responsibility: string;
};

export type TitleMap = Record<string, string>;

export type RoundScoreboardLabels = {
  player: string;
  card: string;
  honesty: string;
  justice: string;
  responsibility: string;
  points: string;
  appeal: string;
};
