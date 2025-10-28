export type AgeCategory = 'CHILD' | 'TEEN' | 'YOUNG_ADULT' | 'ADULT' | 'SENIOR';

export type VirtueCategory = 'HONESTY' | 'FAIRNESS' | 'RESPONSIBILITY';

export type RoomStatus = 'LOBBY' | 'IN_GAME' | 'PAUSED' | 'FINISHED' | 'ARCHIVED';

export type RoomPhase =
  | 'LOBBY'
  | 'MATCHMAKING'
  | 'PROMPT'
  | 'RESPONSE_REVIEW'
  | 'SCORING'
  | 'ADVANCE'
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

export interface Card {
  id: string;
  title: string;
  body: string;
  pluginKey?: string;
  choices: Choice[];
  tags: string[];
  locale: string;
}

export type PlayerStatus = 'ACTIVE' | 'DISCONNECTED' | 'LEFT';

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
  isHost: boolean;
  isReady?: boolean;
  socketId?: string;
  joinedAt?: string;
  lastActiveAt?: string | null;
}

export interface RoomConfig {
  minPlayers: number;
  maxPlayers: number;
  roundLimit: number;
  turnTimerSec: number;
  voteTimerSec: number;
  readyTimerSec: number;
  privacy: RoomPrivacy;
  allowSpectators: boolean;
  cardPackIds: string[];
  virtueWeights: VirtueWeights;
  modifiers: RoomModifier[];
  autoAdvance: boolean;
  botEnabled: boolean;
}

export interface Room {
  id: string;
  code: string;
  name: string;
  hostId?: string | null;
  host?: { id: string; displayName: string } | null;
  status: RoomStatus;
  phase?: RoomPhase;
  createdAt: string;
  updatedAt: string;
  currentRound?: number;
  roundLimit?: number;
  currentPlayerId?: string | null;
  maxPlayers?: number | null;
  minPlayers?: number | null;
  isPrivate?: boolean;
  allowSpectators?: boolean;
  autoAdvance?: boolean;
  config?: Partial<RoomConfig>;
  players: PlayerState[];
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
