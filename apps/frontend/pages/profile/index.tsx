import { useEffect, useState } from 'react';
import { useTranslation } from 'next-i18next/pages';
import { useRouter } from 'next/router';
import { AppLayout } from '../../components/layout/AppLayout';
import { Alert, Avatar, Badge, Button, Card, Loading } from '../../components/ui';
import { api } from '../../lib/api';
import { useFormat } from '../../lib/format';
import { ACCESS_TOKEN_KEY } from '../../lib/identity';
import { translationProps } from '../../lib/pageProps';
import { syncSocketAuthToken } from '../../lib/socket';
import { useErrorText } from '../../lib/useErrorText';

interface UserProfile {
  email: string;
  displayName: string;
  level: number;
  experiencePoints: number;
  gamesPlayed: number;
  gamesWon: number;
  roundsPlayed: number;
  honestyPoints: number;
  fairnessPoints: number;
  responsibilityPoints: number;
  reputation: number;
}

export default function ProfilePage() {
  const { t } = useTranslation('common');
  const errorText = useErrorText();
  const { number } = useFormat();
  const router = useRouter();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const token = localStorage.getItem(ACCESS_TOKEN_KEY);
    if (!token) {
      void router.replace('/auth/login');
      return;
    }
    void api<{ profile: UserProfile }>('/profile', { token }).then((result) => {
      if (result.ok) setProfile(result.data.profile);
      else if (result.status === 401 || result.status === 404) {
        syncSocketAuthToken(null);
        void router.replace('/auth/login');
      } else setError(result.error);
    });
    // Runs once; the router object changes on every navigation.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const signOut = () => {
    syncSocketAuthToken(null);
    void router.push('/');
  };

  const stats = profile
    ? [
        ['profile.games', number(profile.gamesPlayed)],
        ['profile.wins', number(profile.gamesWon)],
        [
          'profile.winRate',
          new Intl.NumberFormat(router.locale, { style: 'percent' }).format(
            profile.gamesPlayed ? profile.gamesWon / profile.gamesPlayed : 0,
          ),
        ],
        ['profile.rounds', number(profile.roundsPlayed)],
        ['profile.experience', number(profile.experiencePoints)],
        ['profile.reputation', number(profile.reputation)],
      ]
    : [];
  const virtues = profile
    ? ([
        ['honesty', profile.honestyPoints],
        ['justice', profile.fairnessPoints],
        ['responsibility', profile.responsibilityPoints],
      ] as const)
    : [];
  const highest = Math.max(1, ...virtues.map(([, value]) => value));

  return (
    <AppLayout title={t('profile.title')}>
      <div className="mx-auto max-w-3xl space-y-4 px-3 py-6 sm:px-6">
        {error && <Alert>{errorText(error)}</Alert>}
        {!profile ? (
          !error && <Loading text={t('common.loading')} />
        ) : (
          <>
            <Card className="flex flex-col items-center gap-4 text-center sm:flex-row sm:text-left">
              <Avatar name={profile.displayName || profile.email} size="xl" />
              <div className="min-w-0 flex-1">
                <h1 className="break-words text-2xl font-bold">{profile.displayName}</h1>
                <p className="break-all text-secondary">{profile.email}</p>
                <Badge tone="info">{t('profile.level', { level: profile.level })}</Badge>
              </div>
              <Button variant="secondary" onClick={signOut}>
                {t('profile.logout')}
              </Button>
            </Card>

            <Card>
              <h2 className="mb-3 text-xl font-semibold">{t('profile.statsTitle')}</h2>
              <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {stats.map(([key, value]) => (
                  <div key={key} className="flex flex-col-reverse rounded-lg bg-muted p-3 text-center">
                    <dt className="text-sm text-secondary">{t(key)}</dt>
                    <dd className="text-2xl font-bold">{value}</dd>
                  </div>
                ))}
              </dl>
            </Card>

            <Card>
              <h2 className="mb-3 text-xl font-semibold">{t('profile.virtuesTitle')}</h2>
              <dl className="space-y-3">
                {virtues.map(([virtue, value]) => (
                  <div key={virtue}>
                    <div className="flex justify-between gap-3">
                      <dt className="font-medium">{t(`virtues.${virtue}`)}</dt>
                      <dd className="font-semibold">{number(value)}</dd>
                    </div>
                    <div aria-hidden className="mt-1 h-2 rounded-full bg-muted">
                      <div
                        className="h-full rounded-full bg-primary"
                        style={{ width: `${(value / highest) * 100}%` }}
                      />
                    </div>
                  </div>
                ))}
              </dl>
            </Card>
          </>
        )}
      </div>
    </AppLayout>
  );
}

export const getStaticProps = translationProps;
