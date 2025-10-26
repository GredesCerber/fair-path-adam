import type { RoomTimerState, RoomTimelineEvent } from '@fairpath/shared';

export interface RoomOverviewProps {
  hostName?: string | null;
  status?: string;
  phase?: string;
  timers: RoomTimerState;
  timeline: RoomTimelineEvent[];
}

export function RoomOverview({ hostName, status, phase, timers, timeline }: RoomOverviewProps) {
  const statusLabel = formatStatus(status ?? 'LOBBY');
  const phaseLabel = formatPhase(phase ?? 'LOBBY');

  const readyTimer = timers.ready ? renderTimer('Готовность', timers.ready) : null;
  const turnTimer = timers.turn ? renderTimer('Ход', timers.turn) : null;
  const voteTimer = timers.vote ? renderTimer('Голосование', timers.vote) : null;

  const latestTimeline = timeline.length > 0 ? timeline[0] : null;

  return (
    <section className="grid gap-4 rounded-lg bg-slate-900/80 p-6 shadow-lg">
      <header className="flex flex-col gap-1">
        <h2 className="text-lg font-semibold text-slate-100">Обзор комнаты</h2>
        <p className="text-sm text-slate-400">
          Статус: <span className="font-medium text-slate-200">{statusLabel}</span> · Фаза:{' '}
          <span className="font-medium text-slate-200">{phaseLabel}</span>
        </p>
        {hostName ? <p className="text-xs text-slate-500">Хост: {hostName}</p> : null}
      </header>

      <div className="grid gap-3 text-xs text-slate-300 sm:grid-cols-2">
        {readyTimer}
        {turnTimer}
        {voteTimer}
      </div>

      {latestTimeline ? (
        <article className="rounded-md border border-slate-800 bg-slate-900/60 p-4 text-xs text-slate-200">
          <h3 className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
            Последнее событие
          </h3>
          <p className="mt-1 font-medium">{formatEventType(latestTimeline.type)}</p>
          <p className="mt-1 text-slate-400">{new Date(latestTimeline.createdAt).toLocaleTimeString()}</p>
        </article>
      ) : (
        <p className="text-xs text-slate-500">Событий пока нет — ожидаем активности.</p>
      )}
    </section>
  );
}

function renderTimer(label: string, timer: { startedAt: string; expiresAt: string }) {
  const started = new Date(timer.startedAt);
  const expires = new Date(timer.expiresAt);
  const totalMs = expires.getTime() - started.getTime();
  const remainingMs = expires.getTime() - Date.now();
  const progress = Math.max(0, Math.min(100, 100 - (remainingMs / totalMs) * 100));

  return (
    <div className="space-y-2 rounded-md border border-slate-800 bg-slate-900/60 p-3">
      <header className="flex items-center justify-between text-[11px] uppercase tracking-wide text-slate-500">
        <span>{label}</span>
        <span>{expires.toLocaleTimeString()}</span>
      </header>
      <div className="h-2 rounded-full bg-slate-800">
        <div
          className="h-2 rounded-full bg-emerald-500 transition-all"
          style={{ width: `${progress}%` }}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(progress)}
        />
      </div>
    </div>
  );
}

function formatStatus(status: string): string {
  switch (status) {
    case 'IN_GAME':
      return 'Игра';
    case 'PAUSED':
      return 'Пауза';
    case 'FINISHED':
      return 'Завершена';
    default:
      return 'Лобби';
  }
}

function formatPhase(phase: string): string {
  switch (phase) {
    case 'PROMPT':
      return 'Ситуация';
    case 'RESPONSE_REVIEW':
      return 'Обсуждение';
    case 'SCORING':
      return 'Подсчёт очков';
    case 'ADVANCE':
      return 'Следующий ход';
    case 'FINISHED':
      return 'Финал';
    default:
      return 'Лобби';
  }
}

function formatEventType(type: RoomTimelineEvent['type']): string {
  switch (type) {
    case 'room_created':
      return 'Комната создана';
    case 'player_joined':
      return 'Игрок присоединился';
    case 'player_left':
      return 'Игрок покинул комнату';
    case 'phase_changed':
      return 'Изменение фазы';
    case 'config_updated':
      return 'Настройки обновлены';
    case 'response_submitted':
      return 'Ответ отправлен';
    case 'vote_submitted':
      return 'Голос отправлен';
    case 'score_applied':
      return 'Начислены очки';
    case 'room_finished':
      return 'Комната завершена';
    default:
      return type;
  }
}
