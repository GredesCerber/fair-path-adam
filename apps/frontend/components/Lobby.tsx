import type { PlayerState } from '@fairpath/shared/types/entities';
import { Card } from '@fairpath/ui';

export interface LobbyProps {
  players: PlayerState[];
  roomCode: string;
}

export const Lobby = ({ players, roomCode }: LobbyProps) => {
  return (
    <Card data-testid="lobby-screen" title={`Комната ${roomCode}`}>
      <ul className="space-y-2">
        {players.map((player) => (
          <li className="flex items-center justify-between text-sm" key={player.id}>
            <span>{player.displayName}</span>
            {player.isHost && <span className="text-xs uppercase text-secondary">Host</span>}
          </li>
        ))}
      </ul>
      <p className="mt-4 text-xs text-slate-400">Ожидаем подключения второй стороны…</p>
    </Card>
  );
};
