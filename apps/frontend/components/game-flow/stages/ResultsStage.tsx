import React from 'react';
import { Card, CardContent, CardHeader, CardTitle, Button, Badge, Avatar } from '../../ui';

export interface PlayerResult {
  playerId: string;
  playerName: string;
  avatarUrl?: string;
  rank: number;
  score: number;
  virtueScores: {
    honesty: number;
    wisdom: number;
    courage: number;
    justice: number;
  };
  scoreChange?: number;
}

export interface ResultsStageProps {
  /** Round results */
  results: PlayerResult[];
  /** Current round number */
  roundNumber: number;
  /** Total number of rounds */
  totalRounds: number;
  /** Whether this is the last round */
  isLastRound?: boolean;
  /** Callback to continue to next round or finish */
  onContinue?: () => void;
  /** Whether the current user is host */
  isHost?: boolean;
  /** Current user's player ID */
  currentUserId?: string;
}

const virtueConfig = [
  { id: 'honesty', name: 'Честность', color: 'blue', emoji: '💎' },
  { id: 'wisdom', name: 'Мудрость', color: 'purple', emoji: '🧠' },
  { id: 'courage', name: 'Смелость', color: 'red', emoji: '🦁' },
  { id: 'justice', name: 'Справедливость', color: 'green', emoji: '⚖️' },
] as const;

const getRankEmoji = (rank: number): string => {
  switch (rank) {
    case 1: return '🥇';
    case 2: return '🥈';
    case 3: return '🥉';
    default: return `#${rank}`;
  }
};

const getRankColor = (rank: number): string => {
  switch (rank) {
    case 1: return 'bg-yellow-400 text-yellow-900';
    case 2: return 'bg-gray-300 text-gray-900';
    case 3: return 'bg-amber-600 text-white';
    default: return 'bg-muted text-muted-foreground';
  }
};

export function ResultsStage({
  results,
  roundNumber,
  totalRounds,
  isLastRound = false,
  onContinue,
  isHost = false,
  currentUserId,
}: ResultsStageProps) {
  const sortedResults = [...results].sort((a, b) => a.rank - b.rank);
  const topThree = sortedResults.slice(0, 3);
  const rest = sortedResults.slice(3);

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="text-center">
        <h2 className="text-3xl font-bold text-foreground mb-2">
          Результаты раунда {roundNumber}
        </h2>
        <p className="text-secondary">
          {isLastRound ? 'Финальный раунд!' : `Раунд ${roundNumber} из ${totalRounds}`}
        </p>
      </div>

      {/* Top 3 Podium */}
      <div className="flex items-end justify-center gap-4">
        {/* 2nd Place */}
        {topThree[1] && (
          <div className="flex flex-col items-center">
            <Avatar name={topThree[1].playerName} size="lg" />
            <div className="mt-2 text-center">
              <p className="font-medium truncate max-w-[100px]">{topThree[1].playerName}</p>
              <Badge variant="secondary" className="mt-1">{topThree[1].score} pts</Badge>
            </div>
            <div className={`mt-2 w-20 h-24 ${getRankColor(2)} rounded-t-lg flex items-center justify-center text-4xl`}>
              🥈
            </div>
          </div>
        )}

        {/* 1st Place */}
        {topThree[0] && (
          <div className="flex flex-col items-center">
            <div className="text-4xl animate-bounce">👑</div>
            <Avatar name={topThree[0].playerName} size="xl" />
            <div className="mt-2 text-center">
              <p className="font-bold text-lg truncate max-w-[120px]">{topThree[0].playerName}</p>
              <Badge variant="default" className="mt-1">{topThree[0].score} pts</Badge>
            </div>
            <div className={`mt-2 w-24 h-32 ${getRankColor(1)} rounded-t-lg flex items-center justify-center text-5xl`}>
              🥇
            </div>
          </div>
        )}

        {/* 3rd Place */}
        {topThree[2] && (
          <div className="flex flex-col items-center">
            <Avatar name={topThree[2].playerName} size="lg" />
            <div className="mt-2 text-center">
              <p className="font-medium truncate max-w-[100px]">{topThree[2].playerName}</p>
              <Badge variant="secondary" className="mt-1">{topThree[2].score} pts</Badge>
            </div>
            <div className={`mt-2 w-20 h-16 ${getRankColor(3)} rounded-t-lg flex items-center justify-center text-4xl`}>
              🥉
            </div>
          </div>
        )}
      </div>

      {/* Full Leaderboard */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <span className="text-2xl">📊</span>
            <span>Полная таблица</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {sortedResults.map((result) => {
              const isCurrentUser = result.playerId === currentUserId;
              
              return (
                <div
                  key={result.playerId}
                  className={`flex items-center gap-4 p-4 rounded-lg transition-colors ${
                    isCurrentUser ? 'bg-primary/10 border-2 border-primary' : 'bg-muted'
                  }`}
                >
                  {/* Rank */}
                  <div className={`w-10 h-10 flex items-center justify-center rounded-full font-bold ${getRankColor(result.rank)}`}>
                    {result.rank <= 3 ? getRankEmoji(result.rank) : result.rank}
                  </div>

                  {/* Player Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <Avatar name={result.playerName} size="sm" />
                      <span className="font-medium truncate">{result.playerName}</span>
                      {isCurrentUser && (
                        <Badge size="sm" variant="info">Вы</Badge>
                      )}
                    </div>
                  </div>

                  {/* Score */}
                  <div className="text-right">
                    <div className="font-bold text-lg">{result.score}</div>
                    {result.scoreChange !== undefined && result.scoreChange !== 0 && (
                      <span className={`text-sm ${result.scoreChange > 0 ? 'text-success' : 'text-destructive'}`}>
                        {result.scoreChange > 0 ? '+' : ''}{result.scoreChange}
                      </span>
                    )}
                  </div>

                  {/* Virtue Badges */}
                  <div className="hidden md:flex gap-1">
                    {virtueConfig.map(virtue => (
                      <Badge
                        key={virtue.id}
                        variant="secondary"
                        size="sm"
                        title={virtue.name}
                      >
                        {virtue.emoji} {result.virtueScores[virtue.id as keyof typeof result.virtueScores]}
                      </Badge>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Continue Button */}
      {onContinue && (
        <div className="flex justify-center">
          {isHost ? (
            <Button onClick={onContinue} size="lg">
              {isLastRound ? 'Завершить игру' : 'Следующий раунд →'}
            </Button>
          ) : (
            <p className="text-secondary">
              Ожидание хоста для продолжения...
            </p>
          )}
        </div>
      )}
    </div>
  );
}

export default ResultsStage;
