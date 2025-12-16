import React, { useState, useEffect } from 'react';
import { useTranslation } from 'next-i18next';
import { serverSideTranslations } from 'next-i18next/serverSideTranslations';
import { GetStaticProps } from 'next';
import { useRouter } from 'next/router';
import Head from 'next/head';
import { ResponsiveLayout } from '../../components/layout';
import { Card, Button, Input, Avatar, Badge, Tabs, TabsList, TabsTrigger, TabsContent } from '../../components/ui';

interface UserProfile {
  id: string;
  email: string;
  displayName: string;
  nickname?: string;
  avatarUrl?: string;
  bio?: string;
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
  const router = useRouter();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('stats');

  useEffect(() => {
    // Fetch user profile
    const fetchProfile = async () => {
      try {
        const token = localStorage.getItem('accessToken');
        if (!token) {
          router.push('/auth/login');
          return;
        }

        const response = await fetch(
          `${process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:4200'}/api/profile`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        if (response.ok) {
          const data = await response.json();
          setProfile(data.profile || data);
        } else {
          // Token invalid, redirect to login
          localStorage.removeItem('accessToken');
          localStorage.removeItem('refreshToken');
          router.push('/auth/login');
        }
      } catch (error) {
        console.error('Failed to fetch profile:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('fairpath:userId');
    router.push('/');
  };

  if (loading) {
    return (
      <ResponsiveLayout>
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600 mx-auto mb-4"></div>
            <p className="text-gray-600 dark:text-gray-400">
              {t('profile.loading')}
            </p>
          </div>
        </div>
      </ResponsiveLayout>
    );
  }

  if (!profile) {
    return (
      <ResponsiveLayout>
        <div className="flex items-center justify-center min-h-screen">
          <Card className="p-8 text-center">
            <p className="text-gray-600 dark:text-gray-400 mb-4">
              {t('profile.notFound')}
            </p>
            <Button onClick={() => router.push('/auth/login')}>{t('auth.login')}</Button>
          </Card>
        </div>
      </ResponsiveLayout>
    );
  }

  const winRate =
    profile.gamesPlayed > 0
      ? Math.round((profile.gamesWon / profile.gamesPlayed) * 100)
      : 0;

  const totalVirtuePoints = profile.honestyPoints + profile.fairnessPoints + profile.responsibilityPoints;
  const maxVirtueForBar = Math.max(profile.honestyPoints, profile.fairnessPoints, profile.responsibilityPoints, 100);

  const pageTitle = `${t('nav.profile')} - FairPathAdam`;

  return (
    <ResponsiveLayout>
      <Head>
        <title>{pageTitle}</title>
      </Head>
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        {/* Profile Header */}
        <Card className="p-6 mb-6">
          <div className="flex flex-col md:flex-row items-center gap-6">
            <Avatar name={profile.displayName || profile.email} size="xl" />
            <div className="flex-1 text-center md:text-left">
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
                {profile.displayName || profile.nickname || 'Player'}
              </h1>
              <p className="text-gray-600 dark:text-gray-400">{profile.email}</p>
              <div className="flex flex-wrap gap-2 mt-3 justify-center md:justify-start">
                <Badge variant="primary">
                  Уровень {profile.level}
                </Badge>
                <Badge variant="info">
                  {profile.gamesPlayed} {t('profile.gamesPlayed')}
                </Badge>
                <Badge variant="success">
                  {winRate}% {t('profile.winRate')}
                </Badge>
              </div>
            </div>
            <Button onClick={handleLogout} variant="outline">
              {t('profile.logout')}
            </Button>
          </div>
        </Card>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="mt-6">
          <TabsList className="w-full md:w-auto">
            <TabsTrigger value="stats">{t('profile.stats')}</TabsTrigger>
            <TabsTrigger value="virtues">{t('profile.virtues')}</TabsTrigger>
            <TabsTrigger value="settings">{t('profile.settings')}</TabsTrigger>
          </TabsList>

          <TabsContent value="stats">
            <Card className="p-6">
              <h2 className="text-2xl font-bold mb-6 text-gray-900 dark:text-white">
                {t('profile.gameStatistics')}
              </h2>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="text-center p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                  <div className="text-3xl font-bold text-blue-600 dark:text-blue-400 mb-1">
                    {profile.gamesPlayed}
                  </div>
                  <div className="text-xs text-gray-600 dark:text-gray-400">
                    {t('profile.totalGames')}
                  </div>
                </div>
                <div className="text-center p-4 bg-green-50 dark:bg-green-900/20 rounded-lg">
                  <div className="text-3xl font-bold text-green-600 dark:text-green-400 mb-1">
                    {profile.gamesWon}
                  </div>
                  <div className="text-xs text-gray-600 dark:text-gray-400">
                    {t('profile.victories')}
                  </div>
                </div>
                <div className="text-center p-4 bg-purple-50 dark:bg-purple-900/20 rounded-lg">
                  <div className="text-3xl font-bold text-purple-600 dark:text-purple-400 mb-1">
                    {profile.roundsPlayed}
                  </div>
                  <div className="text-xs text-gray-600 dark:text-gray-400">
                    Раундов
                  </div>
                </div>
                <div className="text-center p-4 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg">
                  <div className="text-3xl font-bold text-yellow-600 dark:text-yellow-400 mb-1">
                    {profile.experiencePoints}
                  </div>
                  <div className="text-xs text-gray-600 dark:text-gray-400">
                    Опыт
                  </div>
                </div>
              </div>
            </Card>
          </TabsContent>

          <TabsContent value="virtues">
            <Card className="p-6">
              <h2 className="text-2xl font-bold mb-6 text-gray-900 dark:text-white">
                {t('profile.virtueScores')}
              </h2>
              <div className="mb-4 text-center">
                <span className="text-4xl font-bold text-primary">{totalVirtuePoints}</span>
                <span className="text-gray-500 ml-2">очков добродетелей</span>
              </div>
              <div className="space-y-6">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-semibold text-gray-700 dark:text-gray-300">
                      {t('virtues.honesty')}
                    </span>
                    <Badge variant="info">{profile.honestyPoints}</Badge>
                  </div>
                  <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-3">
                    <div
                      className="bg-blue-600 h-3 rounded-full transition-all"
                      style={{
                        width: `${(profile.honestyPoints / maxVirtueForBar) * 100}%`,
                      }}
                    ></div>
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-semibold text-gray-700 dark:text-gray-300">
                      Справедливость
                    </span>
                    <Badge variant="success">{profile.fairnessPoints}</Badge>
                  </div>
                  <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-3">
                    <div
                      className="bg-green-600 h-3 rounded-full transition-all"
                      style={{
                        width: `${(profile.fairnessPoints / maxVirtueForBar) * 100}%`,
                      }}
                    ></div>
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-semibold text-gray-700 dark:text-gray-300">
                      Ответственность
                    </span>
                    <Badge variant="warning">{profile.responsibilityPoints}</Badge>
                  </div>
                  <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-3">
                    <div
                      className="bg-yellow-600 h-3 rounded-full transition-all"
                      style={{
                        width: `${(profile.responsibilityPoints / maxVirtueForBar) * 100}%`,
                      }}
                    ></div>
                  </div>
                </div>

                <div className="pt-4 border-t border-gray-200 dark:border-gray-700">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-gray-700 dark:text-gray-300">
                      Репутация
                    </span>
                    <Badge variant="primary" size="lg">{profile.reputation}</Badge>
                  </div>
                </div>
              </div>
            </Card>
          </TabsContent>

          <TabsContent value="settings">
            <Card className="p-6">
              <h2 className="text-2xl font-bold mb-6 text-gray-900 dark:text-white">
                {t('profile.accountSettings')}
              </h2>
              <div className="space-y-4">
                <Input
                  label={t('profile.username')}
                  value={profile.displayName || ''}
                  disabled
                />
                <Input
                  label={t('profile.email')}
                  value={profile.email}
                  disabled
                />
                <div className="pt-4 border-t border-gray-200 dark:border-gray-700">
                  <Button variant="danger" onClick={handleLogout}>
                    {t('profile.logout')}
                  </Button>
                </div>
              </div>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </ResponsiveLayout>
  );
}

export const getStaticProps: GetStaticProps = async ({ locale }) => {
  return {
    props: {
      ...(await serverSideTranslations(locale || 'ru', ['common'])),
    },
  };
};
