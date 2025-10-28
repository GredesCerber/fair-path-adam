import type { GameState } from './game';
import type { PlayerState, Room, RoomConfig, RoomPhase, RoomStatus, VirtueCategory, Vote } from './entities';
import type { SubmitAnswerCommand, SubmitVoteCommand } from './round';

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
  hostId?: string | null;
  hostDisplayName?: string | null;
  readyCount?: number;
  readyThreshold?: number;
  isReadyToStart?: boolean;
  updatedAt: string;
}

export type RoomConfigPatch = Partial<RoomConfig> & {
  password?: string | null;
  name?: string;
};

export interface CreateRoomRequest {
  name: string;
  config?: RoomConfigPatch;
}

export interface JoinRoomRequest {
  roomId?: string;
  code?: string;
  role?: RoomParticipantRole;
  password?: string | null;
  displayName?: string;
}

export interface LeaveRoomRequest {
  roomId: string;
}

export interface ReadyToggleRequest {
  roomId: string;
  ready: boolean;
}

export interface StartRoomRequest {
  roomId: string;
}

export interface UpdateRoomConfigRequest {
  roomId: string;
  patch: RoomConfigPatch;
}

export type SubmitAnswerRequest = SubmitAnswerCommand;

export interface RollDiceRequest {
  roomId: string;
}

export interface SubmitChoiceRequest {
  roomId: string;
  choiceId: string;
}

export type SubmitVoteRequest = SubmitVoteCommand;

export interface SyncRequestPayload {
  roomId: string;
  lastEventId?: string;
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
  | 'response_submitted'
  | 'vote_submitted'
  | 'score_applied'
  | 'room_finished'
  | 'snapshot_restored'
  | 'round_finished'
  | 'room_paused'
  | 'room_resumed';

export interface RoomTimerInfo {
  startedAt: string;
  expiresAt: string;
}

export interface RoomTimerState {
  ready?: RoomTimerInfo;
  turn?: RoomTimerInfo;
  vote?: RoomTimerInfo;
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
}

export interface RoomConfigChangedPayload {
  roomId: string;
  config: RoomConfig;
}

export interface RoomPhaseChangedPayload {
  roomId: string;
  phase: RoomPhase;
  expiresAt?: string | null;
  timers?: RoomTimerState;
}

export interface RoomPlayerEventPayload {
  roomId: string;
  player: PlayerState;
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

export interface DiceRollResultPayload {
  roomId: string;
  value: number;
  state: GameState;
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
}

export interface SocketAckSuccess<T = void> {
  ok: true;
  data: T;
}

export interface SocketAckError {
  ok: false;
  error: SocketErrorPayload;
}

export type SocketAck<T = void> = (response: SocketAckSuccess<T> | SocketAckError) => void;

export interface RoomListResponse {
  rooms: RoomListItem[];
}
