import type { TurnState } from '@fairpath/shared/types/game';

export class TurnManager {
  private state: TurnState;

  constructor(order: string[]) {
    if (!order.length) {
      throw new Error('TurnManager order cannot be empty');
    }

    this.state = {
      order,
      index: 0,
      round: 1,
    };
  }

  advance(): TurnState {
    const nextIndex = (this.state.index + 1) % this.state.order.length;
    const nextRound = nextIndex === 0 ? this.state.round + 1 : this.state.round;

    this.state = {
      ...this.state,
      index: nextIndex,
      round: nextRound,
    };

    return this.state;
  }

  getCurrentPlayerId(): string {
    return this.state.order[this.state.index];
  }

  getState(): TurnState {
    return this.state;
  }
}
