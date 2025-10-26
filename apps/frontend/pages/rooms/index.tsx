import { useEffect, useState } from 'react';
import Link from 'next/link';
import { serverSideTranslations } from 'next-i18next/serverSideTranslations';
import { useTranslation } from 'next-i18next';
// local lightweight Room type (imports from shared package can be added later)
type Room = any;

const defaultRoomName = 'Адал старт';

export default function Rooms() {
  const { t } = useTranslation('common');
  const [rooms, setRooms] = useState<Room[]>([]);
  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [maxPlayers, setMaxPlayers] = useState<number | ''>('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function loadRooms() {
    try {
      const backend = process.env.NEXT_PUBLIC_BACKEND_URL ?? 'http://localhost:4000';
      const url = `${backend}/api/rooms`;
      const res = await fetch(url);
      if (!res.ok) throw new Error('failed to load rooms');
      const json = await res.json();
      setRooms(json.rooms ?? []);
    } catch (err) {
      console.error(err);
    }
  }

  useEffect(() => {
    loadRooms();
  }, []);

  const createRoom = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const accessToken = typeof window !== 'undefined' ? localStorage.getItem('accessToken') : null;
      if (!accessToken) {
        setError(t('rooms.errors.authRequired') || 'Авторизуйтесь, чтобы создавать комнаты');
        setLoading(false);
        return;
      }

  const backend = process.env.NEXT_PUBLIC_BACKEND_URL ?? 'http://localhost:4000';
  const url = `${backend}/api/rooms`;
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      headers.Authorization = `Bearer ${accessToken}`;
      const payload = {
        name: name || defaultRoomName,
        password: password || null,
        maxPlayers: maxPlayers || null,
      };
      const res = await fetch(url, {
        method: 'POST',
        headers,
        body: JSON.stringify(payload)
      });

      if (res.status === 201) {
        const { room } = await res.json();
        // navigate to room page
        window.location.href = `/game/${room.id}`;
        return;
      }

      const json = await res.json().catch(() => ({}));
      if (res.status === 401) {
        setError(t('rooms.errors.unauthorized') || 'Не хватает прав для создания комнаты');
      } else {
        setError(json.error || 'Failed to create room');
      }
    } catch (err) {
      setError(String(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="mx-auto flex min-h-screen max-w-4xl flex-col gap-4 p-8" data-testid="rooms-screen">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-semibold">{t('rooms.title')}</h1>
          <p className="text-slate-300">{t('rooms.subtitle')}</p>
        </div>
        <div className="flex items-center gap-3">
          <button className="rounded-md bg-primary px-4 py-2 font-semibold" onClick={() => setShowCreate(true)}>
            {t('rooms.createRoom')}
          </button>
        </div>
      </header>

      {showCreate ? (
        <form onSubmit={createRoom} className="rounded-lg border border-white/10 bg-slate-900 p-4">
          <h3 className="text-lg font-semibold mb-2">{t('rooms.createRoom')}</h3>
          <label className="flex flex-col gap-2 mb-2">
            <span>{t('rooms.name') || 'Name'}</span>
            <input value={name} onChange={(e) => setName(e.target.value)} className="rounded-md border bg-slate-800 p-2" />
          </label>
          <label className="flex flex-col gap-2 mb-2">
            <span>{t('rooms.password') || 'Password (optional)'}</span>
            <input value={password} onChange={(e) => setPassword(e.target.value)} className="rounded-md border bg-slate-800 p-2" />
          </label>
          <label className="flex flex-col gap-2 mb-2">
            <span>{t('rooms.maxPlayers') || 'Max players (optional)'}</span>
            <input
              value={maxPlayers}
              onChange={(e) => setMaxPlayers(e.target.value === '' ? '' : Number(e.target.value))}
              type="number"
              min={2}
              max={20}
              className="rounded-md border bg-slate-800 p-2"
            />
          </label>
          <div className="flex gap-2">
            <button className="rounded-md bg-primary px-3 py-1 font-semibold" type="submit" disabled={loading}>
              {loading ? 'Создаю...' : 'Создать комнату'}
            </button>
            <button type="button" className="rounded-md bg-gray-700 px-3 py-1" onClick={() => setShowCreate(false)}>
              Отмена
            </button>
          </div>
          {error ? <p className="text-red-400 mt-2">{error}</p> : null}
        </form>
      ) : null}

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {rooms.map((room) => (
          <article className="rounded-lg border border-white/10 bg-slate-900 p-4" key={room.id}>
            <h2 className="text-xl font-semibold">{room.name}</h2>
            <p className="text-sm text-slate-400">{t('rooms.participants', { count: room.players?.length ?? 0 })}</p>
            <div className="mt-3 flex gap-2">
              <Link className="inline-flex rounded bg-secondary px-3 py-2 text-sm font-semibold" href={`/game/${room.id}`}>
                {t('rooms.join')}
              </Link>
              <button className="inline-flex rounded border px-3 py-2 text-sm" onClick={() => alert('Admin settings (placeholder)')}>
                {t('rooms.settings') || 'Settings'}
              </button>
            </div>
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
