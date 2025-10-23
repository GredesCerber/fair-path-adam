import type {
  GameState,
  JoinRoomPayload,
  RollDicePayload,
  SubmitAnswerPayload,
  VotePayload
} from './game';
import type { Room, Vote } from './entities';

export interface ClientToServerEvents {
  joinRoom: (payload: JoinRoomPayload) => void;
  leaveRoom: (payload: JoinRoomPayload) => void;
  rollDice: (payload: RollDicePayload) => void;
  submitAnswer: (payload: SubmitAnswerPayload) => void;
  voteAnswer: (payload: VotePayload) => void;
  syncStateRequest: (payload: JoinRoomPayload) => void;
  listRooms: (payload: Record<string, never>, callback: (rooms: Room[]) => void) => void;
  createRoom: (payload: { name: string }) => void;
}

export interface ServerToClientEvents {
  syncState: (gameState: GameState) => void;
  voteUpdated: (votes: Vote[]) => void;
  error: (message: string) => void;
}

export interface InterServerEvents {
  forwardState: (gameState: GameState) => void;
}

export interface SocketEvents {
  client: ClientToServerEvents;
  server: ServerToClientEvents;
}
