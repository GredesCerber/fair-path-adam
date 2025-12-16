import { useEffect, useState } from 'react';
import { useTranslation } from 'next-i18next';
import { serverSideTranslations } from 'next-i18next/serverSideTranslations';
import type { GetServerSideProps } from 'next';
import Head from 'next/head';
import { useRouter } from 'next/router';
import { ResponsiveLayout } from '../../components/layout';
import { Card, CardContent, CardHeader, CardTitle, Button, Spinner, Badge, Avatar, Input } from '../../components/ui';
import { useRoomState } from '../../lib/useRoomState';
import { useGameSession } from '../../lib/useGameSession';
import { AnswerStage, ReviewStage, ResultsStage, FinalStage } from '../../components/game-flow';

export default function GameRoomPage() {
  const { t, i18n } = useTranslation('common');
  const router = useRouter();
  const { roomId } = router.query;
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [showSettings, setShowSettings] = useState(false);
  const [localConfig, setLocalConfig] = useState({
    roundLimit: 5,
    maxPlayers: 8,
    turnTimerSec: 120,
    voteTimerSec: 60,
  });
  
  useEffect(() => {
    // Get current user ID from localStorage (fairpath:userId is the socket identity key)
    const userId = localStorage.getItem('fairpath:userId') || localStorage.getItem('userId');
    setCurrentUserId(userId);
  }, []);
  
  const {
    state: roomState,
    loading: roomLoading,
    error: roomError,
    leaveRoom,
    startGame,
    updateConfig,
  } = useRoomState(typeof roomId === 'string' ? roomId : null);

  // Sync local config with room state
  useEffect(() => {
    if (roomState?.room?.config) {
      setLocalConfig({
        roundLimit: roomState.room.config.roundLimit || 5,
        maxPlayers: roomState.room.config.maxPlayers || 8,
        turnTimerSec: roomState.room.config.turnTimerSec || 120,
        voteTimerSec: roomState.room.config.voteTimerSec || 60,
      });
    }
  }, [roomState?.room?.config]);

  const {
    state: gameState,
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
                <div className="flex items-center justify-between">
                  <CardTitle>{t('rooms.settings')}</CardTitle>
                  {isHost && roomState.room.status === 'LOBBY' && (
                    <Button 
                      size="sm" 
                      variant="ghost"
                      onClick={() => setShowSettings(!showSettings)}
                    >
                      ⚙️ {showSettings ? (i18n.language === 'kz' ? 'Жасыру' : 'Скрыть') : (i18n.language === 'kz' ? 'Өзгерту' : 'Изменить')}
                    </Button>
                  )}
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                {showSettings && isHost ? (
                  /* Editable settings for host */
                  <>
                    <div>
                      <label className="text-sm text-secondary">{t('rooms.form.roundLimit')}</label>
                      <Input
                        type="number"
                        min={1}
                        max={20}
                        value={localConfig.roundLimit}
                        onChange={(e) => setLocalConfig({...localConfig, roundLimit: parseInt(e.target.value) || 5})}
                      />
                    </div>
                    <div>
                      <label className="text-sm text-secondary">{t('rooms.form.maxPlayers')}</label>
                      <Input
                        type="number"
                        min={2}
                        max={16}
                        value={localConfig.maxPlayers}
                        onChange={(e) => setLocalConfig({...localConfig, maxPlayers: parseInt(e.target.value) || 8})}
                      />
                    </div>
                    <div>
                      <label className="text-sm text-secondary">
                        {i18n.language === 'kz' ? 'Жауап уақыты (сек)' : 'Время ответа (сек)'}
                      </label>
                      <Input
                        type="number"
                        min={30}
                        max={300}
                        value={localConfig.turnTimerSec}
                        onChange={(e) => setLocalConfig({...localConfig, turnTimerSec: parseInt(e.target.value) || 120})}
                      />
                    </div>
                    <div>
                      <label className="text-sm text-secondary">
                        {i18n.language === 'kz' ? 'Дауыс беру уақыты (сек)' : 'Время голосования (сек)'}
                      </label>
                      <Input
                        type="number"
                        min={30}
                        max={180}
                        value={localConfig.voteTimerSec}
                        onChange={(e) => setLocalConfig({...localConfig, voteTimerSec: parseInt(e.target.value) || 60})}
                      />
                    </div>
                    <Button 
                      fullWidth 
                      variant="secondary"
                      onClick={async () => {
                        await updateConfig(localConfig);
                        setShowSettings(false);
                      }}
                    >
                      {i18n.language === 'kz' ? 'Сақтау' : 'Сохранить настройки'}
                    </Button>
                  </>
                ) : (
                  /* Read-only settings display */
                  <>
                    <div className="flex justify-between text-sm">
                      <span className="text-secondary">{t('rooms.form.roundLimit')}:</span>
                      <span className="font-medium">{roomState.room.config?.roundLimit || 5}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-secondary">{t('rooms.form.maxPlayers')}:</span>
                      <span className="font-medium">{roomState.room.config?.maxPlayers || 8}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-secondary">{i18n.language === 'kz' ? 'Жауап уақыты' : 'Время ответа'}:</span>
                      <span className="font-medium">{roomState.room.config?.turnTimerSec || 120}{i18n.language === 'kz' ? ' сек' : ' сек'}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-secondary">{i18n.language === 'kz' ? 'Дауыс беру' : 'Голосование'}:</span>
                      <span className="font-medium">{roomState.room.config?.voteTimerSec || 60}{i18n.language === 'kz' ? ' сек' : ' сек'}</span>
                    </div>
                    {roomState.room.isPrivate && (
                      <div className="flex justify-between text-sm">
                        <span className="text-secondary">{t('rooms.visibility')}:</span>
                        <Badge size="sm">{t('rooms.private')}</Badge>
                      </div>
                    )}
                  </>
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
      const allPlayersData = players.map((p, idx) => ({
        playerId: p.id,
        playerName: p.displayName || 'Player',
        rank: idx + 1,
        totalScore: Math.max(0, 1000 - idx * 100),
        virtueScores: {
          honesty: Math.max(0, 25 - idx * 2),
          wisdom: Math.max(0, 25 - idx * 2),
          courage: Math.max(0, 25 - idx * 2),
          justice: Math.max(0, 25 - idx * 2),
        },
      }));

      return (
        <FinalStage
          winner={{
            playerId: winner?.id || 'winner',
            playerName: winner?.displayName || 'Winner',
            totalScore: 1000,
            virtueScores: {
              honesty: 25,
              wisdom: 25,
              courage: 25,
              justice: 25,
            },
          }}
          allPlayers={allPlayersData}
          gameStats={{
            totalRounds: roomState.room.config?.roundLimit || 5,
            totalQuestions: (roomState.room.config?.roundLimit || 5) * players.length,
            totalAppeals: 0,
            duration: '30:00',
          }}
          onPlayAgain={() => router.push('/rooms/create')}
          onReturnToLobby={() => router.push('/rooms')}
        />
      );
    }

    // Game in progress - show based on lifecycle state
    // GameLifecycleState: 'LOBBY' | 'RUNNING' | 'REVIEW' | 'PAUSED' | 'FINISHED'
    const lifecycleState = gameState?.lifecycle?.state || 'RUNNING';
    const currentRound = gameState?.turn?.round || 1;
    const totalRounds = roomState.room.config?.roundLimit || 5;

    // Demo: Determine phase based on round progress
    // In production, this would come from round state
    const roundPhase = (() => {
      if (lifecycleState === 'REVIEW') return 'review';
      if (lifecycleState === 'FINISHED') return 'results';
      return 'answer'; // Default to answer phase when RUNNING
    })();

    if (roundPhase === 'answer') {
      return (
        <AnswerStage
          question="Ваш коллега нашёл ошибку в вашем коде за день до релиза. Что вы сделаете?"
          timeRemaining={45}
          currentRound={currentRound}
          totalRounds={totalRounds}
          onSubmit={(answer) => {
            // eslint-disable-next-line no-console
            console.log('Submitted answer:', answer);
          }}
        />
      );
    }

    if (roundPhase === 'review') {
      const playerAnswers = players.slice(0, 3).map((p, idx) => ({
        playerId: p.id,
        playerName: p.displayName || 'Player',
        answer: `Ответ игрока ${idx + 1}`,
      }));

      return (
        <ReviewStage
          answers={playerAnswers}
          onSubmitRatings={(ratings) => {
            // eslint-disable-next-line no-console
            console.log('Submitted ratings:', ratings);
          }}
          timeRemaining={90}
          currentRound={currentRound}
          totalRounds={totalRounds}
        />
      );
    }

    // Default: show results/scoreboard
    const roundResults = players.slice(0, 5).map((p, idx) => ({
      playerId: p.id,
      playerName: p.displayName || 'Player',
      rank: idx + 1,
      score: Math.max(0, 100 - idx * 15),
      virtueScores: {
        honesty: Math.max(0, 10 - idx),
        wisdom: Math.max(0, 10 - idx),
        courage: Math.max(0, 10 - idx),
        justice: Math.max(0, 10 - idx),
      },
    }));

    return (
      <ResultsStage
        results={roundResults}
        roundNumber={currentRound}
        totalRounds={totalRounds}
        onContinue={() => {
          // eslint-disable-next-line no-console
          console.log('Continue to next round');
        }}
      />
    );
  };

  const pageTitle = `${roomState.room.name} - FairPathAdam`;

  return (
    <>
      <Head>
        <title>{pageTitle}</title>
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
