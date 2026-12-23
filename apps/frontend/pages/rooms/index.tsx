import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'next-i18next/pages';
import Link from 'next/link';
import { LockClosedIcon } from '@heroicons/react/24/outline';
import type { RoomListItem } from '@fairpath/shared';
import { AppLayout } from '../../components/layout/AppLayout';
import { Alert, Badge, Button, Card, Input, Loading, buttonClass } from '../../components/ui';
import { api } from '../../lib/api';
import { translationProps } from '../../lib/pageProps';
import { useErrorText } from '../../lib/useErrorText';

export default function RoomsPage() {
  const { t } = useTranslation('common');
  const errorText = useErrorText();
  const [rooms, setRooms] = useState<RoomListItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');

  const load = useCallback(async () => {
    setError(null);
    setRooms(null);
    const result = await api<{ rooms: RoomListItem[] }>('/rooms');
    if (result.ok) setRooms(result.data.rooms ?? []);
    else setError(result.error);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const open = (rooms ?? []).filter(
    (room) => room.status !== 'FINISHED' && room.status !== 'ARCHIVED',
  );
  const found = open.filter((room) =>
    room.name.toLowerCase().includes(query.trim().toLowerCase()),
  );

  return (
    <AppLayout title={t('nav.rooms')}>
      <div className="mx-auto max-w-5xl space-y-4 px-3 py-6 sm:px-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-3xl font-bold">{t('nav.rooms')}</h1>
            <p className="text-secondary">{t('rooms.subtitle')}</p>
          </div>
          <Link href="/rooms/create" className={buttonClass('primary', 'lg')}>
            {t('nav.create')}
          </Link>
        </div>

        <Input
          label={t('rooms.search')}
          hideLabel
          type="search"
          placeholder={t('rooms.search')}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />

        <p role="status" className="sr-only">
          {rooms ? t('rooms.found', { total: found.length }) : ''}
        </p>

        {error ? (
          <div className="space-y-3">
            <Alert>
              {t('rooms.loadFailed')}. {errorText(error)}
            </Alert>
            <Button onClick={() => void load()}>{t('common.retry')}</Button>
          </div>
        ) : !rooms ? (
          <Loading text={t('common.loading')} />
        ) : found.length === 0 ? (
          <Card className="space-y-3 text-center">
            <p className="text-secondary">{t(open.length ? 'rooms.noMatches' : 'rooms.empty')}</p>
          </Card>
        ) : (
          <ul className="grid gap-3 md:grid-cols-2">
            {found.map((room) => (
              <li key={room.id}>
                <Card className="flex h-full flex-col gap-2">
                  <h2 className="flex items-center gap-2 break-words text-lg font-semibold">
                    {room.name}
                    {room.isPrivate && (
                      <>
                        <LockClosedIcon aria-hidden className="h-5 w-5 shrink-0" />
                        <span className="sr-only">{t('rooms.private')}</span>
                      </>
                    )}
                  </h2>
                  <div className="flex flex-wrap items-center gap-2 text-sm text-secondary">
                    <Badge tone={room.status === 'LOBBY' ? 'info' : 'warning'}>
                      {t(`rooms.status.${room.status.toLowerCase()}`)}
                    </Badge>
                    <span>
                      {t('rooms.seats', { count: room.playersCount, max: room.maxPlayers ?? 8 })}
                    </span>
                  </div>
                  <p className="text-sm text-secondary">
                    {t('rooms.host')}: {room.hostDisplayName}
                  </p>
                  <Link href={`/game/${room.id}`} className={buttonClass('secondary')}>
                    {t('rooms.join')}
                  </Link>
                </Card>
              </li>
            ))}
          </ul>
        )}
      </div>
    </AppLayout>
  );
}

export const getStaticProps = translationProps;
