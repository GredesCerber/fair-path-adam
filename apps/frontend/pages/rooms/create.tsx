import { useState, useCallback } from 'react';
import { useTranslation } from 'next-i18next';
import { serverSideTranslations } from 'next-i18next/serverSideTranslations';
import type { GetStaticProps } from 'next';
import Head from 'next/head';
import { useRouter } from 'next/router';
import { ResponsiveLayout } from '../../components/layout';
import { Button, Card, CardContent, CardHeader, CardTitle, Input, Slider } from '../../components/ui';
import { getSocket, connectSocket } from '../../lib/socket';

export default function CreateRoomPage() {
  const { t } = useTranslation('common');
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Form state
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [isPrivate, setIsPrivate] = useState(false);
  const [roundLimit, setRoundLimit] = useState(5);
  const [maxPlayers, setMaxPlayers] = useState(6);
  const [botEnabled, setBotEnabled] = useState(false);

  const createRoomViaSocket = useCallback((): Promise<{ ok: boolean; roomId?: string; error?: string }> => {
    return new Promise((resolve) => {
      const socket = getSocket();
      connectSocket();

      // Wait for connection if not connected
      const attemptCreate = () => {
        socket.emit(
          'room:create',
          {
            name,
            config: {
              privacy: isPrivate ? 'PRIVATE' : 'PUBLIC',
              password: isPrivate ? password : undefined,
              roundLimit,
              maxPlayers,
              botEnabled,
              locale: router.locale === 'kz' ? 'kz' : 'ru',
            },
          },
          (ack: { ok: boolean; data?: { room: { id: string } }; error?: { message?: string } } | undefined) => {
            if (ack?.ok && ack.data?.room?.id) {
              resolve({ ok: true, roomId: ack.data.room.id });
            } else {
              resolve({ 
                ok: false, 
                error: ack?.error?.message || 'Failed to create room' 
              });
            }
          }
        );
      };

      if (socket.connected) {
        attemptCreate();
      } else {
        socket.once('connect', attemptCreate);
        // Timeout after 10 seconds
        setTimeout(() => {
          socket.off('connect', attemptCreate);
          resolve({ ok: false, error: 'Connection timeout' });
        }, 10000);
      }
    });
  }, [name, isPrivate, password, roundLimit, maxPlayers, botEnabled, router.locale]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const result = await createRoomViaSocket();
      
      if (!result.ok || !result.roomId) {
        throw new Error(result.error || 'Failed to create room');
      }

      router.push(`/game/${result.roomId}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create room');
      setLoading(false);
    }
  };

  const pageTitle = `${t('rooms.createRoom')} - FairPathAdam`;

  return (
    <>
      <Head>
        <title>{pageTitle}</title>
      </Head>

      <ResponsiveLayout>
        <div className="container mx-auto px-4 py-8 max-w-2xl">
          <Card>
            <CardHeader>
              <CardTitle className="text-2xl">{t('rooms.createRoom')}</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-6">
                {/* Room Name */}
                <Input
                  label={t('rooms.form.name')}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  maxLength={50}
                  placeholder={t('rooms.form.namePlaceholder')}
                />

                {/* Privacy */}
                <div className="space-y-2">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isPrivate}
                      onChange={(e) => setIsPrivate(e.target.checked)}
                      className="w-5 h-5 rounded border-border"
                    />
                    <span className="text-sm font-medium">{t('rooms.form.private')}</span>
                  </label>
                </div>

                {/* Password (if private) */}
                {isPrivate && (
                  <Input
                    label={t('rooms.form.password')}
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required={isPrivate}
                    placeholder={t('rooms.form.passwordPlaceholder')}
                  />
                )}

                {/* Round Limit */}
                <Slider
                  label={t('rooms.form.roundLimit')}
                  min={1}
                  max={10}
                  value={roundLimit}
                  onChange={setRoundLimit}
                  showValue
                />

                {/* Max Players */}
                <Slider
                  label={t('rooms.form.maxPlayers')}
                  min={2}
                  max={8}
                  value={maxPlayers}
                  onChange={setMaxPlayers}
                  showValue
                />

                {/* Bot Mode */}
                <div className="p-4 bg-purple-50 dark:bg-purple-900/20 rounded-lg space-y-3">
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={botEnabled}
                      onChange={(e) => setBotEnabled(e.target.checked)}
                      className="w-5 h-5 rounded border-border accent-purple-600"
                    />
                    <div>
                      <span className="text-sm font-medium flex items-center gap-2">
                        🤖 Играть с ботом (FairBot)
                      </span>
                      <p className="text-xs text-secondary mt-1">
                        Бот автоматически отвечает и оценивает. Подходит для одиночной игры или тренировки.
                      </p>
                    </div>
                  </label>
                </div>

                {/* Error */}
                {error && (
                  <div className="p-4 rounded-lg bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-300 text-sm">
                    {error}
                  </div>
                )}

                {/* Actions */}
                <div className="flex flex-col-reverse sm:flex-row gap-3">
                  <Button
                    type="button"
                    variant="ghost"
                    fullWidth
                    onClick={() => router.back()}
                  >
                    {t('common.cancel')}
                  </Button>
                  <Button type="submit" fullWidth loading={loading}>
                    {t('rooms.create')}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      </ResponsiveLayout>
    </>
  );
}

export const getStaticProps: GetStaticProps = async ({ locale }) => {
  return {
    props: {
      ...(await serverSideTranslations(locale ?? 'ru', ['common'])),
    },
  };
};
