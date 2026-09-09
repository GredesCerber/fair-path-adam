import React from 'react';
import { Card, CardContent, CardHeader, CardTitle, Button, Badge, Avatar } from '../../ui';

export interface GameWinner {
  playerId: string;
  playerName: string;
  avatarUrl?: string;
  totalScore: number;
  virtueScores: {
    honesty: number;
    wisdom: number;
    courage: number;
    justice: number;
  };
}

export interface FinalPlayer {
  playerId: string;
  playerName: string;
  avatarUrl?: string;
  rank: number;
  totalScore: number;
  virtueScores: {
    honesty: number;
    wisdom: number;
    courage: number;
    justice: number;
  };
}

export interface GameStats {
  totalRounds: number;
  totalQuestions: number;
  totalAppeals: number;
  duration: string;
}

export interface FinalStageProps {
  /** The game winner */
  winner: GameWinner;
  /** All players sorted by rank */
  allPlayers: FinalPlayer[];
  /** Game statistics */
  gameStats: GameStats;
  /** Callback to start a new game */
  onPlayAgain?: () => void;
  /** Callback to return to lobby */
  onReturnToLobby?: () => void;
  /** Current user's player ID */
  currentUserId?: string;
}

const virtueConfig = [
  { id: 'honesty', name: 'Честность', color: 'blue', emoji: '💎' },
  { id: 'wisdom', name: 'Мудрость', color: 'purple', emoji: '🧠' },
  { id: 'courage', name: 'Смелость', color: 'red', emoji: '🦁' },
  { id: 'justice', name: 'Справедливость', color: 'green', emoji: '⚖️' },
] as const;

export function FinalStage({
  winner,
  allPlayers,
  gameStats,
  onPlayAgain,
  onReturnToLobby,
  currentUserId,
}: FinalStageProps) {
  const sortedPlayers = [...allPlayers].sort((a, b) => a.rank - b.rank);
  const isWinner = winner.playerId === currentUserId;

  return (
    <div className="space-y-8 py-8">
      {/* Winner Celebration */}
      <div className="text-center">
        <div className="inline-flex items-center justify-center w-32 h-32 bg-gradient-to-br from-yellow-400 to-yellow-600 rounded-full mb-6 shadow-2xl animate-pulse">
          <span className="text-6xl">👑</span>
        </div>
        
        <h1 className="text-4xl md:text-5xl font-bold text-foreground mb-4">
          {isWinner ? '🎉 Поздравляем! Вы победили!' : 'Игра окончена!'}
        </h1>
        
        <div className="flex items-center justify-center gap-4 mb-6">
          <Avatar name={winner.playerName} size="xl" />
          <div className="text-left">
            <h2 className="text-3xl font-bold text-primary">{winner.playerName}</h2>
            <p className="text-xl text-secondary">{winner.totalScore} очков</p>
          </div>
        </div>

        {/* Winner's Virtues */}
        <div className="flex flex-wrap justify-center gap-3">
          {virtueConfig.map(virtue => (
            <Badge key={virtue.id} size="lg" variant="secondary">
              {virtue.emoji} {virtue.name}: {winner.virtueScores[virtue.id as keyof typeof winner.virtueScores]}
            </Badge>
          ))}
        </div>
      </div>

      {/* Game Stats */}
      <Card className="max-w-2xl mx-auto">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <span className="text-2xl">📈</span>
            <span>Статистика игры</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center p-4 bg-muted rounded-lg">
              <div className="text-3xl font-bold text-primary">{gameStats.totalRounds}</div>
              <div className="text-sm text-secondary">Раундов</div>
            </div>
            <div className="text-center p-4 bg-muted rounded-lg">
              <div className="text-3xl font-bold text-primary">{gameStats.totalQuestions}</div>
              <div className="text-sm text-secondary">Вопросов</div>
            </div>
            <div className="text-center p-4 bg-muted rounded-lg">
              <div className="text-3xl font-bold text-primary">{gameStats.totalAppeals}</div>
              <div className="text-sm text-secondary">Апелляций</div>
            </div>
            <div className="text-center p-4 bg-muted rounded-lg">
              <div className="text-3xl font-bold text-primary">{gameStats.duration}</div>
              <div className="text-sm text-secondary">Длительность</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Final Leaderboard */}
      <Card className="max-w-3xl mx-auto">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <span className="text-2xl">🏆</span>
            <span>Итоговая таблица</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {sortedPlayers.map((player) => {
              const isCurrentUser = player.playerId === currentUserId;
              
              return (
                <div
                  key={player.playerId}
                  className={`flex items-center gap-4 p-4 rounded-lg transition-colors ${
                    isCurrentUser
                      ? 'bg-primary/10 border-2 border-primary'
                      : player.rank <= 3
                        ? 'bg-yellow-50 dark:bg-yellow-900/20'
                        : 'bg-muted'
                  }`}
                >
                  {/* Rank */}
                  <div className={`w-12 h-12 flex items-center justify-center rounded-full font-bold text-xl ${
                    player.rank === 1 ? 'bg-yellow-400 text-yellow-900' :
                    player.rank === 2 ? 'bg-gray-300 text-gray-900' :
                    player.rank === 3 ? 'bg-amber-600 text-white' :
                    'bg-muted text-muted-foreground'
                  }`}>
                    {player.rank === 1 ? '🥇' :
                     player.rank === 2 ? '🥈' :
                     player.rank === 3 ? '🥉' : player.rank}
                  </div>

                  {/* Player Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <Avatar name={player.playerName} size="sm" />
                      <span className="font-medium truncate">{player.playerName}</span>
                      {isCurrentUser && (
                        <Badge size="sm" variant="info">Вы</Badge>
                      )}
                    </div>
                  </div>

                  {/* Total Score */}
                  <div className="text-right">
                    <div className="font-bold text-xl">{player.totalScore}</div>
                    <div className="text-xs text-secondary">очков</div>
                  </div>

                  {/* Virtue Totals */}
                  <div className="hidden lg:flex gap-2">
                    {virtueConfig.map(virtue => (
                      <div
                        key={virtue.id}
                        className="text-center px-2"
                        title={virtue.name}
                      >
                        <div className="text-lg">{virtue.emoji}</div>
                        <div className="text-sm font-medium">
                          {player.virtueScores[virtue.id as keyof typeof player.virtueScores]}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Action Buttons */}
      <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
        {onPlayAgain && (
          <Button onClick={onPlayAgain} size="lg" variant="primary">
            🎮 Играть снова
          </Button>
        )}
        {onReturnToLobby && (
          <Button onClick={onReturnToLobby} size="lg" variant="secondary">
            🏠 Вернуться в лобби
          </Button>
        )}
      </div>
    </div>
  );
}

export default FinalStage;
