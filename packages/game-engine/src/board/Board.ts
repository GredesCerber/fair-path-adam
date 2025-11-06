import type { BoardState, BoardTile } from '@fairpath/shared/types/game';
import type { PlayerState } from '@fairpath/shared/types/entities';

export class Board {
  private state: BoardState;

  constructor(tiles: BoardTile[]) {
    if (!tiles.length) {
      throw new Error('Board requires at least one tile.');
    }

    this.state = { tiles };
  }

  getState(): BoardState {
    return this.state;
  }

  movePlayer(player: PlayerState, steps: number): PlayerState {
    const tileCount = this.state.tiles.length;
    const nextPosition = (player.position + steps) % tileCount;

    return {
      ...player,
      position: nextPosition,
    };
  }

  getTileByIndex(index: number): BoardTile {
    const tile = this.state.tiles[index % this.state.tiles.length];

    if (!tile) {
      throw new Error(`Tile not found for index ${index}`);
    }

    return tile;
  }
}
