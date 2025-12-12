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
  process.env.NEXT_PUBLIC_BACKEND_URL ?? 'http://localhost:4200';

type Room = RoomListItem;

type JoinButtonTone = 'secondary' | 'emerald' | 'indigo' | 'slate';

interface ViewerState {
  isHost: boolean;
  isParticipant: boolean;
  isSpectator: boolean;
  status?: PlayerStatus;
  canRejoin: boolean;
}

export default function Rooms() {
  const { t } = useTranslation('common');
  const defaultRoomName = useMemo(() => t('rooms.defaults.newRoomName'), [t]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [showCreate, setShowCreate] = useState(false);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [viewerStates, setViewerStates] = useState<Record<string, ViewerState>>(
    {},
  );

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
      {showCreate ? (
        <RoomCreateForm
          defaultRoomName={defaultRoomName}
          onCreated={handleRoomCreated}
          onCancel={() => setShowCreate(false)}
        />
      ) : null}

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {rooms.length === 0 ? (
          <div className="col-span-full rounded-card border border-slate-700/60 bg-slate-800/40 p-8 text-center">
            <div className="mx-auto max-w-md space-y-3">
              <div className="text-4xl">🎮</div>
              <h3 className="text-lg font-semibold text-slate-200">
                {t('rooms.emptyState.title')}
              </h3>
              <p className="text-sm text-slate-400">
                {t('rooms.emptyState.description')}
              </p>
              <button
                className="mt-4 rounded-button bg-primary px-6 py-2.5 text-sm font-semibold text-white hover:bg-primary/90"
                onClick={() => setShowCreate(true)}
              >
                {t('rooms.emptyState.action')}
              </button>
            </div>
          </div>
        ) : null}

        {rooms.map((room) => {
          const viewer = viewerStates[room.id];
          const statusLabel = t(`rooms.labels.status.${room.status}`, {
            defaultValue: room.status,
          });
          const joinAction = resolveJoinIntent(room, viewer, t);
          const joinButtonClass = clsx(
            'inline-flex w-full items-center justify-center rounded-button px-4 py-3 text-sm font-semibold transition focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-slate-900',
            {
              'bg-indigo-600 text-white hover:bg-indigo-500 focus:ring-indigo-500':
                joinAction.tone === 'indigo',
              'bg-emerald-600 text-white hover:bg-emerald-500 focus:ring-emerald-500':
                joinAction.tone === 'emerald',
              'bg-slate-700 text-slate-100 hover:bg-slate-600 focus:ring-slate-500':
                joinAction.tone === 'slate',
              'bg-blue-600 text-white hover:bg-blue-500 focus:ring-blue-500':
                joinAction.tone === 'secondary',
            },
          );

          const getStatusColor = (status: string) => {
            switch (status) {
              case 'LOBBY':
                return 'bg-emerald-500/20 text-emerald-300';
              case 'IN_PROGRESS':
                return 'bg-blue-500/20 text-blue-300';
              case 'FINISHED':
                return 'bg-slate-500/20 text-slate-300';
              default:
                return 'bg-slate-600/20 text-slate-400';
            }
          };

          return (
            <article
              className="group rounded-card border border-slate-700/60 bg-slate-800/40 p-5 shadow-card transition-shadow hover:shadow-card-hover"
              key={room.id}
            >
              <div className="mb-3 flex items-start justify-between gap-3">
                <div className="flex-1">
                  <div className="mb-2 flex items-center gap-2">
                    <h2 className="text-lg font-semibold text-white">
                      {room.name}
                    </h2>
                    {room.isPrivate ? (
                      <span className="rounded-full bg-purple-500/20 px-2 py-0.5 text-xs font-medium text-purple-300">
                        🔒 {t('rooms.labels.private')}
                      </span>
                    ) : null}
                  </div>
                  
                  <div className="flex flex-wrap gap-2 text-xs">
                    <span className={`rounded-full px-2 py-1 font-medium ${getStatusColor(room.status)}`}>
                      {statusLabel}
                    </span>
                    <span className="rounded-full bg-slate-700/60 px-2 py-1 text-slate-300">
                      👥 {t('rooms.participants', { count: room.playersCount })}
                      {room.maxPlayers ? ` / ${room.maxPlayers}` : ''}
                    </span>
                  </div>
                </div>
              </div>

              <div className="mb-4 space-y-1.5 border-t border-slate-700/40 pt-3">
                <p className="flex items-center gap-2 text-sm text-slate-300">
                  <span className="text-slate-500">👤</span>
                  {t('rooms.labels.host', {
                    name: room.hostDisplayName ?? t('rooms.labels.noData'),
                  })}
                </p>
                <p className="flex items-center gap-2 text-xs text-slate-400">
                  <span className="text-slate-500">✓</span>
                  {t('rooms.labels.readyCount', {
                    ready: room.readyCount ?? 0,
                    total:
                      room.readyThreshold ??
                      room.minPlayers ??
                      room.playersCount ??
                      0,
                  })}
                </p>
              </div>

              <div className="flex flex-col gap-2">
                <Link className={joinButtonClass} href={`/game/${room.id}`}>
                  {joinAction.label}
                </Link>
                {viewer?.isHost ? (
                  <span className="inline-flex items-center justify-center rounded-button border border-indigo-400/30 bg-indigo-500/10 px-4 py-2 text-xs font-medium text-indigo-200">
                    ⚙️ {t('rooms.actions.manageInLobby')}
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
