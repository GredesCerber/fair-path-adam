import { useEffect, useState } from 'react';
import { useTranslation } from 'next-i18next';
import { serverSideTranslations } from 'next-i18next/serverSideTranslations';
import type { GetServerSideProps } from 'next';
import Head from 'next/head';
import { useRouter } from 'next/router';
import { ResponsiveLayout } from '../../components/layout';
import { Card, CardContent, CardHeader, CardTitle, Button, Spinner, Badge, Avatar, Input } from '../../components/ui';
import { useRoomState } from '../../lib/useRoomState';
import { useGameFlow } from '../../lib/useGameFlow';
import { getUserId } from '../../lib/identity';
import { AnswerStage, ReviewStage, ResultsStage, FinalStage } from '../../components/game-flow';

const round1 = (value: number) => Math.round(value * 10) / 10;

function Waiting({ text }: { text: string }) {
  return (
    <Card className="max-w-md mx-auto">
      <CardContent className="py-12 text-center">
        <Spinner size="lg" />
        <p className="mt-4 text-secondary">{text}</p>
      </CardContent>
    </Card>
  );
}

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
  
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    getUserId()
      .then(setCurrentUserId)
      .catch(() => setCurrentUserId(null));
  }, []);

  // Drives the countdowns.
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(timer);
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
    flow,
    error: gameError,
    submitAnswer,
    submitRating,
    nextRound,
  } = useGameFlow(typeof roomId === 'string' ? roomId : null);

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
  const me = players.find((player) => player.userId === currentUserId);
  const isInGame = roomState.room.status === 'IN_PROGRESS';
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

    const nameOf = (playerId: string) =>
      flow?.scoreboard.find((entry) => entry.playerId === playerId)
        ?.displayName ??
      players.find((player) => player.id === playerId)?.displayName ??
      'Player';
    const virtues = (entry: {
      honestyTotal: number;
      justiceTotal: number;
      responsibilityTotal: number;
    }) => ({
      honesty: round1(entry.honestyTotal),
      justice: round1(entry.justiceTotal),
      responsibility: round1(entry.responsibilityTotal),
    });
    const secondsLeft = (deadline?: string) =>
      deadline
        ? Math.max(0, Math.ceil((Date.parse(deadline) - now) / 1000))
        : 0;

    if (flow?.finalResults) {
      const ranking = flow.finalResults.scoreboard.map((entry, index) => ({
        playerId: entry.playerId,
        playerName: nameOf(entry.playerId),
        rank: index + 1,
        totalScore: round1(entry.totalPoints),
        virtueScores: virtues(entry),
      }));
      const minutes = Math.floor(
        (Date.parse(flow.updatedAt) - Date.parse(flow.startedAt)) / 1000,
      );
      return (
        <FinalStage
          winner={ranking[0]}
          allPlayers={ranking}
          currentUserId={me?.id}
          gameStats={{
            totalRounds: flow.finalResults.rounds.length,
            totalQuestions: flow.finalResults.rounds.reduce(
              (sum, round) => sum + round.assignments.length,
              0,
            ),
            duration: `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, '0')}`,
          }}
          onPlayAgain={() => router.push('/rooms/create')}
          onReturnToLobby={() => router.push('/rooms')}
        />
      );
    }

    const round = flow?.currentRound;
    if (!flow || !round) {
      return <Waiting text={t('common.loading')} />;
    }
    const totalRounds = flow.config.totalRounds;

    if (round.phase === 'answer') {
      const mine = round.assignments.find((item) => item.playerId === me?.id);
      if (!me || !mine) {
        return <Waiting text={t('game.inProgress')} />;
      }
      return (
        <AnswerStage
          key={round.roundNumber}
          question={mine.card.description}
          category={mine.card.title}
          timeRemaining={secondsLeft(round.answerDeadline)}
          totalTime={flow.config.answerDurationSec}
          currentRound={round.roundNumber}
          totalRounds={totalRounds}
          hasSubmitted={round.answers.some((item) => item.playerId === me.id)}
          onSubmit={(text) => submitAnswer(me.id, text)}
        />
      );
    }

    if (round.phase === 'review') {
      const pending = round.reviewAssignments.filter(
        (item) =>
          item.reviewerId === me?.id &&
          !round.ratings.some(
            (rating) =>
              rating.reviewerId === item.reviewerId &&
              rating.answerId === item.answerId,
          ),
      );
      const items = pending.flatMap((item) => {
        const answer = round.answers.find((a) => a.id === item.answerId);
        const card = round.assignments.find(
          (a) => a.card.id === item.cardId,
        )?.card;
        if (!answer || !card) return [];
        return [
          {
            answerId: answer.id,
            playerName: nameOf(answer.playerId),
            answer: answer.text,
            question: card.description,
            max: {
              honesty: card.honesty,
              justice: card.justice,
              responsibility: card.responsibility,
            },
          },
        ];
      });
      if (!me || items.length === 0) {
        return <Waiting text={t('game.waitingForRatings')} />;
      }
      return (
        <ReviewStage
          key={round.roundNumber}
          answers={items}
          timeRemaining={secondsLeft(round.reviewDeadline)}
          totalTime={flow.config.reviewDurationSec}
          currentRound={round.roundNumber}
          totalRounds={totalRounds}
          onSubmitRatings={(ratings) => {
            for (const item of items) {
              submitRating(
                me.id,
                item.answerId,
                ratings[item.answerId] ?? {
                  honesty: 0,
                  justice: 0,
                  responsibility: 0,
                },
              );
            }
          }}
        />
      );
    }

    const results = [...round.scores]
      .sort((a, b) => b.totalPoints - a.totalPoints)
      .map((score, index) => ({
        playerId: score.playerId,
        playerName: nameOf(score.playerId),
        rank: index + 1,
        score: round1(score.totalPoints),
        virtueScores: {
          honesty: round1(score.honestyScore),
          justice: round1(score.justiceScore),
          responsibility: round1(score.responsibilityScore),
        },
      }));
    return (
      <ResultsStage
        results={results}
        roundNumber={round.roundNumber}
        totalRounds={totalRounds}
        currentUserId={me?.id}
        isHost={Boolean(isHost)}
        onContinue={nextRound}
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
              {isInGame && flow?.currentRound && (
                <p className="text-secondary mt-1">
                  {t('game.round')} {flow.currentRound.roundNumber} /{' '}
                  {flow.config.totalRounds}
                </p>
              )}
            </div>
            <Button variant="outline" onClick={handleLeave}>
              {t('rooms.leave')}
            </Button>
          </div>

          {gameError && (
            <p role="alert" className="mb-4 text-red-500">
              {gameError}
            </p>
          )}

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
