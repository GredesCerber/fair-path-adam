import type { Card, PlayerState, Room, Vote } from './entities';
export type GameLifecycleState = 'LOBBY' | 'RUNNING' | 'VOTING' | 'PAUSED' | 'FINISHED';
export interface Lifecycle {
    state: GameLifecycleState;
    updatedAt: string;
    metadata?: Record<string, unknown>;
}
export interface DiceState {
    lastRoll: number | null;
    sides: number;
}
export interface BoardTile {
    id: string;
    index: number;
    type: 'START' | 'EVENT' | 'BONUS' | 'PENALTY';
    label: string;
    description?: string;
}
export interface BoardState {
    tiles: BoardTile[];
}
export interface TurnState {
    order: string[];
    index: number;
    round: number;
}
export interface PluginMeta {
    activePluginKeys: string[];
    context: Record<string, unknown>;
}
export interface GameState {
    room: Room;
    players: PlayerState[];
    board: BoardState;
    dice: DiceState;
    lifecycle: Lifecycle;
    turn: TurnState;
    currentCard?: Card;
    votes: Vote[];
    pluginMeta: PluginMeta;
}
export interface SubmitAnswerPayload {
    roomId: string;
    choiceId: string;
}
export interface RollDicePayload {
    roomId: string;
}
export interface VotePayload {
    roomId: string;
    choiceId: string;
}
export interface JoinRoomPayload {
    roomId: string;
}
//# sourceMappingURL=game.d.ts.map