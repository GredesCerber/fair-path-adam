import type { RoomTimerState, RoomTimelineEvent } from '@fairpath/shared';
import { useTranslation } from 'next-i18next';

export interface RoomOverviewProps {
  hostName?: string | null;
  status?: string;
  phase?: string;
  timers: RoomTimerState;
  timeline: RoomTimelineEvent[];
  botEnabled?: boolean;
}

export function RoomOverview({ hostName, status, phase, timers, timeline, botEnabled = false }: RoomOverviewProps) {
  const { t, i18n } = useTranslation('common');
  const locale = resolveLocale(i18n.language);
  const translate = (key: string, fallback: string) => {
    const value = t(key);
    return value === key ? fallback : value;
  };

  const statusLabel = formatStatus(status ?? 'LOBBY', translate);
  const phaseLabel = formatPhase(phase ?? 'LOBBY', translate);

  const readyTimer = timers.ready ? renderTimer(translate('roomOverview.timers.ready', 'Ready'), timers.ready, locale) : null;
  const turnTimer = timers.turn ? renderTimer(translate('roomOverview.timers.turn', 'Turn'), timers.turn, locale) : null;
  const voteTimer = timers.vote ? renderTimer(translate('roomOverview.timers.vote', 'Vote'), timers.vote, locale) : null;

  const latestTimeline = timeline.length > 0 ? timeline[0] : null;

  return (
    <section className="grid gap-4 rounded-lg bg-slate-900/80 p-6 shadow-lg">
      <header className="flex flex-col gap-1">
        <h2 className="text-lg font-semibold text-slate-100">{translate('roomOverview.title', 'Room overview')}</h2>
        <p className="text-sm text-slate-400">
          {translate('roomOverview.statusLabel', 'Status:')}{' '}
          <span className="font-medium text-slate-200">{statusLabel}</span> ·{' '}
          {translate('roomOverview.phaseLabel', 'Phase:')}{' '}
          <span className="font-medium text-slate-200">{phaseLabel}</span>
        </p>
        {hostName ? (
          <p className="text-xs text-slate-500">{t('roomOverview.hostLabel', { name: hostName })}</p>
        ) : null}
        <p className={botEnabled ? 'text-xs text-emerald-400' : 'text-xs text-slate-500'}>
          {botEnabled
            ? translate('roomOverview.bot.enabled', 'FairBot is active for this room.')
            : translate('roomOverview.bot.disabled', 'FairBot is currently disabled.')}
        </p>
      </header>

      <div className="grid gap-3 text-xs text-slate-300 sm:grid-cols-2">
        {readyTimer}
        {turnTimer}
        {voteTimer}
      </div>

      {latestTimeline ? (
        <article className="rounded-md border border-slate-800 bg-slate-900/60 p-4 text-xs text-slate-200">
          <h3 className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
            {translate('roomOverview.timeline.latest', 'Latest event')}
          </h3>
          <p className="mt-1 font-medium">{formatEventType(latestTimeline.type, translate)}</p>
          <p className="mt-1 text-slate-400">
            {new Date(latestTimeline.createdAt).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })}
          </p>
        </article>
      ) : (
        <p className="text-xs text-slate-500">{translate('roomOverview.timeline.empty', 'No events yet — waiting for activity.')}</p>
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

function renderTimer(label: string, timer: { startedAt: string; expiresAt: string }, locale: string) {
  const started = new Date(timer.startedAt);
  const expires = new Date(timer.expiresAt);
  const totalMs = expires.getTime() - started.getTime();
  const remainingMs = expires.getTime() - Date.now();
  const progress = Math.max(0, Math.min(100, 100 - (remainingMs / totalMs) * 100));

  return (
    <div className="space-y-2 rounded-md border border-slate-800 bg-slate-900/60 p-3">
      <header className="flex items-center justify-between text-[11px] uppercase tracking-wide text-slate-500">
        <span>{label}</span>
        <span>{expires.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })}</span>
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

type TranslateFn = (key: string, fallback: string) => string;

function formatStatus(status: string, translate: TranslateFn): string {
  const fallback: Record<string, string> = {
    IN_GAME: 'In game',
    PAUSED: 'Paused',
    FINISHED: 'Finished',
    LOBBY: 'Lobby'
  };
  return translate(`roomOverview.status.${status}`, fallback[status] ?? status);
}

function formatPhase(phase: string, translate: TranslateFn): string {
  const fallback: Record<string, string> = {
    PROMPT: 'Prompt',
    RESPONSE_REVIEW: 'Review',
    SCORING: 'Scoring',
    ADVANCE: 'Next turn',
    FINISHED: 'Finished',
    LOBBY: 'Lobby'
  };
  return translate(`roomOverview.phase.${phase}`, fallback[phase] ?? phase);
}

function formatEventType(type: RoomTimelineEvent['type'], translate: TranslateFn): string {
  return translate(`timeline.events.${type}`, type);
}
