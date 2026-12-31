import { useEffect, useRef } from 'react';
import Link from 'next/link';
import { useTranslation } from 'next-i18next/pages';
import { TrophyIcon } from '@heroicons/react/24/outline';
import { useFormat, clock } from '../../../lib/format';
import { Card, buttonClass } from '../../ui';
import { Standings, type Standing } from '../Standings';

export function FinalStage({
  players,
  rounds,
  answers,
  durationSec,
  currentUserId,
}: {
  players: Standing[];
  rounds: number;
  answers: number;
  durationSec: number;
  currentUserId?: string;
}) {
  const { t } = useTranslation('common');
  const { number, points } = useFormat();
  const title = useRef<HTMLHeadingElement>(null);
  // The button that opened this table is gone; continue from the heading.
  useEffect(() => {
    title.current?.focus({ preventScroll: true });
  }, []);
  const best = Math.max(...players.map((player) => player.score));
  // Nobody wins a game in which nobody scored.
  const winners = players.filter((player) => best > 0 && player.score === best);
  const won = winners.some((player) => player.playerId === currentUserId);
  const stats = [
    ['game.stats.rounds', number(rounds)],
    ['game.stats.answers', number(answers)],
    ['game.stats.duration', clock(durationSec)],
  ];

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div className="text-center">
        <TrophyIcon aria-hidden className="mx-auto h-14 w-14 text-warning" />
        <h2 ref={title} tabIndex={-1} className="text-2xl font-bold sm:text-3xl">
          {t(won ? 'game.youWon' : 'game.gameOver')}
        </h2>
        {winners.length > 0 && (
          <p className="text-lg text-secondary">
            {t('game.winner', { name: winners.map((player) => player.playerName).join(', ') })}
            {' · '}
            {points(best)}
          </p>
        )}
      </div>

      <dl className="grid grid-cols-3 gap-2">
        {stats.map(([key, value]) => (
          <Card key={key} className="flex flex-col-reverse justify-end !p-2 text-center sm:!p-4">
            <dd className="text-2xl font-bold">{value}</dd>
            <dt className="break-words text-xs text-secondary sm:text-sm">{t(key)}</dt>
          </Card>
        ))}
      </dl>

      <h3 className="text-lg font-semibold">{t('game.finalTitle')}</h3>
      <Standings players={players} currentUserId={currentUserId} />

      <div className="flex flex-col justify-center gap-3 sm:flex-row">
        <Link href="/rooms/create" className={buttonClass('primary', 'lg')}>
          {t('game.playAgain')}
        </Link>
        <Link href="/rooms" className={buttonClass('secondary', 'lg')}>
          {t('game.toRooms')}
        </Link>
      </div>
    </div>
  );
}
