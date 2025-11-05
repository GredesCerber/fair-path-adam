import type {
  AdvanceRoundPhaseCommand,
  AnswerSubmittedPayload,
  RoundAppealRequestPayload,
  RoundAppealResolvePayload,
  RoundAppealSubmittedPayload,
  RoundAppealUpdatedPayload,
  RoundAssignmentsPayload,
  RoundNextHostPayload,
  RoundPhaseChangedPayload as RoundPhaseChangedEventPayload,
  RoundResultsPayload,
  RoundState,
  RoundSyncRequest,
  VotesUpdatedPayload,
} from './round';
import type {
  AuthRefreshCommand,
  CreateRoomCommand,
  DeleteRoomCommand,
  GameFinishedPayload,
  GameStatePayload,
  JoinRoomCommand,
  LeaveRoomCommand,
  ToggleReadyCommand,
  RoomDeletedPayload,
  RoomConfigChangedPayload,
  RoomListPayload,
  RoomPhaseChangedPayload,
  RoomPlayerEventPayload,
  RoomPlayerStatusPayload,
  RoomTimelineEvent,
  RoomStatePayload,
  RoomVoteUpdatedPayload,
  RoundScoredPayload,
  SocketAck,
  SocketErrorPayload,
  StartRoomCommand,
  SubmitAnswerRequest,
  SubmitChoiceRequest,
  SubmitVoteRequest,
  SyncBundlePayload,
  SyncRequestPayload,
  TurnAssignedPayload,
  UpdateRoomConfigCommand,
  RoomConfigSnapshot,
  TransferHostCommand,
  RetractAnswerCommand,
  OverrideTimerCommand,
  GameSyncRequest,
} from './rooms';
import type {
  GameFinalResultsEventPayload,
  GameFlowStatePayload,
  GameRatingAppealPayload,
  GameRoundCollectingEventPayload,
  GameRoundLifecycleEventPayload,
  GameRoundResultsEventPayload,
  GameRoundReviewEventPayload,
  GameStartRoundCommand,
  GameEndRoundCommand,
  GameNextRoundCommand,
  GameSubmitAnswerCommand,
  GameSubmitRatingCommand,
} from './game';

export interface ClientToServerEvents {
  'room:create': (
    payload: CreateRoomCommand,
    ack?: SocketAck<RoomStatePayload>,
  ) => void;
  'room:join': (
    payload: JoinRoomCommand,
    ack?: SocketAck<RoomStatePayload>,
  ) => void;
  'room:leave': (payload: LeaveRoomCommand, ack?: SocketAck) => void;
  'room:delete': (
    payload: DeleteRoomCommand,
    ack?: SocketAck<RoomDeletedPayload>,
  ) => void;
  'room:list': (
    payload: Record<string, never>,
    ack: SocketAck<RoomListPayload>,
  ) => void;
  'room:ready': (payload: ToggleReadyCommand, ack?: SocketAck) => void;
  'room:start': (
    payload: StartRoomCommand,
    ack?: SocketAck<RoomStatePayload>,
  ) => void;
  'room:config:update': (
    payload: UpdateRoomConfigCommand,
    ack?: SocketAck<RoomConfigChangedPayload>,
  ) => void;
  'room:transfer-host': (payload: TransferHostCommand, ack?: SocketAck) => void;
  'answer:submit': (
    payload: SubmitAnswerRequest,
    ack?: SocketAck<AnswerSubmittedPayload>,
  ) => void;
  'answer:retract': (payload: RetractAnswerCommand, ack?: SocketAck) => void;
  'vote:submit': (
    payload: SubmitVoteRequest,
    ack?: SocketAck<VotesUpdatedPayload>,
  ) => void;
  'round:phase:advance': (
    payload: AdvanceRoundPhaseCommand,
    ack?: SocketAck<RoundPhaseChangedEventPayload>,
  ) => void;
  'round:sync': (
    payload: RoundSyncRequest,
    ack?: SocketAck<RoundState>,
  ) => void;
  'round:timer:override': (
    payload: OverrideTimerCommand,
    ack?: SocketAck,
  ) => void;
  'round:appeal': (
    payload: RoundAppealRequestPayload,
    ack?: SocketAck<RoundAppealSubmittedPayload>,
  ) => void;
  'round:appeal:resolve': (
    payload: RoundAppealResolvePayload,
    ack?: SocketAck<RoundAppealUpdatedPayload>,
  ) => void;
  'sync:request': (
    payload: SyncRequestPayload,
    ack?: SocketAck<SyncBundlePayload>,
  ) => void;
  'game:submit-choice': (
    payload: SubmitChoiceRequest,
    ack?: SocketAck<GameStatePayload>,
  ) => void;
  'game:sync': (
    payload: GameSyncRequest,
    ack?: SocketAck<GameStatePayload>,
  ) => void;
  'game:startRound': (
    payload: GameStartRoundCommand,
    ack?: SocketAck<GameRoundLifecycleEventPayload>,
  ) => void;
  'game:endRound': (
    payload: GameEndRoundCommand,
    ack?: SocketAck<GameRoundResultsEventPayload>,
  ) => void;
  'game:nextRound': (
    payload: GameNextRoundCommand,
    ack?: SocketAck<GameRoundLifecycleEventPayload | null>,
  ) => void;
  'game:submitAnswer': (
    payload: GameSubmitAnswerCommand,
    ack?: SocketAck<GameRoundLifecycleEventPayload>,
  ) => void;
  'game:submitRating': (
    payload: GameSubmitRatingCommand,
    ack?: SocketAck<
      GameRoundLifecycleEventPayload | GameRoundResultsEventPayload
    >,
  ) => void;
  'game:appeal': (
    payload: GameRatingAppealPayload,
    ack?: SocketAck<GameRoundResultsEventPayload>,
  ) => void;
  'game:syncFlow': (
    payload: { roomId: string },
    ack?: SocketAck<GameFlowStatePayload>,
  ) => void;
  'auth:refresh': (payload: AuthRefreshCommand, ack?: SocketAck) => void;
  'heartbeat:ping': (
    payload: { lastEventId?: string },
    ack?: SocketAck<{ now: string; latencyMs?: number }>,
  ) => void;
}

export interface ServerToClientEvents {
  'room:state': (payload: RoomStatePayload) => void;
  'room:phase-changed': (payload: RoomPhaseChangedPayload) => void;
  'room:config-changed': (payload: RoomConfigChangedPayload) => void;
  'room:deleted': (payload: RoomDeletedPayload) => void;
  'room:player-joined': (payload: RoomPlayerEventPayload) => void;
  'room:player-left': (payload: RoomPlayerEventPayload) => void;
  'room:player-status': (payload: RoomPlayerStatusPayload) => void;
  'room:timeline': (payload: RoomTimelineEvent[]) => void;
  'turn:assigned': (payload: TurnAssignedPayload) => void;
  'vote:updated': (payload: RoomVoteUpdatedPayload) => void;
  'game:score-applied': (payload: RoundScoredPayload) => void;
  'game:finished': (payload: GameFinishedPayload) => void;
  'game:flowState': (payload: GameFlowStatePayload) => void;
  'round:phase-changed': (payload: RoundPhaseChangedEventPayload) => void;
  'round:answer-submitted': (payload: AnswerSubmittedPayload) => void;
  'round:votes-updated': (payload: VotesUpdatedPayload) => void;
  'round:assignments': (payload: RoundAssignmentsPayload) => void;
  'round:appeal-submitted': (payload: RoundAppealSubmittedPayload) => void;
  'round:appeal-updated': (payload: RoundAppealUpdatedPayload) => void;
  'round:start': (payload: GameRoundLifecycleEventPayload) => void;
  'round:collecting': (payload: GameRoundCollectingEventPayload) => void;
  'round:review': (payload: GameRoundReviewEventPayload) => void;
  'round:results': (
    payload: RoundResultsPayload | GameRoundResultsEventPayload,
  ) => void;
  'round:next-host': (payload: RoundNextHostPayload) => void;
  'round:state': (payload: RoundState) => void;
  'game:state': (payload: GameStatePayload) => void;
  'game:finalResults': (payload: GameFinalResultsEventPayload) => void;
  'system:notice': (payload: RoomConfigSnapshot) => void;
  error: (payload: SocketErrorPayload) => void;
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
