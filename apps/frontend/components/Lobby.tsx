import type { PlayerState } from '@fairpath/shared/types/entities';
import { useTranslation } from 'next-i18next';
import { Card } from '@fairpath/ui';

export interface LobbyProps {
  players: PlayerState[];
  roomCode: string;
}

export const Lobby = ({ players, roomCode }: LobbyProps) => {
  const { t } = useTranslation('common');

  return (
    <Card data-testid="lobby-screen" title={t('lobby.title', { code: roomCode })}>
      <ul className="space-y-2">
        {players.map((player) => (
          <li className="flex items-center justify-between text-sm" key={player.id}>
            <span>{player.displayName}</span>
            {player.isHost && <span className="text-xs uppercase text-secondary">{t('lobby.hostBadge')}</span>}
          </li>
        ))}
      </ul>
      <p className="mt-4 text-xs text-slate-400">{t('lobby.waiting')}</p>
    </Card>
  );
};
