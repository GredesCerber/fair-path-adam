import { useTranslation } from 'next-i18next/pages';
import clsx from 'clsx';
import { useFormat } from '../../lib/format';
import { Avatar, Badge } from '../ui';
import { VIRTUES, type VirtueValues } from './virtues';

export interface Standing {
  playerId: string;
  playerName: string;
  score: number;
  virtueScores: VirtueValues;
}

/** Ranked list of players; equal scores share a place. */
export function Standings({
  players,
  currentUserId,
}: {
  players: Standing[];
  currentUserId?: string;
}) {
  const { t } = useTranslation('common');
  const { number, points } = useFormat();

  return (
    <ol className="space-y-2">
      {players.map((player) => {
        const place = 1 + players.filter((other) => other.score > player.score).length;
        const mine = player.playerId === currentUserId;
        return (
          <li
            key={player.playerId}
            className={clsx(
              'rounded-lg border p-3',
              mine ? 'border-primary bg-primary/10' : 'border-border bg-card',
            )}
          >
            <div className="flex items-center gap-3">
              <span
                className={clsx(
                  'flex h-9 w-9 shrink-0 items-center justify-center rounded-full font-bold',
                  place === 1 ? 'bg-warning text-on-primary' : 'bg-muted',
                )}
              >
                <span className="sr-only">{t('game.place')} </span>
                {place}
              </span>
              <Avatar name={player.playerName} size="sm" />
              <span className="min-w-0 flex-1 truncate font-semibold">{player.playerName}</span>
              {mine && <Badge tone="info">{t('common.you')}</Badge>}
              <span className="shrink-0 font-bold">{points(player.score)}</span>
            </div>
            <dl className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-secondary">
              {VIRTUES.map((virtue) => (
                <div key={virtue} className="flex gap-1">
                  <dt>{t(`virtues.${virtue}`)}:</dt>
                  <dd className="font-semibold text-foreground">
                    {number(player.virtueScores[virtue])}
                  </dd>
                </div>
              ))}
            </dl>
          </li>
        );
      })}
    </ol>
  );
}
