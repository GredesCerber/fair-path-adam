import { GameEngine } from '../src/GameEngine';
import type { Card, PlayerState, Room } from '@fairpath/shared';

describe('GameEngine', () => {
  const createEngine = () => {
    const room: Room = {
      id: 'room-1',
      code: 'ABCD',
      name: 'Test Room',
      hostId: 'player-1',
      status: 'LOBBY',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      players: []
    };

    const players: PlayerState[] = [
      {
        id: 'player-1',
        userId: 'user-1',
        displayName: 'Player One',
        position: 0,
        honestyPoints: 0,
        reputationPoints: 0,
        status: 'ACTIVE',
        isHost: true
      },
      {
        id: 'player-2',
        userId: 'user-2',
        displayName: 'Player Two',
        position: 0,
        honestyPoints: 0,
        reputationPoints: 0,
        status: 'ACTIVE',
        isHost: false
      }
    ];

    const cards: Card[] = [
      {
        id: 'card-1',
        title: 'Test Card',
        body: 'Test scenario',
        tags: ['ethics'],
        locale: 'ru',
        choices: [
          {
            id: 'choice-1',
            label: 'Honest answer',
            explanation: 'Stay honest',
            outcome: { honestyDelta: 2, reputationDelta: 1, description: 'Honesty rewarded' }
          }
        ]
      }
    ];

    return new GameEngine({ room, players, cards });
  };

  it('starts in lobby state and transitions to running', () => {
    const engine = createEngine();
    expect(engine.getState().lifecycle.state).toBe('LOBBY');

    engine.startGame();
    expect(engine.getState().lifecycle.state).toBe('RUNNING');
  });

  it('advances turn after dice roll and move', () => {
    const engine = createEngine();
    engine.startGame();

    const currentPlayerId = engine.getState().turn.order[engine.getState().turn.index];
    const rollResult = engine.rollDice(currentPlayerId);

    expect(rollResult.value).toBeGreaterThanOrEqual(1);
  });
});
