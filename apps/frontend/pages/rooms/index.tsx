import { useEffect, useState } from 'react';
import Link from 'next/link';
import { serverSideTranslations } from 'next-i18next/serverSideTranslations';
import { useTranslation } from 'next-i18next';
import type { Room } from '@fairpath/shared/types/entities';
import { socketClient } from '../../lib/socket';

const defaultRoomName = 'Адал старт';

export default function Rooms() {
  const { t } = useTranslation('common');
  const [rooms, setRooms] = useState<Room[]>([]);

  useEffect(() => {
    // @todo: Replace with actual API call.
    socketClient.emit('listRooms', {}, (payload: Room[]) => {
      setRooms(payload);
    });
  }, []);

  return (
    <main className="mx-auto flex min-h-screen max-w-4xl flex-col gap-4 p-8" data-testid="rooms-screen">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-semibold">{t('rooms.title')}</h1>
          <p className="text-slate-300">{t('rooms.subtitle')}</p>
        </div>
        <button
          className="rounded-md bg-primary px-4 py-2 font-semibold"
          onClick={() => socketClient.emit('createRoom', { name: defaultRoomName })}
        >
          {t('rooms.createRoom')}
        </button>
      </header>
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {rooms.map((room) => (
          <article className="rounded-lg border border-white/10 bg-slate-900 p-4" key={room.id}>
            <h2 className="text-xl font-semibold">{room.name}</h2>
            <p className="text-sm text-slate-400">
              {t('rooms.participants', { count: room.players.length })}
            </p>
            <Link
              className="mt-3 inline-flex rounded bg-secondary px-3 py-2 text-sm font-semibold"
              href={`/game/${room.id}`}
            >
              {t('rooms.join')}
            </Link>
          </article>
        ))}
      </section>
    </main>
  );
}

export async function getServerSideProps({ locale = 'ru' }) {
  return {
    props: {
      ...(await serverSideTranslations(locale, ['common']))
    }
  };
}
