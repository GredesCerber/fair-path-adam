import React from 'react';
import { Badge, Avatar } from '../ui';

export interface PlayerScore {
  playerId: string;
  playerName: string;
  totalScore: number;
  virtueScores: {
    honesty: number;
    wisdom: number;
    courage: number;
    justice: number;
  };
  rank?: number;
}

export interface ScoreboardProps {
  players: PlayerScore[];
  highlightPlayerId?: string;
  compact?: boolean;
}

export const Scoreboard: React.FC<ScoreboardProps> = ({
  players,
  highlightPlayerId,
  compact = false,
}) => {
  const sortedPlayers = [...players].sort((a, b) => b.totalScore - a.totalScore);

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden">
      {/* Header */}
      <div className="bg-gradient-to-r from-purple-500 to-pink-500 text-white p-4">
        <h3 className="text-xl font-bold">🏆 Таблица лидеров</h3>
      </div>

      {/* Players List */}
      <div className="divide-y divide-gray-200 dark:divide-gray-700">
        {sortedPlayers.map((player, index) => {
          const isHighlighted = player.playerId === highlightPlayerId;
          return (
            <div
              key={player.playerId}
              className={`p-4 ${
                isHighlighted
                  ? 'bg-blue-50 dark:bg-blue-900/20'
                  : 'hover:bg-gray-50 dark:hover:bg-gray-700/50'
              } transition-colors`}
            >
              <div className="flex items-center gap-4">
                {/* Rank */}
                <div className="flex-shrink-0 w-8 text-center">
                  {index === 0 ? (
                    <span className="text-2xl">🥇</span>
                  ) : index === 1 ? (
                    <span className="text-2xl">🥈</span>
                  ) : index === 2 ? (
                    <span className="text-2xl">🥉</span>
                  ) : (
                    <span className="text-lg font-semibold text-gray-500">
                      {index + 1}
                    </span>
                  )}
                </div>

                {/* Avatar */}
                <Avatar
                  name={player.playerName}
                  size="md"
                  status={isHighlighted ? 'online' : undefined}
                />

                {/* Player Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <p className="font-semibold text-gray-900 dark:text-white truncate">
                      {player.playerName}
                    </p>
                    {isHighlighted && (
                      <Badge variant="primary" size="sm">
                        Вы
                      </Badge>
                    )}
                  </div>

                  {/* Virtue Scores */}
                  {!compact && (
                    <div className="flex gap-2 flex-wrap">
                      <Badge variant="blue" size="sm">
                        Ч: {player.virtueScores.honesty}
                      </Badge>
                      <Badge variant="purple" size="sm">
                        М: {player.virtueScores.wisdom}
                      </Badge>
                      <Badge variant="red" size="sm">
                        См: {player.virtueScores.courage}
                      </Badge>
                      <Badge variant="green" size="sm">
                        Сп: {player.virtueScores.justice}
                      </Badge>
                    </div>
                  )}
                </div>

                {/* Total Score */}
                <div className="flex-shrink-0 text-right">
                  <div className="text-2xl font-bold text-purple-600 dark:text-purple-400">
                    {player.totalScore}
                  </div>
                  <div className="text-xs text-gray-500 dark:text-gray-400">
                    очков
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
