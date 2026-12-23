import { useTranslation } from 'next-i18next/pages';
import { CheckCircleIcon, EllipsisHorizontalCircleIcon } from '@heroicons/react/24/outline';
import { Card } from '../ui';

export function WhoIsReady({
  stage,
  players,
}: {
  stage: 'answer' | 'review';
  players: { id: string; name: string; done: boolean }[];
}) {
  const { t } = useTranslation('common');
  const words =
    stage === 'answer' ? ['answered', 'answering'] : ['rated', 'rating'];

  return (
    <Card>
      <h3 className="mb-3 font-semibold">{t('game.whoTitle')}</h3>
      <ul aria-live="polite" className="grid gap-2 sm:grid-cols-2">
        {players.map((player) => {
          const Icon = player.done ? CheckCircleIcon : EllipsisHorizontalCircleIcon;
          return (
            <li key={player.id} aria-atomic="true" className="flex items-center gap-2 text-sm">
              <Icon
                aria-hidden
                className={`h-5 w-5 shrink-0 ${player.done ? 'text-success' : 'text-secondary'}`}
              />
              <span className="min-w-0 truncate font-medium">{player.name}</span>
              <span className="text-secondary">
                {t(`game.who.${words[player.done ? 0 : 1]}`)}
              </span>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
