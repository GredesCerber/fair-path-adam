import type {
  BoardTile,
  Card as SharedCard,
  Choice,
  GameState,
  Lifecycle,
  PlayerState,
  Room,
  Vote,
} from '@fairpath/shared';
import { Board } from './board/Board';
import { TurnManager } from './turn/TurnManager';
import { VoteManager } from './vote/VoteManager';
import type { GameEnginePlugin, PluginHookContext } from './plugins/types';

// Legacy Card type for GameEngine - includes choices array
type Card = SharedCard & {
  choices: Choice[];
};

export interface GameEngineConfig {
  room: Room;
  players: PlayerState[];
  cards: Card[];
  plugins?: GameEnginePlugin[];
}

export class GameEngine {
  private state: GameState;
  private board: Board;
  private turnManager: TurnManager;
  private voteManager: VoteManager;
  private readonly plugins: GameEnginePlugin[];
  private readonly cards: Card[];

  constructor(config: GameEngineConfig) {
    const lifecycle: Lifecycle = {
      state: 'LOBBY',
      updatedAt: new Date().toISOString(),
    };

    const players = config.players.map((player, index) => ({
      ...player,
      position: player.position ?? 0,
      honestyPoints: player.honestyPoints ?? 0,
      reputationPoints: player.reputationPoints ?? 0,
      status: player.status ?? 'ACTIVE',
      isHost: index === 0,
    }));

    const tiles: BoardTile[] = Array.from({ length: 20 }).map((_, index) => ({
      id: `tile-${index}`,
      index,
      type: index === 0 ? 'START' : 'EVENT',
      label: index === 0 ? 'Start' : `Event ${index}`,
    }));

    this.board = new Board(tiles);
    this.turnManager = new TurnManager(players.map((player) => player.id));
    this.voteManager = new VoteManager();
    this.plugins = config.plugins ?? [];
    this.cards = config.cards;

    this.state = {
      room: config.room,
      players,
      board: this.board.getState(),
      lifecycle,
      turn: this.turnManager.getState(),
      votes: [],
      pluginMeta: {
        activePluginKeys: this.plugins.map((plugin) => plugin.key),
        context: {},
      },
    };
  }

  getState(): GameState {
    return this.state;
  }

  startGame(): GameState {
    this.state = {
      ...this.state,
      lifecycle: {
        state: 'RUNNING',
        updatedAt: new Date().toISOString(),
      },
    };

    for (const plugin of this.plugins) {
      if (plugin.onRegister) {
        this.state = plugin.onRegister(this.state);
      }
    }

    this.beginScenarioForActivePlayer();
    return this.state;
  }

  applyMove(player: PlayerState, steps: number): GameState {
    const tile = this.board.getTileByIndex(player.position);

    const context = this.runContextHook('onMove', {
      state: this.state,
      player,
      card: this.state.currentCard ?? undefined,
    });

    if (tile.type === 'EVENT') {
      const card = this.drawCard();
      const baseState = context.state ?? this.state;
      const scenarioState: GameState = {
        ...baseState,
        currentCard: card,
        lifecycle: {
          state: 'REVIEW',
          updatedAt: new Date().toISOString(),
          metadata: {
            triggeredBy: player.id,
            steps,
            tile: tile.id,
          },
        },
      };

      this.state = scenarioState;

      const answerContext = this.runContextHook('onAnswer', {
        state: scenarioState,
        player,
        card,
      });

      this.state = answerContext.state ?? scenarioState;
    } else {
      this.advanceTurn();
    }

    return this.state;
  }

  submitAnswer(playerId: string, choiceId: string): GameState {
    const card = this.ensureCurrentCard();
    const choice = card.choices.find((c) => c.id === choiceId);

    if (!choice) {
      throw new Error('Choice not found');
    }

    const player = this.findPlayer(playerId);
    this.applyChoiceOutcome(player, choice);

    const context = this.runContextHook('onAnswer', {
      state: this.state,
      player,
      choice,
      card,
    });

    this.state = context.state ?? this.state;

    this.state = {
      ...this.state,
      lifecycle: {
        state: 'REVIEW',
        updatedAt: new Date().toISOString(),
      },
    };

    return this.state;
  }

  evaluateVote(): { result: Record<string, number>; state: GameState } {
    const tally = this.voteManager.tally();

    const context = this.runContextHook('onVote', {
      state: this.state,
      votes: this.voteManager.getVotes(),
    });

    this.state = context.state ?? this.state;

    this.voteManager.clear();

    this.state = {
      ...this.state,
      votes: [],
      lifecycle: {
        state: 'RUNNING',
        updatedAt: new Date().toISOString(),
      },
      currentCard: undefined,
    };

    this.advanceTurn();
    this.beginScenarioForActivePlayer();

    return { result: tally, state: this.state };
  }

  submitVote(vote: Vote): Vote[] {
    const updatedVotes = this.voteManager.submitVote(vote);
    this.state = {
      ...this.state,
      votes: updatedVotes,
    };
    return updatedVotes;
  }

  pause(): GameState {
    this.state = {
      ...this.state,
      lifecycle: { state: 'PAUSED', updatedAt: new Date().toISOString() },
    };
    return this.state;
  }

  finish(): GameState {
    this.runEndHook();

    this.state = {
      ...this.state,
      lifecycle: { state: 'FINISHED', updatedAt: new Date().toISOString() },
    };
    return this.state;
  }

  private applyChoiceOutcome(player: PlayerState, choice: Choice): void {
    const outcome = choice.outcome;
    const updatedPlayer: PlayerState = {
      ...player,
      honestyPoints: player.honestyPoints + (outcome.honestyDelta ?? 0),
      fairnessPoints:
        (player.fairnessPoints ?? 0) + (outcome.fairnessDelta ?? 0),
      responsibilityPoints:
        (player.responsibilityPoints ?? 0) + (outcome.responsibilityDelta ?? 0),
      reputationPoints:
        player.reputationPoints + (outcome.reputationDelta ?? 0),
    };

    this.applyUpdatedPlayer(updatedPlayer);
  }

  private drawCard(): Card {
    if (!this.cards.length) {
      throw new Error('No cards available');
    }

    const [card] = this.cards.splice(0, 1);
    this.cards.push(card);
    return card;
  }

  private findPlayer(playerId: string): PlayerState {
    const player = this.state.players.find((p) => p.id === playerId);
    if (!player) {
      throw new Error(`Player ${playerId} not found`);
    }
    return player;
  }

  private applyUpdatedPlayer(player: PlayerState): void {
    this.state = {
      ...this.state,
      players: this.state.players.map((existing) =>
        existing.id === player.id ? player : existing,
      ),
    };
  }

  private advanceTurn(): void {
    const state = this.turnManager.advance();
    this.state = {
      ...this.state,
      turn: state,
      lifecycle: {
        state: 'RUNNING',
        updatedAt: new Date().toISOString(),
      },
    };
  }

  private beginScenarioForActivePlayer(steps = 1): void {
    const activePlayerId = this.turnManager.getCurrentPlayerId();
    if (!activePlayerId) {
      return;
    }

    const currentPlayer = this.findPlayer(activePlayerId);
    const updatedPlayer = this.board.movePlayer(currentPlayer, steps);

    this.applyUpdatedPlayer(updatedPlayer);
    this.applyMove(updatedPlayer, steps);
  }

  private ensureCurrentCard(): Card {
    if (!this.state.currentCard) {
      throw new Error('No active card to answer');
    }
    return this.state.currentCard as Card;
  }

  private runContextHook(
    hook: 'onMove' | 'onAnswer' | 'onVote',
    context: PluginHookContext,
  ): PluginHookContext {
    let nextContext: PluginHookContext = context;

    for (const plugin of this.plugins) {
      const handler = plugin[hook];
      if (typeof handler === 'function') {
        const result = handler(nextContext);
        if (result) {
          nextContext = {
            ...nextContext,
            ...result,
            state: result.state ?? nextContext.state,
          };
        }
      }
    }

    return nextContext;
  }

  private runEndHook(): void {
    for (const plugin of this.plugins) {
      if (plugin.onEnd) {
        plugin.onEnd({ state: this.state });
      }
    }
  }
}
