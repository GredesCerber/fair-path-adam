import React from 'react';
import { Card, CardContent, Spinner } from '../ui';
import {
  AnswerStage,
  ReviewStage,
  ResultsStage,
  FinalStage,
  type AnswerStageProps,
  type ReviewStageProps,
  type ResultsStageProps,
  type FinalStageProps,
} from './stages';

export type GameFlowPhase = 'idle' | 'answer' | 'review' | 'results' | 'appeal' | 'final';

export interface GameFlowViewProps {
  /** Current game phase */
  phase: GameFlowPhase;
  /** Props for answer stage */
  answerProps?: Omit<AnswerStageProps, 'currentRound' | 'totalRounds'>;
  /** Props for review stage */
  reviewProps?: Omit<ReviewStageProps, 'currentRound' | 'totalRounds'>;
  /** Props for results stage */
  resultsProps?: Omit<ResultsStageProps, 'roundNumber' | 'totalRounds'>;
  /** Props for final stage */
  finalProps?: FinalStageProps;
  /** Current round number */
  currentRound: number;
  /** Total number of rounds */
  totalRounds: number;
  /** Loading state */
  isLoading?: boolean;
  /** Error message */
  error?: string | null;
  /** Current user ID */
  currentUserId?: string;
}

export function GameFlowView({
  phase,
  answerProps,
  reviewProps,
  resultsProps,
  finalProps,
  currentRound,
  totalRounds,
  isLoading = false,
  error = null,
  currentUserId,
}: GameFlowViewProps) {
  // Loading state
  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <Spinner size="lg" />
          <p className="mt-4 text-secondary">Загрузка...</p>
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <Card className="max-w-md mx-auto">
        <CardContent className="py-8 text-center">
          <span className="text-4xl mb-4 block">❌</span>
          <h3 className="text-lg font-semibold text-destructive mb-2">Ошибка</h3>
          <p className="text-secondary">{error}</p>
        </CardContent>
      </Card>
    );
  }

  // Render phase-specific content
  switch (phase) {
    case 'answer':
      if (!answerProps) {
        return <IdleState message="Ожидание данных для ответа..." />;
      }
      return (
        <AnswerStage
          {...answerProps}
          currentRound={currentRound}
          totalRounds={totalRounds}
        />
      );

    case 'review':
      if (!reviewProps) {
        return <IdleState message="Ожидание данных для оценки..." />;
      }
      return (
        <ReviewStage
          {...reviewProps}
          currentRound={currentRound}
          totalRounds={totalRounds}
          currentUserId={currentUserId}
        />
      );

    case 'results':
      if (!resultsProps) {
        return <IdleState message="Ожидание результатов..." />;
      }
      return (
        <ResultsStage
          {...resultsProps}
          roundNumber={currentRound}
          totalRounds={totalRounds}
          currentUserId={currentUserId}
        />
      );

    case 'final':
      if (!finalProps) {
        return <IdleState message="Ожидание финальных результатов..." />;
      }
      return (
        <FinalStage
          {...finalProps}
          currentUserId={currentUserId}
        />
      );

    case 'appeal':
      // Appeal stage placeholder - can be implemented later
      return (
        <Card className="max-w-2xl mx-auto">
          <CardContent className="py-8 text-center">
            <span className="text-4xl mb-4 block">⚖️</span>
            <h3 className="text-xl font-semibold mb-2">Этап апелляций</h3>
            <p className="text-secondary">
              Раунд {currentRound} из {totalRounds}
            </p>
            <p className="text-secondary mt-4">
              Апелляции будут доступны в следующей версии
            </p>
          </CardContent>
        </Card>
      );

    case 'idle':
    default:
      return <IdleState message="Ожидание начала игры..." />;
  }
}

interface IdleStateProps {
  message: string;
}

function IdleState({ message }: IdleStateProps) {
  return (
    <Card className="max-w-md mx-auto">
      <CardContent className="py-12 text-center">
        <span className="text-4xl mb-4 block animate-pulse">⏳</span>
        <p className="text-secondary">{message}</p>
      </CardContent>
    </Card>
  );
}

export default GameFlowView;
