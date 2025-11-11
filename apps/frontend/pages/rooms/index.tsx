import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import clsx from 'clsx';
import { serverSideTranslations } from 'next-i18next/serverSideTranslations';
import { useTranslation } from 'next-i18next';
import type {
  RoomListItem,
  RoomStatePayload,
  PlayerState,
  PlayerStatus,
} from '@fairpath/shared';
import RoomCreateForm from '../../components/RoomCreateForm';

const BACKEND_BASE =
  process.env.NEXT_PUBLIC_BACKEND_URL ?? 'http://localhost:4250';

type Room = RoomListItem;

type JoinButtonTone = 'secondary' | 'emerald' | 'indigo' | 'slate';

interface ViewerState {
  isHost: boolean;
  isParticipant: boolean;
  isSpectator: boolean;
  isReady: boolean;
  status?: PlayerStatus;
  canRejoin: boolean;
}

export default function Rooms() {
  const { t } = useTranslation('common');
  const defaultRoomName = useMemo(() => t('rooms.defaults.newRoomName'), [t]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [showCreate, setShowCreate] = useState(false);
  const [banner, setBanner] = useState<string | null>(null);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [viewerStates, setViewerStates] = useState<Record<string, ViewerState>>(
    {},
  );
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
            Authorization: `Bearer ${accessToken}`,
          },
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
                Authorization: `Bearer ${accessToken}`,
              },
            });
            if (!res.ok) {
              return;
            }
            const json = await res.json();
            const detail = json.room as RoomStatePayload['room'] | undefined;
            if (!detail) {
              return;
            }

            const players = Array.isArray(detail.players)
              ? (detail.players as PlayerState[])
              : [];
            const spectators = Array.isArray(detail.spectators)
              ? (detail.spectators as PlayerState[])
              : [];
            const viewerPlayer = players.find(
              (player) => player.userId === currentUserId,
            );
            const viewerSpectator = viewerPlayer
              ? null
              : spectators.find(
                  (spectator) => spectator.userId === currentUserId,
                );

            const isHost = detail.hostId === currentUserId;
            const isParticipant = Boolean(viewerPlayer);
            const isSpectator = Boolean(viewerSpectator);
            const status: PlayerStatus | undefined =
              viewerPlayer?.status ?? viewerSpectator?.status ?? undefined;
            const canRejoin = Boolean(
              viewerPlayer && viewerPlayer.status !== 'ACTIVE',
            );

            nextStates[room.id] = {
              isHost,
              isParticipant,
              isSpectator,
              isReady: Boolean(viewerPlayer?.isReady),
              status,
              canRejoin,
            };
          } catch {
            // ignore individual room errors
          }
        }),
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

  const resolveAccessToken = () =>
    typeof window !== 'undefined' ? localStorage.getItem('accessToken') : null;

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
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ ready: !currentReady }),
      });

      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        setBanner(json.error || t('rooms.errors.updateReadyFailed'));
        return;
      }

      setViewerStates((prev) => ({
        ...prev,
        [roomId]: {
          ...(prev[roomId] ?? {
            isHost: false,
            isParticipant: true,
            isSpectator: false,
            isReady: !currentReady,
            status: 'ACTIVE' as PlayerStatus,
            canRejoin: false,
          }),
          isReady: !currentReady,
          isParticipant: true,
          isSpectator: false,
          status: 'ACTIVE',
          canRejoin: false,
        },
      }));

      await loadRooms();
    } catch (err) {
      setBanner(t('rooms.errors.generic', { message: String(err) }));
    } finally {
      setReadyRoomId(null);
    }
  };

  const handleRoomCreated = (roomId: string) => {
    if (!roomId) {
      return;
    }

    if (typeof window !== 'undefined') {
      window.location.href = `/game/${roomId}`;
    }
  };

  return (
    <main
      className="mx-auto flex min-h-screen max-w-4xl flex-col gap-4 p-8"
      data-testid="rooms-screen"
    >
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-semibold">{t('rooms.title')}</h1>
          <p className="text-slate-300">{t('rooms.subtitle')}</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            className="rounded-md bg-primary px-4 py-2 font-semibold"
            onClick={() => setShowCreate(true)}
          >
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
        <RoomCreateForm
          defaultRoomName={defaultRoomName}
          onCreated={handleRoomCreated}
          onCancel={() => setShowCreate(false)}
        />
      ) : null}

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {rooms.map((room) => {
          const viewer = viewerStates[room.id];
          const readyCount = room.readyCount ?? 0;
          const readyThreshold =
            room.readyThreshold ?? room.minPlayers ?? room.playersCount ?? 0;
          const readyLoading = readyRoomId === room.id;
          const readyButtonLabel = viewer?.isReady
            ? t('rooms.actions.unready')
            : t('rooms.actions.ready');
          const statusLabel = t(`rooms.labels.status.${room.status}`, {
            defaultValue: room.status,
          });
          const joinAction = resolveJoinIntent(room, viewer, t);
          const joinButtonClass = clsx(
            'inline-flex rounded px-3 py-2 text-sm font-semibold transition focus:outline-none focus:ring-2 focus:ring-offset-2',
            {
              'bg-indigo-600 text-indigo-50 hover:bg-indigo-500 focus:ring-indigo-500':
                joinAction.tone === 'indigo',
              'bg-emerald-600 text-emerald-50 hover:bg-emerald-500 focus:ring-emerald-500':
                joinAction.tone === 'emerald',
              'bg-slate-700 text-slate-100 hover:bg-slate-600 focus:ring-slate-500':
                joinAction.tone === 'slate',
              'bg-secondary text-white hover:bg-secondary/80 focus:ring-secondary':
                joinAction.tone === 'secondary',
            },
          );

          return (
            <article
              className="rounded-lg border border-white/10 bg-slate-900 p-4"
              key={room.id}
            >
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
                  <span className="rounded border border-slate-600 px-2 py-1 text-xs text-slate-300">
                    {t('rooms.labels.private')}
                  </span>
                ) : null}
              </div>
              <p className="mt-2 text-sm text-slate-300">
                {t('rooms.labels.host', {
                  name: room.hostDisplayName ?? t('rooms.labels.noData'),
                })}
              </p>
              <p className="text-xs text-slate-500">
                {t('rooms.labels.readyCount', {
                  ready: readyCount,
                  total: readyThreshold,
                })}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Link className={joinButtonClass} href={`/game/${room.id}`}>
                  {joinAction.label}
                </Link>
                {viewer?.isParticipant && !viewer.isHost ? (
                  <button
                    className="inline-flex items-center rounded border border-emerald-500 px-3 py-2 text-sm font-semibold text-emerald-300 hover:bg-emerald-500/10 disabled:cursor-not-allowed disabled:opacity-50"
                    onClick={() => toggleReadyStatus(room.id, viewer.isReady)}
                    disabled={readyLoading}
                  >
                    {readyLoading
                      ? t('rooms.actions.updatingReady')
                      : readyButtonLabel}
                  </button>
                ) : null}
                {viewer?.isHost ? (
                  <span className="inline-flex items-center rounded border border-indigo-500/40 px-3 py-2 text-xs text-indigo-200">
                    {t('rooms.actions.manageInLobby')}
                  </span>
                ) : null}
              </div>
            </article>
          );
        })}
      </section>
    </main>
  );
}

type TranslateFn = (key: string, options?: Record<string, unknown>) => string;

function resolveJoinIntent(
  room: Room,
  viewer: ViewerState | undefined,
  t: TranslateFn,
) {
  const { status } = room;

  if (viewer?.isHost) {
    return {
      label: viewer.canRejoin
        ? viewerLabel('rooms.joinActions.rejoin', t)
        : viewerLabel('rooms.joinActions.host', t),
      tone: 'indigo' as JoinButtonTone,
    };
  }

  if (viewer?.isParticipant) {
    if (viewer.status === 'LEFT') {
      return {
        label: viewerLabel('rooms.joinActions.rejoin', t),
        tone: 'emerald' as JoinButtonTone,
      };
    }
    if (viewer.status === 'DISCONNECTED') {
      return {
        label: viewerLabel('rooms.joinActions.resume', t),
        tone: 'emerald' as JoinButtonTone,
      };
    }
    return {
      label: viewerLabel('rooms.joinActions.continue', t),
      tone: 'secondary' as JoinButtonTone,
    };
  }

  if (viewer?.isSpectator) {
    return {
      label: viewerLabel('rooms.joinActions.spectate', t),
      tone: 'slate' as JoinButtonTone,
    };
  }

  if (status === 'FINISHED') {
    return {
      label: viewerLabel('rooms.joinActions.viewResults', t),
      tone: 'slate' as JoinButtonTone,
    };
  }

  if (status === 'IN_PROGRESS' || status === 'PAUSED') {
    return {
      label: viewerLabel('rooms.joinActions.joinMidgame', t),
      tone: 'secondary' as JoinButtonTone,
    };
  }

  return {
    label: viewerLabel('rooms.joinActions.default', t),
    tone: 'secondary' as JoinButtonTone,
  };
}

function viewerLabel(key: string, t: TranslateFn) {
  const translated = t(key);
  return translated === key ? t('rooms.join') : translated;
}

export async function getServerSideProps({ locale = 'ru' }) {
  return {
    props: {
      ...(await serverSideTranslations(locale, ['common'])),
    },
  };
}
