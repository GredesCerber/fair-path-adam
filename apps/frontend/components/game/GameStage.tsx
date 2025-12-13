import React from 'react';
import { Card } from '../ui';

export interface GameStageProps {
  stage: 'idle' | 'answer' | 'review' | 'results' | 'appeal' | 'final';
  timeRemaining?: number;
  currentRound?: number;
  totalRounds?: number;
  children?: React.ReactNode;
}

export const GameStage: React.FC<GameStageProps> = ({
  stage,
  timeRemaining,
  currentRound,
  totalRounds,
  children,
}) => {
  const getStageTitle = () => {
    switch (stage) {
      case 'answer':
        return 'Ответ на вопрос';
      case 'review':
        return 'Оценка ответов';
      case 'results':
        return 'Результаты раунда';
      case 'appeal':
        return 'Апелляции';
      case 'final':
        return 'Финальные результаты';
      default:
        return 'Ожидание';
    }
  };

  const getStageColor = () => {
    switch (stage) {
      case 'answer':
        return 'bg-blue-500';
      case 'review':
        return 'bg-purple-500';
      case 'results':
        return 'bg-green-500';
      case 'appeal':
        return 'bg-yellow-500';
      case 'final':
        return 'bg-indigo-500';
      default:
        return 'bg-gray-500';
    }
  };

  return (
    <div className="w-full h-full flex flex-col">
      {/* Stage Header */}
      <div className={`${getStageColor()} text-white p-4 rounded-t-lg`}>
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold">{getStageTitle()}</h2>
            {currentRound && totalRounds && (
              <p className="text-sm opacity-90">
                Раунд {currentRound} из {totalRounds}
              </p>
            )}
          </div>
          {timeRemaining !== undefined && (
            <div className="text-right">
              <div className="text-3xl font-mono font-bold">
                {Math.floor(timeRemaining / 60)}:
                {String(timeRemaining % 60).padStart(2, '0')}
              </div>
              <p className="text-xs opacity-90">Осталось времени</p>
            </div>
          )}
        </div>
      </div>

      {/* Stage Content */}
      <Card className="flex-1 rounded-t-none">
        <div className="p-6">{children}</div>
      </Card>
    </div>
  );
};
