import { useEffect, useState } from 'react';
import { useTranslation } from 'next-i18next';
import { serverSideTranslations } from 'next-i18next/serverSideTranslations';
import type { GetServerSideProps } from 'next';
import Head from 'next/head';
import { useRouter } from 'next/router';
import { ResponsiveLayout } from '../../components/layout';
import { Card, CardContent, CardHeader, CardTitle, Button, Spinner, Badge, Avatar } from '../../components/ui';
import { useRoomState } from '../../lib/useRoomState';
import { useGameSession } from '../../lib/useGameSession';
import { AnswerStage, ReviewStage, ResultsStage, AppealStage, FinalStage, Scoreboard } from '../../components/game';

export default function GameRoomPage() {
  const { t } = useTranslation('common');
  const router = useRouter();
  const { roomId } = router.query;
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  
  useEffect(() => {
    // Get current user ID from localStorage
    const userId = localStorage.getItem('userId');
    setCurrentUserId(userId);
  }, []);
  
  const {
    state: roomState,
    loading: roomLoading,
    error: roomError,
    leaveRoom,
    startGame,
  } = useRoomState(typeof roomId === 'string' ? roomId : null);

  const {
    state: gameState,
    loading: gameLoading,
    error: gameError,
  } = useGameSession(typeof roomId === 'string' ? roomId : null);

  const handleLeave = () => {
    leaveRoom();
    router.push('/rooms');
  };

  const handleStart = async () => {
    const result = await startGame();
    if (!result.ok) {
      alert(result.error || 'Failed to start game');
    }
  };

  if (roomLoading) {
    return (
      <ResponsiveLayout>
        <div className="flex items-center justify-center min-h-screen">
          <Spinner size="lg" />
        </div>
      </ResponsiveLayout>
    );
  }

  if (roomError || !roomState) {
    return (
      <ResponsiveLayout>
        <div className="container mx-auto px-4 py-16 max-w-md text-center">
          <Card>
            <CardContent className="py-8">
              <p className="text-red-500 mb-4">{roomError || t('rooms.errors.notFound')}</p>
              <Button onClick={() => router.push('/rooms')}>{t('common.back')}</Button>
            </CardContent>
          </Card>
        </div>
      </ResponsiveLayout>
    );
  }

  const isHost = currentUserId && roomState.room.hostId === currentUserId;
  const players = roomState.room.players || [];
  const isInGame = roomState.room.status === 'IN_PROGRESS' && gameState;
  const isFinished = roomState.room.status === 'FINISHED';

  // Render game stage based on room/game phase
  const renderGameContent = () => {
    if (!isInGame && !isFinished) {
      // Show lobby
      return (
        <div className="grid lg:grid-cols-3 gap-6">
          {/* Players List */}
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>
                {t('rooms.players')} ({players.length}/{roomState.room.config?.maxPlayers || 8})
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {players.map((player) => (
                  <div
                    key={player.id}
                    className="flex items-center gap-3 p-3 rounded-lg bg-muted"
                  >
                    <Avatar
                      name={player.displayName || 'P'}
                      size="md"
                      status={player.status === 'ACTIVE' ? 'online' : 'offline'}
                    />
                    <div className="flex-1">
                      <p className="font-medium">{player.displayName || 'Player'}</p>
                      {player.isHost && (
                        <Badge size="sm" variant="info">
                          {t('rooms.host')}
                        </Badge>
                      )}
                    </div>
                    {player.role === 'BOT' && (
                      <Badge size="sm" variant="default">
                        BOT
                      </Badge>
                    )}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Room Info & Controls */}
          <div className="space-y-4">
            {/* Room Settings */}
            <Card>
              <CardHeader>
                <CardTitle>{t('rooms.settings')}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-secondary">{t('rooms.form.roundLimit')}:</span>
                  <span className="font-medium">{roomState.room.config?.roundLimit || 5}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-secondary">{t('rooms.form.maxPlayers')}:</span>
                  <span className="font-medium">{roomState.room.config?.maxPlayers || 8}</span>
                </div>
                {roomState.room.isPrivate && (
                  <div className="flex justify-between">
                    <span className="text-secondary">{t('rooms.visibility')}:</span>
                    <Badge size="sm">{t('rooms.private')}</Badge>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Game Controls */}
            {roomState.room.status === 'LOBBY' && isHost && (
              <Card>
                <CardContent className="pt-6">
                  <Button
                    fullWidth
                    size="lg"
                    onClick={handleStart}
                    disabled={players.length < 2}
                  >
                    {t('rooms.startGame')}
                  </Button>
                  {players.length < 2 && (
                    <p className="text-xs text-secondary text-center mt-2">
                      {t('rooms.needMorePlayers')}
                    </p>
                  )}
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      );
    }

    if (isFinished) {
      // Show final results
      const winner = players[0]; // First player is winner
      const allPlayers = players.map((p, idx) => ({
        id: p.id,
        name: p.displayName || 'Player',
        rank: idx + 1,
        score: Math.max(0, 1000 - idx * 100),
        honesty: Math.max(0, 25 - idx * 2),
        wisdom: Math.max(0, 25 - idx * 2),
        courage: Math.max(0, 25 - idx * 2),
        justice: Math.max(0, 25 - idx * 2),
      }));

      return (
        <FinalStage
          winner={{
            name: winner?.displayName || 'Winner',
            score: 1000,
            achievements: [
              'Мастер честности',
              'Мудрый советник',
              'Храбрый воин',
            ],
          }}
          rankings={allPlayers}
          stats={{
            totalRounds: roomState.room.config?.roundLimit || 5,
            questionsAnswered: (roomState.room.config?.roundLimit || 5) * players.length,
            appealsSubmitted: 0,
            duration: '30:00',
          }}
          onPlayAgain={() => router.push('/rooms/create')}
          onReturnToLobby={() => router.push('/rooms')}
        />
      );
    }

    // Game in progress - show based on lifecycle state
    const lifecycleState = gameState?.lifecycle?.state || 'QUESTION_ANSWERING';

    switch (lifecycleState) {
      case 'QUESTION_ANSWERING':
        return (
          <AnswerStage
            question="Ваш коллега нашёл ошибку в вашем коде за день до релиза. Что вы сделаете?"
            timeRemaining={45}
            totalTime={60}
            onSubmit={(answer) => console.log('Submitted answer:', answer)}
          />
        );

      case 'PEER_REVIEW':
        const playerAnswers = players.slice(0, 3).map((p, idx) => ({
          playerId: p.id,
          playerName: p.displayName || 'Player',
          answer: `Ответ игрока ${idx + 1}`,
          virtueScores: {
            honesty: 0,
            wisdom: 0,
            courage: 0,
            justice: 0,
          },
        }));

        return (
          <ReviewStage
            answers={playerAnswers}
            onSubmit={(scores) => console.log('Submitted scores:', scores)}
            timeRemaining={90}
            totalTime={120}
          />
        );

      case 'RESULTS':
        const roundRankings = players.slice(0, 5).map((p, idx) => ({
          id: p.id,
          name: p.displayName || 'Player',
          rank: idx + 1,
          score: Math.max(0, 100 - idx * 15),
          honesty: Math.max(0, 10 - idx),
          wisdom: Math.max(0, 10 - idx),
          courage: Math.max(0, 10 - idx),
          justice: Math.max(0, 10 - idx),
        }));

        return (
          <ResultsStage
            rankings={roundRankings}
            currentRound={gameState?.turn?.round || 1}
            totalRounds={roomState.room.config?.roundLimit || 5}
            onContinue={() => console.log('Continue to next round')}
          />
        );

      case 'APPEALS':
        const appeals = [
          {
            id: '1',
            submittedBy: players[1]?.displayName || 'Player 2',
            targetPlayer: players[0]?.displayName || 'Player 1',
            reason: 'Несправедливая оценка',
            status: 'PENDING' as const,
            votesFor: 2,
            votesAgainst: 1,
            submittedAt: new Date().toISOString(),
          },
        ];

        return (
          <AppealStage
            appeals={appeals}
            onSubmitAppeal={(data) => console.log('Submit appeal:', data)}
            onVote={(appealId, vote) => console.log('Vote:', appealId, vote)}
            players={players.map(p => ({ id: p.id, name: p.displayName || 'Player' }))}
            currentUserId={currentUserId || ''}
          />
        );

      default:
        // Show scoreboard for any other state
        const scoreboardData = players.map((p, idx) => ({
          id: p.id,
          name: p.displayName || 'Player',
          rank: idx + 1,
          score: Math.max(0, 1000 - idx * 100),
          honesty: Math.max(0, 25 - idx * 2),
          wisdom: Math.max(0, 25 - idx * 2),
          courage: Math.max(0, 25 - idx * 2),
          justice: Math.max(0, 25 - idx * 2),
        }));

        return (
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>
                  {t('game.round')} {gameState?.turn?.round || 1} / {roomState.room.config?.roundLimit || 5}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-secondary">
                  {t('game.waiting')}...
                </p>
              </CardContent>
            </Card>
            <Scoreboard players={scoreboardData} />
          </div>
        );
    }
  };

  return (
    <>
      <Head>
        <title>{roomState.room.name} - FairPathAdam</title>
      </Head>

      <ResponsiveLayout>
        <div className="container mx-auto px-4 py-8 max-w-6xl">
          {/* Room Header */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8">
            <div>
              <div className="flex items-center gap-3">
                <h1 className="text-3xl font-bold">{roomState.room.name}</h1>
                <Badge variant={
                  roomState.room.status === 'LOBBY' ? 'info' : 
                  roomState.room.status === 'IN_PROGRESS' ? 'warning' : 
                  'success'
                }>
                  {t(`rooms.status.${roomState.room.status.toLowerCase()}`)}
                </Badge>
              </div>
              {isInGame && gameState && (
                <p className="text-secondary mt-1">
                  {t('game.round')} {gameState.turn?.round || 1} / {roomState.room.config?.roundLimit || 5}
                </p>
              )}
            </div>
            <Button variant="outline" onClick={handleLeave}>
              {t('rooms.leave')}
            </Button>
          </div>

          {/* Game Content */}
          {renderGameContent()}
        </div>
      </ResponsiveLayout>
    </>
  );
}

export const getServerSideProps: GetServerSideProps = async ({ locale }) => {
  return {
    props: {
      ...(await serverSideTranslations(locale ?? 'ru', ['common'])),
    },
  };
};
