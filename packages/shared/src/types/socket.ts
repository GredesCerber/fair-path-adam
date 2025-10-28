import type { GameState } from './game';
import type {
  AdvanceRoundPhaseCommand,
  AnswerSubmittedPayload,
  RoundNextHostPayload,
  RoundPhaseChangedPayload as RoundPhaseChangedEventPayload,
  RoundResultsPayload,
  RoundState,
  RoundSyncRequest,
  VotesUpdatedPayload
} from './round';
import type {
  CreateRoomRequest,
  DiceRollResultPayload,
  GameFinishedPayload,
  GameStatePayload,
  JoinRoomRequest,
  LeaveRoomRequest,
  ReadyToggleRequest,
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
  SubmitAnswerRequest,
  SubmitChoiceRequest,
  SubmitVoteRequest,
  SyncRequestPayload,
  TurnAssignedPayload,
  UpdateRoomConfigRequest,
  RollDiceRequest
} from './rooms';

export interface ClientToServerEvents {
  'room:create': (payload: CreateRoomRequest, ack?: SocketAck<RoomStatePayload>) => void;
  'room:join': (payload: JoinRoomRequest, ack?: SocketAck<RoomStatePayload>) => void;
  'room:leave': (payload: LeaveRoomRequest, ack?: SocketAck) => void;
  'room:list': (payload: Record<string, never>, ack: SocketAck<RoomListResponse>) => void;
  'room:ready': (payload: ReadyToggleRequest, ack?: SocketAck) => void;
  'room:start': (payload: StartRoomRequest, ack?: SocketAck) => void;
  'room:config:update': (payload: UpdateRoomConfigRequest, ack?: SocketAck<RoomConfigChangedPayload>) => void;
  'answer:submit': (payload: SubmitAnswerRequest, ack?: SocketAck<AnswerSubmittedPayload>) => void;
  'vote:submit': (payload: SubmitVoteRequest, ack?: SocketAck<VotesUpdatedPayload>) => void;
  'round:phase:advance': (payload: AdvanceRoundPhaseCommand, ack?: SocketAck<RoundPhaseChangedEventPayload>) => void;
  'round:sync': (payload: RoundSyncRequest, ack?: SocketAck<RoundState>) => void;
  'sync:request': (payload: SyncRequestPayload, ack?: SocketAck<RoomStatePayload>) => void;
  'game:roll': (payload: RollDiceRequest, ack?: SocketAck<DiceRollResultPayload>) => void;
  'game:submit-choice': (payload: SubmitChoiceRequest, ack?: SocketAck<GameStatePayload>) => void;
  'game:sync': (payload: RollDiceRequest, ack?: SocketAck<GameStatePayload>) => void;
}

export interface ServerToClientEvents {
  'room:state': (payload: RoomStatePayload) => void;
  'room:phase-changed': (payload: RoomPhaseChangedPayload) => void;
  'room:config-changed': (payload: RoomConfigChangedPayload) => void;
  'room:player-joined': (payload: RoomPlayerEventPayload) => void;
  'room:player-left': (payload: RoomPlayerEventPayload) => void;
  'turn:assigned': (payload: TurnAssignedPayload) => void;
  'vote:updated': (payload: RoomVoteUpdatedPayload) => void;
  'game:score-applied': (payload: RoundScoredPayload) => void;
  'game:finished': (payload: GameFinishedPayload) => void;
  'round:phase-changed': (payload: RoundPhaseChangedEventPayload) => void;
  'round:answer-submitted': (payload: AnswerSubmittedPayload) => void;
  'round:votes-updated': (payload: VotesUpdatedPayload) => void;
  'round:results': (payload: RoundResultsPayload) => void;
  'round:next-host': (payload: RoundNextHostPayload) => void;
  'round:state': (payload: RoundState) => void;
  error: (payload: SocketErrorPayload) => void;
  'game:state': (payload: GameState) => void;
}

export interface InterServerEvents {
  'room:forward-state': (payload: RoomStatePayload) => void;
  'round:forward-state': (payload: RoundState) => void;
}

export interface SocketEvents {
  client: ClientToServerEvents;
  server: ServerToClientEvents;
  interServer: InterServerEvents;
}
