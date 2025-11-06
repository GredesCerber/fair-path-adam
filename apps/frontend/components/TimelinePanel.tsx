import type { RoomTimelineEvent } from '@fairpath/shared';
import { useTranslation } from 'next-i18next';

interface TimelinePanelProps {
  events: RoomTimelineEvent[];
  loading?: boolean;
}

export function TimelinePanel({ events, loading = false }: TimelinePanelProps) {
  const { t, i18n } = useTranslation('common');
  const locale = resolveLocale(i18n.language);
  const translate = (key: string, fallback: string) => {
    const value = t(key);
    return value === key ? fallback : value;
  };

  if (loading) {
    return (
      <section className="flex h-full flex-col gap-2 rounded-lg bg-slate-900/70 p-4 text-sm text-slate-200 shadow-md">
        <header className="font-semibold text-slate-50">
          {translate('timeline.title', 'Timeline')}
        </header>
        <p className="text-xs text-slate-400">
          {translate('timeline.loading', 'Loading...')}
        </p>
      </section>
    );
  }

  return (
    <section className="flex h-full flex-col gap-2 rounded-lg bg-slate-900/70 p-4 text-sm text-slate-200 shadow-md">
      <header className="font-semibold text-slate-50">
        {translate('timeline.title', 'Timeline')}
      </header>
      {events.length === 0 ? (
        <p className="text-xs text-slate-400">
          {translate(
            'timeline.empty',
            'No events yet — invite players or adjust settings.',
          )}
        </p>
      ) : (
        <ol className="grid gap-3 text-xs">
          {events.map((event) => {
            const label = translate(
              `timeline.events.${event.type}`,
              event.type,
            );
            const createdAt = new Date(event.createdAt).toLocaleTimeString(
              locale,
              { hour: '2-digit', minute: '2-digit' },
            );
            return (
              <li
                key={event.id}
                className="rounded-md border border-slate-800 bg-slate-900/50 p-3"
              >
                <div className="flex items-center justify-between text-[11px] uppercase tracking-wide text-slate-400">
                  <span>{label}</span>
                  <time dateTime={event.createdAt}>{createdAt}</time>
                </div>
                {renderPayload(event, translate)}
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}

function resolveLocale(language: string) {
  switch (language) {
    case 'kz':
      return 'kk-KZ';
    case 'ru':
      return 'ru-RU';
    default:
      return 'en-US';
  }
}

type TranslateFn = (key: string, fallback: string) => string;

function renderPayload(event: RoomTimelineEvent, translate: TranslateFn) {
  const payload = event.payload ?? {};
  const entries = Object.entries(payload);
  if (entries.length === 0) {
    return null;
  }

  return (
    <dl className="mt-2 grid gap-1 text-[11px] text-slate-300">
      {entries.map(([key, value]) => (
        <div
          key={`${event.id}-${key}`}
          className="flex items-center justify-between gap-3"
        >
          <dt className="font-medium text-slate-400">
            {translate(`timeline.payload.keys.${key}`, formatKeyFallback(key))}
          </dt>
          <dd className="max-w-[60%] truncate text-right text-slate-200">
            {formatValue(value, translate)}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function formatKeyFallback(key: string): string {
  return key
    .replace(/_/g, ' ')
    .split(' ')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

function formatValue(value: unknown, translate: TranslateFn): string {
  if (value === null) {
    return translate('timeline.payload.empty', '--');
  }
  if (typeof value === 'object') {
    try {
      return JSON.stringify(value);
    } catch (error) {
      return translate('timeline.payload.unknown', '[object]');
    }
  }
  return String(value);
}
