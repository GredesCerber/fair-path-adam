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
      phase: 'LOBBY',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      currentRound: 0,
      roundLimit: 6,
      currentPlayerId: 'player-1',
      config: {
        minPlayers: 2,
        maxPlayers: 6,
        roundLimit: 6,
        collectTimerSec: 120,
        reviewTimerSec: 90,
        readyTimerSec: 60,
        gracePeriodSec: 0,
        breakTimerSec: 0,
        privacy: 'PUBLIC',
        allowSpectators: false,
        cardPackIds: [],
        virtueWeights: { honesty: 1, fairness: 1, responsibility: 1 },
        modifiers: [],
        autoAdvance: true,
        botEnabled: false,
        turnTimerSec: 120,
      },
      players: [],
      spectators: [],
      readyCount: 0,
      readyThreshold: 0,
      isPrivate: false,
      allowSpectators: false,
      autoAdvance: true,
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
        isHost: true,
        role: 'HOST',
        fairnessPoints: 0,
        responsibilityPoints: 0,
      },
      {
        id: 'player-2',
        userId: 'user-2',
        displayName: 'Player Two',
        position: 0,
        honestyPoints: 0,
        reputationPoints: 0,
        status: 'ACTIVE',
        isHost: false,
        role: 'PLAYER',
        fairnessPoints: 0,
        responsibilityPoints: 0,
      },
    ];

    const timestamp = new Date().toISOString();

    const cards: (Card & { choices: NonNullable<Card['choices']> })[] = [
      {
        id: 'card-1',
        key: 'test-card',
        category: 'HONESTY',
        difficulty: 1,
        pluginKey: null,
        tags: ['ethics'],
        impactHonesty: 2,
        impactFairness: 1,
        impactResponsibility: 1,
        imageUrl: null,
        payload: {},
        createdAt: timestamp,
        updatedAt: timestamp,
        translations: [
          {
            id: 'card-1-ru',
            cardId: 'card-1',
            locale: 'ru',
            title: 'Test Card',
            body: 'Test scenario',
            createdAt: timestamp,
            updatedAt: timestamp,
          },
        ],
        choices: [
          {
            id: 'choice-1',
            label: 'Honest answer',
            explanation: 'Stay honest',
            outcome: {
              honestyDelta: 2,
              reputationDelta: 1,
              fairnessDelta: 1,
              responsibilityDelta: 0,
              description: 'Honesty rewarded',
            },
          },
        ],
      },
    ];

    const engineRoom = { ...room, players };

    return new GameEngine({ room: engineRoom, players, cards });
  };

  it('starts in lobby state and immediately presents a scenario', () => {
    const engine = createEngine();
    expect(engine.getState().lifecycle.state).toBe('LOBBY');

    engine.startGame();
    const state = engine.getState();
    expect(state.lifecycle.state).toBe('REVIEW');
    expect(state.currentCard).toBeDefined();
  });

  it('advances to the next player after evaluating a turn', () => {
    const engine = createEngine();
    engine.startGame();

    const initialState = engine.getState();
    const currentPlayerId = initialState.turn.order[initialState.turn.index];
    const choiceId = initialState.currentCard?.choices?.[0]?.id;

    expect(choiceId).toBeDefined();

    engine.submitAnswer(currentPlayerId, choiceId!);
    engine.evaluateVote();

    const nextState = engine.getState();
    expect(nextState.turn.order[nextState.turn.index]).not.toBe(
      currentPlayerId,
    );
    expect(nextState.lifecycle.state).toBe('REVIEW');
    expect(nextState.currentCard).toBeDefined();
  });
});
