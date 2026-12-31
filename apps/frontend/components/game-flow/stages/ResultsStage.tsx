import { useTranslation } from 'next-i18next/pages';
import { Button } from '../../ui';
import { Standings, type Standing } from '../Standings';

export function ResultsStage({
  results,
  isLastRound,
  isHost,
  onContinue,
  currentUserId,
}: {
  results: Standing[];
  isLastRound: boolean;
  isHost: boolean;
  onContinue: () => void;
  currentUserId?: string;
}) {
  const { t } = useTranslation('common');

  return (
    <div className="space-y-4">
      <Standings players={results} currentUserId={currentUserId} />
      <div className="flex justify-center">
        {isHost || isLastRound ? (
          <Button size="lg" onClick={onContinue}>
            {t(isLastRound ? 'game.finish' : 'game.nextRound')}
          </Button>
        ) : (
          <p role="status" className="text-secondary">
            {t('game.waitHost')}
          </p>
        )}
      </div>
    </div>
  );
}
