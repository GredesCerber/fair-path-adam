import type { BoardState } from '@fairpath/shared/types/game';
import type { PlayerState } from '@fairpath/shared/types/entities';
import { BoardTile as UITile } from '@fairpath/ui';
import { PlayerToken } from './PlayerToken';

export interface BoardProps {
  board: BoardState;
  players: PlayerState[];
  tokensComponent?: typeof PlayerToken;
}

export const Board = ({
  board,
  players,
  tokensComponent: Token = PlayerToken,
}: BoardProps) => {
  return (
    <section className="grid grid-cols-4 gap-3">
      {board.tiles.map((tile) => {
        const occupyingPlayers = players.filter(
          (player) => player.position === tile.index,
        );
        return (
          <UITile key={tile.id} label={tile.label} type={tile.type}>
            <div className="flex flex-wrap gap-1">
              {occupyingPlayers.map((player) => (
                <Token key={player.id} player={player} />
              ))}
            </div>
          </UITile>
        );
      })}
    </section>
  );
};
