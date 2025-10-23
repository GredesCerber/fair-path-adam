import type { DiceState } from '@fairpath/shared/types/game';

export class Dice {
  private state: DiceState;

  constructor(sides = 6) {
    this.state = {
      sides,
      lastRoll: null
    };
  }

  roll(): number {
    const value = Math.floor(Math.random() * this.state.sides) + 1;
    this.state.lastRoll = value;
    return value;
  }

  getState(): DiceState {
    return this.state;
  }
}
