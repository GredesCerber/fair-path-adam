import { useState, useEffect } from 'react';
import { useTranslation } from 'next-i18next';
import { serverSideTranslations } from 'next-i18next/serverSideTranslations';
import type { GetStaticProps } from 'next';
import Head from 'next/head';
import Link from 'next/link';
import { ResponsiveLayout } from '../../components/layout';
import { Button, Card, CardContent, CardHeader, CardTitle, Badge, Input, Spinner } from '../../components/ui';

interface Room {
  id: string;
  name: string;
  hostName: string;
  status: 'LOBBY' | 'IN_PROGRESS' | 'FINISHED';
  playerCount: number;
  maxPlayers: number;
  isPrivate: boolean;
  locale: string;
}

export default function RoomsPage() {
  const { t } = useTranslation('common');
  const [rooms, setRooms] = useState<Room[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    // Fetch rooms from API
    fetch(`${process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:4200'}/api/rooms`)
      .then((res) => res.json())
      .then((data) => {
        setRooms(data.rooms || []);
        setLoading(false);
      })
      .catch((err) => {
        console.error('Failed to load rooms:', err);
        setLoading(false);
      });
  }, []);

  const filteredRooms = rooms.filter((room) =>
    room.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const getStatusBadge = (status: Room['status']) => {
    const variants = {
      LOBBY: 'info' as const,
      IN_PROGRESS: 'warning' as const,
      FINISHED: 'default' as const,
    };
    return (
      <Badge variant={variants[status]} size="sm">
        {t(`rooms.status.${status.toLowerCase()}`)}
      </Badge>
    );
  };

  const pageTitle = `${t('nav.rooms')} - FairPathAdam`;

  return (
    <>
      <Head>
        <title>{pageTitle}</title>
      </Head>

      <ResponsiveLayout>
        <div className="container mx-auto px-4 py-8 max-w-6xl">
          {/* Header */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8">
            <div>
              <h1 className="text-3xl font-bold">{t('nav.rooms')}</h1>
              <p className="text-secondary mt-1">{t('rooms.subtitle')}</p>
            </div>
            <Link href="/rooms/create">
              <Button size="lg" className="w-full sm:w-auto">
                ➕ {t('rooms.createRoom')}
              </Button>
            </Link>
          </div>

          {/* Search */}
          <div className="mb-6">
            <Input
              type="search"
              placeholder={t('rooms.search')}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              leftIcon={
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                  />
                </svg>
              }
            />
          </div>

          {/* Rooms List */}
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Spinner size="lg" />
            </div>
          ) : filteredRooms.length === 0 ? (
            <Card className="text-center py-12">
              <CardContent>
                <p className="text-secondary text-lg">{t('rooms.noRooms')}</p>
                <Link href="/rooms/create">
                  <Button className="mt-4">
                    {t('rooms.createFirst')}
                  </Button>
                </Link>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {filteredRooms.map((room) => (
                <Link key={room.id} href={`/game/${room.id}`}>
                  <Card hover className="h-full">
                    <CardHeader>
                      <div className="flex items-start justify-between gap-2">
                        <CardTitle className="flex-1">{room.name}</CardTitle>
                        {room.isPrivate && (
                          <span className="text-lg" title={t('rooms.private')}>
                            🔒
                          </span>
                        )}
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="flex items-center gap-2">
                        {getStatusBadge(room.status)}
                        <span className="text-sm text-secondary">
                          {room.playerCount}/{room.maxPlayers} {t('rooms.players')}
                        </span>
                      </div>
                      <div className="text-sm text-secondary">
                        <span>{t('rooms.host')}: </span>
                        <span className="font-medium">{room.hostName}</span>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        fullWidth
                        onClick={(e) => {
                          e.preventDefault();
                          window.location.href = `/game/${room.id}`;
                        }}
                      >
                        {t('rooms.join')}
                      </Button>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          )}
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
