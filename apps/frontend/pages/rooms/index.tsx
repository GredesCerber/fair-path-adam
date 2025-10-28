import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { serverSideTranslations } from 'next-i18next/serverSideTranslations';
import { useTranslation } from 'next-i18next';
import type { RoomListItem } from '@fairpath/shared';

const BACKEND_BASE = process.env.NEXT_PUBLIC_BACKEND_URL ?? 'http://localhost:4000';

type Room = RoomListItem;

interface ViewerState {
  isHost: boolean;
  isParticipant: boolean;
  isReady: boolean;
}

export default function Rooms() {
  const { t } = useTranslation('common');
  const defaultRoomName = useMemo(() => t('rooms.defaults.newRoomName'), [t]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [maxPlayers, setMaxPlayers] = useState<number | ''>('');
  const [botEnabled, setBotEnabled] = useState(false);
  const [loading, setLoading] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [banner, setBanner] = useState<string | null>(null);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [viewerStates, setViewerStates] = useState<Record<string, ViewerState>>({});
  const [startingRoomId, setStartingRoomId] = useState<string | null>(null);
  const [readyRoomId, setReadyRoomId] = useState<string | null>(null);

  async function loadRooms() {
    try {
      const url = `${BACKEND_BASE}/api/rooms`;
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

  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }

    const accessToken = localStorage.getItem('accessToken');
    if (!accessToken) {
      setCurrentUserId(null);
      return;
    }

    let cancelled = false;

    const fetchProfile = async () => {
      try {
        const res = await fetch(`${BACKEND_BASE}/api/profile`, {
          headers: {
            Authorization: `Bearer ${accessToken}`
          }
        });
        if (!res.ok) {
          if (!cancelled) {
            setCurrentUserId(null);
          }
          return;
        }
        const json = await res.json();
        if (!cancelled) {
          setCurrentUserId(json.profile?.id ?? null);
        }
      } catch {
        if (!cancelled) {
          setCurrentUserId(null);
        }
      }
    };

    fetchProfile();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!currentUserId || rooms.length === 0 || typeof window === 'undefined') {
      return;
    }

    const accessToken = localStorage.getItem('accessToken');
    if (!accessToken) {
      return;
    }

    let cancelled = false;

    const loadViewerStates = async () => {
      const nextStates: Record<string, ViewerState> = {};

      await Promise.all(
        rooms.map(async (room) => {
          try {
            const res = await fetch(`${BACKEND_BASE}/api/rooms/${room.id}`, {
              headers: {
                Authorization: `Bearer ${accessToken}`
              }
            });
            if (!res.ok) {
              return;
            }
            const json = await res.json();
            const detail = json.room;
            if (!detail) {
              return;
            }

            const players = Array.isArray(detail.players) ? detail.players : [];
            const viewer = players.find((player: { userId?: string }) => player.userId === currentUserId);

            nextStates[room.id] = {
              isHost: detail.hostId === currentUserId,
              isParticipant: Boolean(viewer),
              isReady: Boolean(viewer?.isReady)
            };
          } catch {
            // ignore individual room errors
          }
        })
      );

      if (!cancelled && Object.keys(nextStates).length > 0) {
        setViewerStates((prev) => ({ ...prev, ...nextStates }));
      }
    };

    loadViewerStates();

    return () => {
      cancelled = true;
    };
  }, [currentUserId, rooms]);

  const resolveAccessToken = () => (typeof window !== 'undefined' ? localStorage.getItem('accessToken') : null);

  const handleStartRoom = async (roomId: string) => {
    const token = resolveAccessToken();
    if (!token) {
      setBanner(t('rooms.errors.authRequiredManage'));
      return;
    }

    setStartingRoomId(roomId);
    setBanner(null);
    let redirected = false;

    try {
      const res = await fetch(`${BACKEND_BASE}/api/rooms/${roomId}/start`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        }
      });

      if (res.ok) {
        const { room } = await res.json();
        redirected = true;
        window.location.href = `/game/${room.id}`;
        return;
      }

      const json = await res.json().catch(() => ({}));
      if (res.status === 409 && json.error === 'not_enough_ready_players') {
        setBanner(t('rooms.errors.notEnoughReadyPlayers'));
      } else if (res.status === 403) {
        setBanner(t('rooms.errors.hostOnlyStart'));
      } else {
        setBanner(json.error || t('rooms.errors.startFailed'));
      }
    } catch (err) {
      setBanner(t('rooms.errors.generic', { message: String(err) }));
    } finally {
      setStartingRoomId(null);
      if (!redirected) {
        await loadRooms();
      }
    }
  };

  const toggleReadyStatus = async (roomId: string, currentReady: boolean) => {
    const token = resolveAccessToken();
    if (!token) {
      setBanner(t('rooms.errors.authRequiredManage'));
      return;
    }

    setReadyRoomId(roomId);
    setBanner(null);

    try {
      const res = await fetch(`${BACKEND_BASE}/api/rooms/${roomId}/ready`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ ready: !currentReady })
      });

      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        setBanner(json.error || t('rooms.errors.updateReadyFailed'));
        return;
      }

      setViewerStates((prev) => ({
        ...prev,
        [roomId]: {
          ...(prev[roomId] ?? { isHost: false, isParticipant: true, isReady: !currentReady }),
          isReady: !currentReady,
          isParticipant: true
        }
      }));

      await loadRooms();
    } catch (err) {
      setBanner(t('rooms.errors.generic', { message: String(err) }));
    } finally {
      setReadyRoomId(null);
    }
  };

  const createRoom = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setCreateError(null);
    setBanner(null);
    setLoading(true);
    try {
      if (typeof window === 'undefined') {
        throw new Error(t('rooms.errors.authUnavailable'));
      }

      const accessToken = localStorage.getItem('accessToken');
      if (!accessToken) {
        setCreateError(t('rooms.errors.authRequiredCreate'));
        setLoading(false);
        return;
      }

      const url = `${BACKEND_BASE}/api/rooms`;
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`
      };

      const configPatch: Record<string, unknown> = {};
      if (maxPlayers !== '' && typeof maxPlayers === 'number') {
        configPatch.maxPlayers = maxPlayers;
      }
      if (password) {
        configPatch.password = password;
        configPatch.privacy = 'PRIVATE';
      }
      configPatch.botEnabled = botEnabled;

      const payload: Record<string, unknown> = {
        name: name || defaultRoomName
      };
      if (Object.keys(configPatch).length > 0) {
        payload.config = configPatch;
      }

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
        setCreateError(t('rooms.errors.unauthorized'));
      } else {
        setCreateError(json.error || t('rooms.errors.createFailed'));
      }
    } catch (err) {
      setCreateError(t('rooms.errors.generic', { message: String(err) }));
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

      {banner ? (
        <div className="rounded-md border border-amber-500/30 bg-amber-500/10 px-4 py-2 text-sm text-amber-200">
          {banner}
        </div>
      ) : null}

      {showCreate ? (
        <form onSubmit={createRoom} className="rounded-lg border border-white/10 bg-slate-900 p-4">
          <h3 className="text-lg font-semibold mb-2">{t('rooms.createRoom')}</h3>
          <label className="flex flex-col gap-2 mb-2">
            <span>{t('rooms.name')}</span>
            <input value={name} onChange={(e) => setName(e.target.value)} className="rounded-md border bg-slate-800 p-2" />
          </label>
          <label className="flex flex-col gap-2 mb-2">
            <span>{t('rooms.form.passwordOptional')}</span>
            <input value={password} onChange={(e) => setPassword(e.target.value)} className="rounded-md border bg-slate-800 p-2" />
          </label>
          <label className="flex flex-col gap-2 mb-2">
            <span>{t('rooms.form.maxPlayersOptional')}</span>
            <input
              value={maxPlayers}
              onChange={(e) => setMaxPlayers(e.target.value === '' ? '' : Number(e.target.value))}
              type="number"
              min={2}
              max={20}
              className="rounded-md border bg-slate-800 p-2"
            />
          </label>
          <label className="mb-4 flex items-start gap-3">
            <input
              type="checkbox"
              className="mt-1 h-4 w-4 rounded border-slate-600 bg-slate-800"
              checked={botEnabled}
              onChange={(e) => setBotEnabled(e.target.checked)}
            />
            <span className="text-sm text-slate-200">
              <span className="block font-medium">{t('rooms.form.botEnabled')}</span>
              <span className="block text-xs text-slate-400">{t('rooms.form.botEnabledHint')}</span>
            </span>
          </label>
          <div className="flex gap-2">
            <button className="rounded-md bg-primary px-3 py-1 font-semibold" type="submit" disabled={loading}>
              {loading ? t('rooms.actions.creating') : t('rooms.actions.create')}
            </button>
            <button
              type="button"
              className="rounded-md bg-gray-700 px-3 py-1"
              onClick={() => {
                setShowCreate(false);
                setBotEnabled(false);
                setName('');
                setPassword('');
                setMaxPlayers('');
                setCreateError(null);
              }}
            >
              {t('rooms.actions.cancel')}
            </button>
          </div>
          {createError ? <p className="mt-2 text-sm text-red-400">{createError}</p> : null}
        </form>
      ) : null}

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {rooms.map((room) => {
          const viewer = viewerStates[room.id];
          const readyCount = room.readyCount ?? 0;
          const readyThreshold = room.readyThreshold ?? room.minPlayers ?? room.playersCount ?? 0;
          const canStart = Boolean(viewer?.isHost) && room.status === 'LOBBY';
          const startLoading = startingRoomId === room.id;
          const readyLoading = readyRoomId === room.id;
          const readyButtonLabel = viewer?.isReady ? t('rooms.actions.unready') : t('rooms.actions.ready');
          const statusLabel = t(`rooms.labels.status.${room.status}`, { defaultValue: room.status });

          return (
            <article className="rounded-lg border border-white/10 bg-slate-900 p-4" key={room.id}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="text-xl font-semibold">{room.name}</h2>
                  <p className="text-xs uppercase text-slate-500">
                    {statusLabel}
                    {' · '}
                    {t('rooms.participants', { count: room.playersCount })}
                    {room.maxPlayers ? ` / ${room.maxPlayers}` : ''}
                  </p>
                </div>
                {room.isPrivate ? (
                  <span className="rounded border border-slate-600 px-2 py-1 text-xs text-slate-300">{t('rooms.labels.private')}</span>
                ) : null}
              </div>
              <p className="mt-2 text-sm text-slate-300">
                {t('rooms.labels.host', { name: room.hostDisplayName ?? t('rooms.labels.noData') })}
              </p>
              <p className="text-xs text-slate-500">{t('rooms.labels.readyCount', { ready: readyCount, total: readyThreshold })}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Link className="inline-flex rounded bg-secondary px-3 py-2 text-sm font-semibold" href={`/game/${room.id}`}>
                  {t('rooms.join')}
                </Link>
                {viewer?.isParticipant && !viewer.isHost ? (
                  <button
                    className="inline-flex items-center rounded border border-emerald-500 px-3 py-2 text-sm font-semibold text-emerald-300 hover:bg-emerald-500/10 disabled:cursor-not-allowed disabled:opacity-50"
                    onClick={() => toggleReadyStatus(room.id, viewer.isReady)}
                    disabled={readyLoading}
                  >
                    {readyLoading ? t('rooms.actions.updatingReady') : readyButtonLabel}
                  </button>
                ) : null}
                {canStart ? (
                  <button
                    className="inline-flex items-center rounded bg-indigo-600 px-3 py-2 text-sm font-semibold text-indigo-50 hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
                    onClick={() => handleStartRoom(room.id)}
                    disabled={startLoading || !room.isReadyToStart}
                    title={!room.isReadyToStart ? t('rooms.actions.startDisabledTooltip') : undefined}
                  >
                    {startLoading ? t('rooms.actions.starting') : t('rooms.actions.start')}
                  </button>
                ) : null}
                <button
                  className="inline-flex rounded border border-slate-600 px-3 py-2 text-sm text-slate-300 hover:bg-slate-800"
                  onClick={() => alert(t('rooms.alerts.adminSettingsPlaceholder'))}
                >
                  {t('rooms.settings')}
                </button>
              </div>
            </article>
          );
        })}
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
