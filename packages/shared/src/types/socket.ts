import type {
  AdvanceRoundPhaseCommand,
  AnswerSubmittedPayload,
  RoundAppealAdvanceCommand,
  RoundAppealCommentCommand,
  RoundAppealDiscussionPayload,
  RoundAppealRequestPayload,
  RoundAppealResolvePayload,
  RoundAppealStageChangedPayload,
  RoundAppealSubmittedPayload,
  RoundAppealUpdatedPayload,
  RoundAppealVoteCommand,
  RoundAppealVotePayload,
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
  GameSyncRequest,
  JoinRoomCommand,
  LeaveRoomCommand,
  OverrideTimerCommand,
  RetractAnswerCommand,
  RoomConfigChangedPayload,
  RoomConfigSnapshot,
  RoomDeletedPayload,
  RoomListPayload,
  RoomPhaseChangedPayload,
  RoomPlayerEventPayload,
  RoomPlayerStatusPayload,
  RoomStatePayload,
  RoomTimelineEvent,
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
  ToggleReadyCommand,
  TransferHostCommand,
<<<<<<< HEAD
  TurnAssignedPayload,
  UpdateRoomConfigCommand
=======
  RetractAnswerCommand,
  OverrideTimerCommand,
  GameSyncRequest,
>>>>>>> origin/copilot/cleanup-docs-structure
} from './rooms';
import type {
  GameAppealAdvanceCommand,
  GameAppealCommentCommand,
  GameAppealDiscussionEventPayload,
  GameAppealResolveCommand,
  GameAppealResolvedEventPayload,
  GameAppealSessionPayload,
  GameAppealStageEventPayload,
  GameAppealStartCommand,
  GameAppealVoteCommand,
  GameAppealVoteEventPayload,
  GameEndRoundCommand,
  GameFinalResultsEventPayload,
  GameFlowStatePayload,
  GameNextRoundCommand,
  GameRatingAppealPayload,
  GameRoundCollectingEventPayload,
  GameRoundLifecycleEventPayload,
  GameRoundResultsEventPayload,
  GameRoundReviewEventPayload,
  GameStartRoundCommand,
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
<<<<<<< HEAD
  'vote:submit': (payload: SubmitVoteRequest, ack?: SocketAck<VotesUpdatedPayload>) => void;
  'round:phase:advance': (payload: AdvanceRoundPhaseCommand, ack?: SocketAck<RoundPhaseChangedEventPayload>) => void;
  'round:sync': (payload: RoundSyncRequest, ack?: SocketAck<RoundState>) => void;
  'round:timer:override': (payload: OverrideTimerCommand, ack?: SocketAck) => void;
  'round:appeal': (payload: RoundAppealRequestPayload, ack?: SocketAck<RoundAppealSubmittedPayload>) => void;
  'round:appeal:resolve': (payload: RoundAppealResolvePayload, ack?: SocketAck<RoundAppealUpdatedPayload>) => void;
  'round:appeal:comment': (payload: RoundAppealCommentCommand, ack?: SocketAck<RoundAppealDiscussionPayload>) => void;
  'round:appeal:vote': (payload: RoundAppealVoteCommand, ack?: SocketAck<RoundAppealVotePayload>) => void;
  'round:appeal:advance': (payload: RoundAppealAdvanceCommand, ack?: SocketAck<RoundAppealStageChangedPayload>) => void;
  'sync:request': (payload: SyncRequestPayload, ack?: SocketAck<SyncBundlePayload>) => void;
  'game:submit-choice': (payload: SubmitChoiceRequest, ack?: SocketAck<GameStatePayload>) => void;
  'game:sync': (payload: GameSyncRequest, ack?: SocketAck<GameStatePayload>) => void;
  'game:startRound': (payload: GameStartRoundCommand, ack?: SocketAck<GameRoundLifecycleEventPayload>) => void;
  'game:endRound': (payload: GameEndRoundCommand, ack?: SocketAck<GameRoundResultsEventPayload>) => void;
  'game:nextRound': (payload: GameNextRoundCommand, ack?: SocketAck<GameRoundLifecycleEventPayload | null>) => void;
  'game:submitAnswer': (payload: GameSubmitAnswerCommand, ack?: SocketAck<GameRoundLifecycleEventPayload>) => void;
=======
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
>>>>>>> origin/copilot/cleanup-docs-structure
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
<<<<<<< HEAD
  'game:appeal': (payload: GameRatingAppealPayload, ack?: SocketAck<GameRoundResultsEventPayload>) => void;
  'game:appeal:start': (payload: GameAppealStartCommand, ack?: SocketAck<GameAppealSessionPayload>) => void;
  'game:appeal:comment': (payload: GameAppealCommentCommand, ack?: SocketAck<GameAppealDiscussionEventPayload>) => void;
  'game:appeal:vote': (payload: GameAppealVoteCommand, ack?: SocketAck<GameAppealVoteEventPayload>) => void;
  'game:appeal:advance': (payload: GameAppealAdvanceCommand, ack?: SocketAck<GameAppealStageEventPayload>) => void;
  'game:appeal:resolve': (payload: GameAppealResolveCommand, ack?: SocketAck<GameAppealResolvedEventPayload>) => void;
  'game:syncFlow': (payload: { roomId: string }, ack?: SocketAck<GameFlowStatePayload>) => void;
=======
>>>>>>> origin/copilot/cleanup-docs-structure
  'auth:refresh': (payload: AuthRefreshCommand, ack?: SocketAck) => void;
  'heartbeat:ping': (
    payload: { lastEventId?: string },
    ack?: SocketAck<{ now: string; latencyMs?: number }>,
  ) => void;
}
export interface ServerToClientEvents {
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
  'round:appeal-commented': (payload: RoundAppealDiscussionPayload) => void;
  'round:appeal-voted': (payload: RoundAppealVotePayload) => void;
  'round:appeal-stage': (payload: RoundAppealStageChangedPayload) => void;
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
  'game:appeal-session': (payload: GameAppealSessionPayload) => void;
  'game:appeal-commented': (payload: GameAppealDiscussionEventPayload) => void;
  'game:appeal-voted': (payload: GameAppealVoteEventPayload) => void;
  'game:appeal-stage': (payload: GameAppealStageEventPayload) => void;
  'game:appeal-resolved': (payload: GameAppealResolvedEventPayload) => void;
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
