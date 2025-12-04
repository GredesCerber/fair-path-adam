import type { GameState } from './game';
import type {
  PlayerState,
  Room,
  RoomConfig,
  RoomPhase,
  RoomStatus,
  VirtueCategory,
  Vote,
  PlayerRole,
  PlayerStatus,
} from './entities';
import type {
  SubmitAnswerCommand,
  SubmitVoteCommand,
  RoundPhase,
  RoundState,
  RoundAutomationSnapshot,
  RoundAssignmentsPayload,
} from './round';

export type RoomParticipantRole = 'PLAYER' | 'SPECTATOR';

export interface RoomListItem {
  id: string;
  code: string;
  name: string;
  status: RoomStatus;
  phase?: RoomPhase;
  playersCount: number;
  maxPlayers?: number | null;
  minPlayers?: number | null;
  isPrivate: boolean;
  hostId: string;
  hostDisplayName: string;
  readyCount: number;
  readyThreshold: number;
  isReadyToStart: boolean;
  updatedAt: string;
}

export type RoomConfigPatch = Partial<RoomConfig> & {
  password?: string | null;
  name?: string;
};

export interface CreateRoomCommand {
  name: string;
  config?: RoomConfigPatch;
}

export interface JoinRoomCommand {
  roomId?: string;
  code?: string;
  role?: RoomParticipantRole;
  password?: string | null;
  displayName?: string;
}

export interface LeaveRoomCommand {
  roomId: string;
}

export interface DeleteRoomCommand {
  roomId: string;
}

export interface ToggleReadyCommand {
  roomId: string;
  ready: boolean;
}

export interface StartRoomCommand {
  roomId: string;
}

export interface UpdateRoomConfigCommand {
  roomId: string;
  patch: RoomConfigPatch;
}

export interface TransferHostCommand {
  roomId: string;
  targetPlayerId: string;
}

export interface RetractAnswerCommand {
  roomId: string;
  roundId: string;
  answerId: string;
}

export interface OverrideTimerCommand {
  roomId: string;
  roundId: string;
  timer: RoundPhase;
  extendMs?: number;
  endNow?: boolean;
}

export interface AuthRefreshCommand {
  token: string;
  sessionId?: string;
}

export type SubmitAnswerRequest = SubmitAnswerCommand;

export interface SubmitChoiceRequest {
  roomId: string;
  choiceId: string;
}

export type SubmitVoteRequest = SubmitVoteCommand;

export interface GameSyncRequest {
  roomId: string;
}

export interface SyncRequestPayload {
  roomId: string;
  lastEventId?: string;
  sincePhaseVersion?: number;
}

export interface RoomTimelineEvent<TPayload = Record<string, unknown>> {
  id: string;
  type: RoomTimelineEventType;
  createdAt: string;
  payload: TPayload;
}

export type RoomTimelineEventType =
  | 'room_created'
  | 'player_joined'
  | 'player_left'
  | 'phase_changed'
  | 'config_updated'
  | 'room_deleted'
  | 'response_submitted'
  | 'vote_submitted'
  | 'score_applied'
  | 'score_committed'
  | 'room_finished'
  | 'snapshot_restored'
  | 'round_finished'
  | 'room_paused'
  | 'room_resumed';

export type RoomDeletionReason = 'host_deleted' | 'expired' | 'system';

export interface RoomDeletedPayload {
  roomId: string;
  code: string;
  name?: string | null;
  reason: RoomDeletionReason;
  deletedAt: string;
  deletedBy?: string | null;
}

export type DeleteRoomResponse = RoomDeletedPayload;

export interface RoomTimerInfo {
  startedAt: string;
  expiresAt: string;
  pausedAt?: string | null;
  remainingMs?: number;
}

export interface RoomTimerState {
  ready?: RoomTimerInfo;
  collect?: RoomTimerInfo;
  review?: RoomTimerInfo;
  break?: RoomTimerInfo;
}

export interface RoomCleanupSnapshot {
  enabled: boolean;
  idleTimeoutMs: number;
  idleTimeoutMinutes: number;
  humanCount: number;
  activeHumanCount: number;
  lastHumanActivityAt: string | null;
  inactiveSince: string | null;
  expiresAt: string | null;
}

export interface VoteTally {
  totals: Record<'APPROVE' | 'REJECT', number>;
  byPlayer: Record<string, 'APPROVE' | 'REJECT'>;
}

export interface VirtueDelta {
  category: VirtueCategory;
  delta: number;
}

export interface RoundResult {
  round: number;
  activePlayerId: string;
  cardId: string;
  answerId: string;
  completedAt: string;
  virtueDeltas: VirtueDelta[];
  commentsCount: number;
}

export interface PlayerScoreSummary {
  playerId: string;
  displayName: string;
  honesty: number;
  fairness: number;
  responsibility: number;
  reputation?: number;
  total: number;
  rank: number;
}

export interface RoomStatePayload {
  room: Room;
  timers: RoomTimerState;
  timeline: RoomTimelineEvent[];
  voteTally?: VoteTally;
  lastEventId: string;
  phaseVersion: number;
  cleanup?: RoomCleanupSnapshot;
}

export interface RoomConfigChangedPayload {
  roomId: string;
  config: RoomConfig;
  isPrivate: boolean;
  passwordChanged?: boolean;
}

export interface RoomPhaseChangedPayload {
  roomId: string;
  phase: RoomPhase;
  expiresAt?: string | null;
  timers?: RoomTimerState;
  phaseVersion: number;
}

export interface RoomPlayerEventPayload {
  roomId: string;
  player: PlayerState;
}

export interface RoomPlayerStatusPayload {
  roomId: string;
  playerId: string;
  status: PlayerStatus;
  role: PlayerRole;
  lastActiveAt?: string | null;
}

export interface TurnAssignedPayload {
  roomId: string;
  activePlayerId: string;
  round: number;
  deadline?: string | null;
}

export interface ResponseReceivedPayload {
  roomId: string;
  answerId: string;
  playerId: string;
  submittedAt: string;
}

export interface RoomVoteUpdatedPayload {
  roomId: string;
  votes: Vote[];
  tally: VoteTally;
}

export interface GameStatePayload {
  roomId: string;
  state: GameState;
}

export interface RoundScoredPayload {
  roomId: string;
  result: RoundResult;
}

export interface GameFinishedPayload {
  roomId: string;
  scores: PlayerScoreSummary[];
}

export interface SocketErrorPayload {
  code: string;
  message: string;
  details?: Record<string, unknown>;
  retryAfterMs?: number;
  retryable?: boolean;
}

export type SocketAck<T = void> = (
  response: { ok: true; data: T } | { ok: false; error: SocketErrorPayload },
) => void;

export interface RoomListPayload {
  rooms: RoomListItem[];
}

export interface RoomConfigSnapshot {
  roomId: string;
  config: RoomConfig;
  updatedAt: string;
  updatedBy: string;
}

export interface SyncBundlePayload {
  room: RoomStatePayload;
  round?: RoundState;
  roundAssignments?: RoundAssignmentsPayload;
  game?: GameStatePayload;
  timeline?: RoomTimelineEvent[];
  pendingTimers: RoomTimerInfo[];
  automation?: RoundAutomationSnapshot[];
}

// Backward compatibility aliases (to be removed after migration)
export type CreateRoomRequest = CreateRoomCommand;
export type JoinRoomRequest = JoinRoomCommand;
export type LeaveRoomRequest = LeaveRoomCommand;
export type DeleteRoomRequest = DeleteRoomCommand;
export type ReadyToggleRequest = ToggleReadyCommand;
export type StartRoomRequest = StartRoomCommand;
export type UpdateRoomConfigRequest = UpdateRoomConfigCommand;
export type RoomListResponse = RoomListPayload;
