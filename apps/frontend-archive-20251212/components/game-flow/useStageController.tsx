import { useMemo } from 'react';
import type { ReactNode } from 'react';
import type { GameFlowPhase, GameFlowState } from '@fairpath/shared';

import { IdleStage, type IdleStageProps } from './stages/IdleStage';
import { AnswerStage, type AnswerStageProps } from './stages/AnswerStage';
import { ReviewStage, type ReviewStageProps } from './stages/ReviewStage';
import { ResultsStage, type ResultsStageProps } from './stages/ResultsStage';
import { AppealStage, type AppealStageProps } from './stages/AppealStage';
import { FinalStage, type FinalStageProps } from './stages/FinalStage';

interface StageControllerFallback {
  loading: ReactNode;
  placeholder: ReactNode;
}

export interface StageControllerParams {
  phase: GameFlowPhase;
  state: GameFlowState | null;
  loading: boolean;
  idle: IdleStageProps;
  answer: AnswerStageProps;
  review: ReviewStageProps;
  results: ResultsStageProps;
  appeal: AppealStageProps;
  final: FinalStageProps;
  fallback: StageControllerFallback;
}

export function useStageController({
  phase,
  state,
  loading,
  idle,
  answer,
  review,
  results,
  appeal,
  final,
  fallback: { loading: loadingFallback, placeholder },
}: StageControllerParams): ReactNode {
  return useMemo(() => {
    if (!state) {
      return loading ? loadingFallback : placeholder;
    }

    switch (phase) {
      case 'idle':
        return <IdleStage {...idle} />;
      case 'answerPhase':
        return <AnswerStage {...answer} />;
      case 'reviewPhase':
        return <ReviewStage {...review} />;
      case 'resultsPhase':
        return <ResultsStage {...results} />;
      case 'appealPhase':
        return <AppealStage {...appeal} />;
      case 'finalPhase':
        return <FinalStage {...final} />;
      default:
        return placeholder;
    }
  }, [
    appeal,
    answer,
    final,
    idle,
    loading,
    loadingFallback,
    phase,
    placeholder,
    review,
    results,
    state,
  ]);
}
