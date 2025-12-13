import React from 'react';
import { Card, Badge, Avatar, Button } from '../ui';

export interface FinalStageProps {
  winner: {
    playerId: string;
    playerName: string;
    totalScore: number;
    virtueScores: {
      honesty: number;
      wisdom: number;
      courage: number;
      justice: number;
    };
  };
  allPlayers: {
    playerId: string;
    playerName: string;
    totalScore: number;
    rank: number;
    virtueScores: {
      honesty: number;
      wisdom: number;
      courage: number;
      justice: number;
    };
  }[];
  gameStats: {
    totalRounds: number;
    totalQuestions: number;
    totalAppeals: number;
    duration: string;
  };
  onPlayAgain?: () => void;
  onReturnToLobby?: () => void;
}

export function FinalStage({
  winner,
  allPlayers,
  gameStats,
  onPlayAgain,
  onReturnToLobby,
}: FinalStageProps) {
  const sortedPlayers = [...allPlayers].sort((a, b) => a.rank - b.rank);
  
  return (
    <div className="space-y-8">
      {/* Winner Celebration */}
      <div className="text-center py-8">
        <div className="inline-flex items-center justify-center w-32 h-32 bg-gradient-to-br from-yellow-400 to-yellow-600 rounded-full mb-6 shadow-2xl animate-pulse-slow">
          <span className="text-6xl">👑</span>
        </div>
        <h1 className="text-4xl md:text-5xl font-bold text-gray-900 dark:text-white mb-3">
          Поздравляем победителя!
        </h1>
        <div className="flex items-center justify-center space-x-4 mb-4">
          <Avatar name={winner.playerName} size="md" />
          <h2 className="text-3xl font-bold text-primary">
            {winner.playerName}
          </h2>
        </div>
        <p className="text-2xl text-gray-600 dark:text-gray-400">
          Итоговый счёт: <span className="font-bold text-primary">{winner.totalScore}</span> очков
        </p>
      </div>

      {/* Winner's Virtues */}
      <Card className="p-6">
        <h3 className="text-2xl font-semibold mb-6 text-gray-900 dark:text-white text-center">
          Достижения победителя
        </h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="text-center p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
            <Badge variant="blue" size="md" className="mb-2">
              {winner.virtueScores.honesty}
            </Badge>
            <p className="text-sm font-medium text-gray-700 dark:text-gray-300">
              Честность
            </p>
          </div>
          <div className="text-center p-4 bg-purple-50 dark:bg-purple-900/20 rounded-lg">
            <Badge variant="purple" size="md" className="mb-2">
              {winner.virtueScores.wisdom}
            </Badge>
            <p className="text-sm font-medium text-gray-700 dark:text-gray-300">
              Мудрость
            </p>
          </div>
          <div className="text-center p-4 bg-red-50 dark:bg-red-900/20 rounded-lg">
            <Badge variant="red" size="md" className="mb-2">
              {winner.virtueScores.courage}
            </Badge>
            <p className="text-sm font-medium text-gray-700 dark:text-gray-300">
              Смелость
            </p>
          </div>
          <div className="text-center p-4 bg-green-50 dark:bg-green-900/20 rounded-lg">
            <Badge variant="green" size="md" className="mb-2">
              {winner.virtueScores.justice}
            </Badge>
            <p className="text-sm font-medium text-gray-700 dark:text-gray-300">
              Справедливость
            </p>
          </div>
        </div>
      </Card>

      {/* Final Rankings */}
      <div>
        <h3 className="text-2xl font-semibold mb-4 text-gray-900 dark:text-white text-center">
          Итоговая таблица
        </h3>
        <div className="space-y-3">
          {sortedPlayers.map((player) => (
            <Card
              key={player.playerId}
              className={`p-6 ${
                player.rank === 1
                  ? 'border-2 border-yellow-400 bg-yellow-50 dark:bg-yellow-900/10'
                  : ''
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4">
                  {/* Rank */}
                  <div
                    className={`w-12 h-12 flex items-center justify-center rounded-full font-bold text-xl
                      ${player.rank === 1 ? 'bg-yellow-400 text-yellow-900' : ''}
                      ${player.rank === 2 ? 'bg-gray-300 text-gray-900' : ''}
                      ${player.rank === 3 ? 'bg-amber-600 text-white' : ''}
                      ${player.rank > 3 ? 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400' : ''}
                    `}
                  >
                    {player.rank}
                  </div>

                  {/* Player Info */}
                  <div>
                    <div className="flex items-center space-x-3 mb-2">
                      <Avatar name={player.playerName} size="sm" />
                      <h4 className="text-lg font-semibold text-gray-900 dark:text-white">
                        {player.playerName}
                      </h4>
                    </div>

                    {/* Virtues */}
                    <div className="flex space-x-2">
                      <Badge variant="blue" size="sm">
                        {player.virtueScores.honesty}
                      </Badge>
                      <Badge variant="purple" size="sm">
                        {player.virtueScores.wisdom}
                      </Badge>
                      <Badge variant="red" size="sm">
                        {player.virtueScores.courage}
                      </Badge>
                      <Badge variant="green" size="sm">
                        {player.virtueScores.justice}
                      </Badge>
                    </div>
                  </div>
                </div>

                {/* Total Score */}
                <div className="text-right">
                  <div className="text-3xl font-bold text-primary">
                    {player.totalScore}
                  </div>
                  <div className="text-sm text-gray-500 dark:text-gray-400">
                    очков
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </div>
      </div>

      {/* Game Statistics */}
      <Card className="p-6">
        <h3 className="text-2xl font-semibold mb-4 text-gray-900 dark:text-white text-center">
          Статистика игры
        </h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="text-center p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
            <div className="text-3xl font-bold text-primary mb-1">
              {gameStats.totalRounds}
            </div>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Раундов
            </p>
          </div>
          <div className="text-center p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
            <div className="text-3xl font-bold text-primary mb-1">
              {gameStats.totalQuestions}
            </div>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Вопросов
            </p>
          </div>
          <div className="text-center p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
            <div className="text-3xl font-bold text-primary mb-1">
              {gameStats.totalAppeals}
            </div>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Апелляций
            </p>
          </div>
          <div className="text-center p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
            <div className="text-3xl font-bold text-primary mb-1">
              {gameStats.duration}
            </div>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Время
            </p>
          </div>
        </div>
      </Card>

      {/* Action Buttons */}
      <div className="flex flex-col md:flex-row items-center justify-center space-y-3 md:space-y-0 md:space-x-4 pt-6">
        {onPlayAgain && (
          <Button
            onClick={onPlayAgain}
            variant="primary"
            size="md"
            className="w-full md:w-auto"
          >
            🎮 Играть снова
          </Button>
        )}
        {onReturnToLobby && (
          <Button
            onClick={onReturnToLobby}
            variant="secondary"
            size="md"
            className="w-full md:w-auto"
          >
            🏠 Вернуться в лобби
          </Button>
        )}
      </div>
    </div>
  );
}
