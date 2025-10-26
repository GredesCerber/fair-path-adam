import { useMemo } from 'react';
import { useRouter } from 'next/router';
import { serverSideTranslations } from 'next-i18next/serverSideTranslations';
import type { PlayerState } from '@fairpath/shared';
import { socketClient, socketUserId } from '../../lib/socket';
import { useRoomState } from '../../lib/useRoomState';
import { Lobby } from '../../components/Lobby';
import { TimelinePanel } from '../../components/TimelinePanel';
import { RoomOverview } from '../../components/RoomOverview';

export default function GameRoom() {
  const router = useRouter();
  const roomIdParam = router.query.roomId;
  const roomId = typeof roomIdParam === 'string' ? roomIdParam : undefined;
  const { state, reversedTimeline, loading, error } = useRoomState(roomId);

  const players: PlayerState[] = useMemo(() => state?.room.players ?? [], [state?.room.players]);
  const currentUserId = socketUserId ?? undefined;
  const self = useMemo(
    () => players.find((player) => player.userId === currentUserId) ?? null,
    [players, currentUserId]
  );

  const room = state?.room;
  const statusLabel = room ? formatStatus(room.status) : '—';
  const phaseLabel = room?.phase ?? 'LOBBY';

  const handleReadyToggle = () => {
    if (!roomId || !self) {
      return;
    }
    socketClient.emit('room:ready', { roomId, ready: !(self.isReady ?? false) });
  };

  const handleStartRoom = () => {
    if (!roomId) {
      return;
    }
    socketClient.emit('room:start', { roomId });
  };

  const handleRefreshState = () => {
    if (!roomId) {
      return;
    }
    socketClient.emit('sync:request', { roomId });
  };

  return (
    <main className="flex min-h-screen flex-col gap-6 bg-slate-950 p-6 text-slate-100">
      <header className="flex flex-col gap-2 rounded-lg bg-slate-900/80 p-6 shadow-xl">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">{room?.name ?? 'Комната'}</h1>
            <p className="text-xs uppercase text-slate-400">
              Статус: <span className="text-slate-200">{statusLabel}</span> · Фаза:{' '}
              <span className="text-slate-200">{phaseLabel}</span>
            </p>
          </div>
          <div className="flex flex-wrap gap-2 text-xs">
            <button
              type="button"
              onClick={handleRefreshState}
              className="rounded bg-slate-800 px-3 py-2 font-medium text-slate-200 shadow hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
              disabled={!roomId || loading}
            >
              Обновить состояние
            </button>
            {self && (
              <button
                type="button"
                onClick={handleReadyToggle}
                className="rounded bg-emerald-600 px-3 py-2 font-semibold text-emerald-50 shadow hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-50"
                disabled={!roomId || loading}
              >
                {self.isReady ? 'Снять готовность' : 'Я готов'}
              </button>
            )}
            {room?.hostId === currentUserId && (
              <button
                type="button"
                onClick={handleStartRoom}
                className="rounded bg-indigo-600 px-3 py-2 font-semibold text-indigo-50 shadow hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
                disabled={!roomId || loading}
              >
                Стартовать раунд
              </button>
            )}
          </div>
        </div>
        {room && (
          <dl className="grid gap-2 text-xs text-slate-300 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <dt className="uppercase tracking-wide text-slate-500">Код</dt>
              <dd className="font-semibold text-slate-200">{room.code}</dd>
            </div>
            <div>
              <dt className="uppercase tracking-wide text-slate-500">Игроки</dt>
              <dd className="font-semibold text-slate-200">
                {players.filter((player) => player.status !== 'LEFT').length} / {room.maxPlayers ?? players.length}
              </dd>
            </div>
            <div>
              <dt className="uppercase tracking-wide text-slate-500">Раунд</dt>
              <dd className="font-semibold text-slate-200">{room.currentRound ?? 0}</dd>
            </div>
            <div>
              <dt className="uppercase tracking-wide text-slate-500">Обновлено</dt>
              <dd className="font-semibold text-slate-200">
                {new Date(room.updatedAt).toLocaleTimeString()}
              </dd>
            </div>
          </dl>
        )}
        {error && <p className="text-sm text-red-400">{error}</p>}
        {loading && <p className="text-sm text-slate-400">Подключение к комнате…</p>}
      </header>

      <section className="grid gap-6 lg:grid-cols-[2fr_1fr]">
        <article className="space-y-4">
          <RoomOverview
            hostName={room?.host?.displayName ?? null}
            status={room?.status}
            phase={room?.phase}
            timers={state?.timers ?? {}}
            timeline={reversedTimeline}
          />
          <Lobby players={players} roomCode={room?.code ?? roomId ?? '—'} />
        </article>
        <TimelinePanel events={reversedTimeline} loading={loading} />
      </section>
    </main>
  );
}

function formatStatus(status: string): string {
  switch (status) {
    case 'LOBBY':
      return 'Лобби';
    case 'IN_GAME':
      return 'Игра';
    case 'PAUSED':
      return 'Пауза';
    case 'FINISHED':
      return 'Завершена';
    default:
      return status;
  }
}

export async function getServerSideProps({ locale = 'ru' }) {
  return {
    props: {
      ...(await serverSideTranslations(locale, ['common']))
    }
  };
}
