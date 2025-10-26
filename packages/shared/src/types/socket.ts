import type { GameState } from './game';
import type {
  CreateRoomRequest,
  GameFinishedPayload,
  RoomConfigChangedPayload,
  RoomListResponse,
  RoomPhaseChangedPayload,
  RoomPlayerEventPayload,
  RoomStatePayload,
  RoomVoteUpdatedPayload,
  RoundScoredPayload,
  SocketAck,
  SocketErrorPayload,
  StartRoomRequest,
  SubmitResponseRequest,
  SubmitVoteRequest,
  SyncRequestPayload,
  TurnAssignedPayload,
  UpdateRoomConfigRequest,
  JoinRoomRequest,
  LeaveRoomRequest,
  ReadyToggleRequest,
  ResponseReceivedPayload
} from './rooms';

export interface ClientToServerEvents {
  'room:create': (payload: CreateRoomRequest, ack?: SocketAck<RoomStatePayload>) => void;
  'room:join': (payload: JoinRoomRequest, ack?: SocketAck<RoomStatePayload>) => void;
  'room:leave': (payload: LeaveRoomRequest, ack?: SocketAck) => void;
  'room:list': (payload: Record<string, never>, ack: SocketAck<RoomListResponse>) => void;
  'room:ready': (payload: ReadyToggleRequest, ack?: SocketAck) => void;
  'room:start': (payload: StartRoomRequest, ack?: SocketAck) => void;
  'room:config:update': (payload: UpdateRoomConfigRequest, ack?: SocketAck<RoomConfigChangedPayload>) => void;
  'turn:submit-response': (payload: SubmitResponseRequest, ack?: SocketAck) => void;
  'vote:submit': (payload: SubmitVoteRequest, ack?: SocketAck) => void;
  'sync:request': (payload: SyncRequestPayload, ack?: SocketAck<RoomStatePayload>) => void;
}

export interface ServerToClientEvents {
  'room:state': (payload: RoomStatePayload) => void;
  'room:phase-changed': (payload: RoomPhaseChangedPayload) => void;
  'room:config-changed': (payload: RoomConfigChangedPayload) => void;
  'room:player-joined': (payload: RoomPlayerEventPayload) => void;
  'room:player-left': (payload: RoomPlayerEventPayload) => void;
  'turn:assigned': (payload: TurnAssignedPayload) => void;
  'turn:response-received': (payload: ResponseReceivedPayload) => void;
  'vote:updated': (payload: RoomVoteUpdatedPayload) => void;
  'game:score-applied': (payload: RoundScoredPayload) => void;
  'game:finished': (payload: GameFinishedPayload) => void;
  error: (payload: SocketErrorPayload) => void;
  'game:state': (payload: GameState) => void;
}

export interface InterServerEvents {
  'room:forward-state': (payload: RoomStatePayload) => void;
}

export interface SocketEvents {
  client: ClientToServerEvents;
  server: ServerToClientEvents;
  interServer: InterServerEvents;
}
