export type AgeCategory = 'CHILD' | 'TEEN' | 'YOUNG_ADULT' | 'ADULT' | 'SENIOR';

export type VirtueCategory = 'HONESTY' | 'FAIRNESS' | 'RESPONSIBILITY';

export type RoomStatus =
  | 'LOBBY'
  | 'IN_PROGRESS'
  | 'PAUSED'
  | 'FINISHED'
  | 'ARCHIVED';

export type RoomPhase =
  | 'LOBBY'
  | 'ROUND_SETUP'
  | 'ROUND_ACTIVE'
  | 'BREAK'
  | 'FINISHED';

export type RoomPrivacy = 'PUBLIC' | 'PRIVATE';

export type RoomModifier =
  | 'no_self_vote'
  | 'double_vote_host'
  | 'anonymous_votes'
  | 'auto_skip_afk'
  | (string & {});

export interface User {
  id: string;
  email: string;
  isAdmin: boolean;
  displayName: string;
  nickname?: string | null;
  avatarUrl?: string | null;
  bio?: string | null;
  ageCategory?: AgeCategory | null;
  level: number;
  experiencePoints: number;
  gamesPlayed: number;
  gamesWon: number;
  roundsPlayed: number;
  honestyPoints: number;
  fairnessPoints: number;
  responsibilityPoints: number;
  reputation: number;
  lastLoginAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface VirtueWeights {
  honesty: number;
  fairness: number;
  responsibility: number;
}

export interface ChoiceOutcome {
  honestyDelta: number;
  reputationDelta?: number;
  fairnessDelta?: number;
  responsibilityDelta?: number;
  description: string;
}

export interface Choice {
  id: string;
  label: string;
  explanation: string;
  outcome: ChoiceOutcome;
}

export type Locale = 'en' | 'ru' | 'kk';

export interface CardTranslation {
  id: string;
  cardId: string;
  locale: Locale;
  title: string;
  body: string;
  createdAt: string;
  updatedAt: string;
}

export interface Card {
  id: string;
  key: string;
  category: VirtueCategory;
  difficulty: number;
  pluginKey?: string | null;
  tags: string[];
  impactHonesty: number;
  impactFairness: number;
  impactResponsibility: number;
  imageUrl?: string | null;
  payload?: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
  translations?: CardTranslation[];
  choices?: Choice[];
}

export interface CardWithTranslation extends Omit<Card, 'translations'> {
  title: string;
  body: string;
  locale: Locale;
}

export type PlayerStatus = 'ACTIVE' | 'DISCONNECTED' | 'LEFT';

export type PlayerRole = 'HOST' | 'PLAYER' | 'SPECTATOR' | 'BOT';

export interface PlayerState {
  id: string;
  userId: string;
  displayName: string;
  nickname?: string | null;
  avatarUrl?: string | null;
  position: number;
  honestyPoints: number;
  fairnessPoints?: number;
  responsibilityPoints?: number;
  reputationPoints: number;
  status: PlayerStatus;
  role: PlayerRole;
  isReady?: boolean;
  isHost?: boolean;
  socketId?: string;
  joinedAt?: string;
  lastActiveAt?: string | null;
}

export interface RoomConfig {
  minPlayers: number;
  maxPlayers: number;
  roundLimit: number;
  collectTimerSec?: number;
  /** @deprecated Legacy timer replaced by reviewTimerSec */
  showcaseTimerSec?: number;
  /** @deprecated Legacy timer replaced by reviewTimerSec */
  voteTimerSec?: number;
  reviewTimerSec?: number;
  readyTimerSec?: number;
  gracePeriodSec?: number;
  breakTimerSec?: number;
  privacy: RoomPrivacy;
  allowSpectators: boolean;
  cardPackIds: string[];
  locale?: string;
  virtueWeights: VirtueWeights;
  modifiers: RoomModifier[];
  autoAdvance: boolean;
  botEnabled: boolean;
  /** @deprecated Use collectTimerSec */
  turnTimerSec?: number;
}

export interface Room {
  id: string;
  code: string;
  name: string;
  hostId: string;
  status: RoomStatus;
  phase: RoomPhase;
  createdAt: string;
  updatedAt: string;
  currentRound: number;
  roundLimit: number;
  currentPlayerId?: string | null;
  config: RoomConfig;
  players: PlayerState[];
  spectators: PlayerState[];
  readyCount: number;
  readyThreshold: number;
  isPrivate: boolean;
  allowSpectators: boolean;
  autoAdvance: boolean;
}

export interface Vote {
  id: string;
  voterId: string;
  choiceId: string;
  answerId?: string;
  value?: 'APPROVE' | 'REJECT';
  virtueCategory?: VirtueCategory;
  weight: number;
  comment?: string | null;
  createdAt: string;
}
