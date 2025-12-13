import React from 'react';
import { Card, Badge, Avatar } from '../ui';

export interface ResultsStageProps {
  results: {
    playerId: string;
    playerName: string;
    score: number;
    rank: number;
    virtueScores: {
      honesty: number;
      wisdom: number;
      courage: number;
      justice: number;
    };
  }[];
  roundNumber: number;
  totalRounds: number;
  onContinue?: () => void;
}

export function ResultsStage({ results, roundNumber, totalRounds, onContinue }: ResultsStageProps) {
  const sortedResults = [...results].sort((a, b) => a.rank - b.rank);
  
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="text-center">
        <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
          Результаты раунда {roundNumber}
        </h2>
        <p className="text-gray-600 dark:text-gray-400">
          Раунд {roundNumber} из {totalRounds} завершён
        </p>
      </div>

      {/* Results List */}
      <div className="space-y-3">
        {sortedResults.map((result) => (
          <Card key={result.playerId} className="p-6 hover:shadow-lg transition-shadow">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-4">
                {/* Rank Badge */}
                <div
                  className={`w-12 h-12 flex items-center justify-center rounded-full font-bold text-xl
                    ${result.rank === 1 ? 'bg-yellow-400 text-yellow-900' : ''}
                    ${result.rank === 2 ? 'bg-gray-300 text-gray-900' : ''}
                    ${result.rank === 3 ? 'bg-amber-600 text-white' : ''}
                    ${result.rank > 3 ? 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400' : ''}
                  `}
                >
                  {result.rank}
                </div>

                {/* Player Info */}
                <div>
                  <div className="flex items-center space-x-2 mb-2">
                    <Avatar name={result.playerName} size="sm" />
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                      {result.playerName}
                    </h3>
                  </div>

                  {/* Virtue Scores */}
                  <div className="flex space-x-2">
                    <Badge variant="blue" size="sm">
                      Честность: {result.virtueScores.honesty}
                    </Badge>
                    <Badge variant="purple" size="sm">
                      Мудрость: {result.virtueScores.wisdom}
                    </Badge>
                    <Badge variant="red" size="sm">
                      Смелость: {result.virtueScores.courage}
                    </Badge>
                    <Badge variant="green" size="sm">
                      Справедливость: {result.virtueScores.justice}
                    </Badge>
                  </div>
                </div>
              </div>

              {/* Total Score */}
              <div className="text-right">
                <div className="text-3xl font-bold text-primary">
                  {result.score}
                </div>
                <div className="text-sm text-gray-500 dark:text-gray-400">
                  очков
                </div>
              </div>
            </div>
          </Card>
        ))}
      </div>

      {/* Continue Button */}
      {onContinue && (
        <div className="text-center pt-4">
          <button
            onClick={onContinue}
            className="px-8 py-3 bg-primary text-white rounded-lg font-semibold
                     hover:bg-primary/90 transition-colors shadow-lg"
          >
            {roundNumber < totalRounds ? 'Следующий раунд' : 'Финальные результаты'}
          </button>
        </div>
      )}
    </div>
  );
}
