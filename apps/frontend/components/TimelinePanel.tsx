import type { RoomTimelineEvent } from '@fairpath/shared';

interface TimelinePanelProps {
  events: RoomTimelineEvent[];
  loading?: boolean;
}

const eventLabels: Record<RoomTimelineEvent['type'], string> = {
  room_created: 'Комната создана',
  player_joined: 'Игрок присоединился',
  player_left: 'Игрок покинул комнату',
  phase_changed: 'Изменение фазы',
  config_updated: 'Настройки обновлены',
  response_submitted: 'Ответ отправлен',
  vote_submitted: 'Голос отправлен',
  score_applied: 'Начислены очки',
  room_finished: 'Комната завершена'
};

export function TimelinePanel({ events, loading = false }: TimelinePanelProps) {
  if (loading) {
    return (
      <section className="flex h-full flex-col gap-2 rounded-lg bg-slate-900/70 p-4 text-sm text-slate-200 shadow-md">
        <header className="font-semibold text-slate-50">Лента событий</header>
        <p className="text-xs text-slate-400">Загрузка…</p>
      </section>
    );
  }

  return (
    <section className="flex h-full flex-col gap-2 rounded-lg bg-slate-900/70 p-4 text-sm text-slate-200 shadow-md">
      <header className="font-semibold text-slate-50">Лента событий</header>
      {events.length === 0 ? (
        <p className="text-xs text-slate-400">Пока что событий нет — пригласите игроков или измените настройки комнаты.</p>
      ) : (
        <ol className="grid gap-3 text-xs">
          {events.map((event) => {
            const label = eventLabels[event.type] ?? event.type;
            const createdAt = new Date(event.createdAt).toLocaleTimeString();
            return (
              <li key={event.id} className="rounded-md border border-slate-800 bg-slate-900/50 p-3">
                <div className="flex items-center justify-between text-[11px] uppercase tracking-wide text-slate-400">
                  <span>{label}</span>
                  <time dateTime={event.createdAt}>{createdAt}</time>
                </div>
                {renderPayload(event)}
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}

function renderPayload(event: RoomTimelineEvent) {
  const payload = event.payload ?? {};
  const entries = Object.entries(payload);
  if (entries.length === 0) {
    return null;
  }

  return (
    <dl className="mt-2 grid gap-1 text-[11px] text-slate-300">
      {entries.map(([key, value]) => (
        <div key={`${event.id}-${key}`} className="flex items-center justify-between gap-3">
          <dt className="font-medium text-slate-400">{formatKey(key)}</dt>
          <dd className="max-w-[60%] truncate text-right text-slate-200">{formatValue(value)}</dd>
        </div>
      ))}
    </dl>
  );
}

function formatKey(key: string): string {
  return key
    .replace(/_/g, ' ')
    .split(' ')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

function formatValue(value: unknown): string {
  if (value === null) {
    return '—';
  }
  if (typeof value === 'object') {
    try {
      return JSON.stringify(value);
    } catch (error) {
      return '[object]';
    }
  }
  return String(value);
}
