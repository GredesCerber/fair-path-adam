import type { ReactNode } from 'react';
import { Card } from '@fairpath/ui';

import type { TranslateFn } from '../types';

export interface IdleStageProps {
  progressCard: ReactNode;
  isHost: boolean;
  t: TranslateFn;
}

export function IdleStage({ progressCard, isHost, t }: IdleStageProps) {
  return (
    <div className="space-y-4">
      {progressCard}
      <Card className="border border-slate-800/70 bg-slate-900/70 p-6 text-slate-200">
        <h2 className="text-lg font-semibold text-slate-100">
          {t('gameFlow.waitingTitle')}
        </h2>
        <p className="mt-2 text-sm text-slate-300">
          {isHost ? t('gameFlow.hostHintStart') : t('gameFlow.waitingForHost')}
        </p>
      </Card>
    </div>
  );
}
