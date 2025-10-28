export type AgeCategory = 'CHILD' | 'TEEN' | 'YOUNG_ADULT' | 'ADULT' | 'SENIOR';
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
    position: number;
    honestyPoints: number;
    reputationPoints: number;
    status: PlayerStatus;
    isHost: boolean;
    socketId?: string;
}
export type RoomStatus = 'OPEN' | 'IN_PROGRESS' | 'PAUSED' | 'FINISHED';
export interface Room {
    id: string;
    code: string;
    name: string;
    hostId: string;
    status: RoomStatus;
    createdAt: string;
    updatedAt: string;
    players: PlayerState[];
}
export interface Vote {
    id: string;
    voterId: string;
    choiceId: string;
    weight: number;
    createdAt: string;
}
//# sourceMappingURL=entities.d.ts.map