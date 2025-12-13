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
                <Badge variant={roomState.room.status === 'LOBBY' ? 'info' : 'warning'}>
                  {t(`rooms.status.${roomState.room.status.toLowerCase()}`)}
                </Badge>
              </div>
              <p className="text-secondary mt-1">
                {t('rooms.host')}: Host
              </p>
            </div>
            <Button variant="outline" onClick={handleLeave}>
              {t('rooms.leave')}
            </Button>
          </div>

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
                        fallback={player.displayName || 'P'}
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

              {/* Game State */}
              {roomState.room.status === 'IN_PROGRESS' && gameState && (
                <Card>
                  <CardHeader>
                    <CardTitle>{t('game.inProgress')}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-secondary">
                      {t('game.round')} {gameState.currentRound || 1} / {roomState.room.config?.roundLimit || 5}
                    </p>
                  </CardContent>
                </Card>
              )}
            </div>
          </div>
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
