import { useState } from 'react';
import { useTranslation } from 'next-i18next';
import { serverSideTranslations } from 'next-i18next/serverSideTranslations';
import type { GetStaticProps } from 'next';
import Head from 'next/head';
import { useRouter } from 'next/router';
import { ResponsiveLayout } from '../../components/layout';
import { Button, Card, CardContent, CardHeader, CardTitle, Input, Slider } from '../../components/ui';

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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:4200'}/api/rooms`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${localStorage.getItem('accessToken') || ''}`,
          },
          body: JSON.stringify({
            name,
            config: {
              private: isPrivate,
              password: isPrivate ? password : undefined,
              roundLimit,
              maxPlayers,
            },
          }),
        }
      );

      if (!response.ok) {
        throw new Error('Failed to create room');
      }

      const data = await response.json();
      router.push(`/game/${data.room.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create room');
      setLoading(false);
    }
  };

  return (
    <>
      <Head>
        <title>{t('rooms.createRoom')} - FairPathAdam</title>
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
