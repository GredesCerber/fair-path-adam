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

export function RoomOverview({
  hostName,
  status,
  phase,
  timers,
  timeline,
  botEnabled = false,
}: RoomOverviewProps) {
  const { t, i18n } = useTranslation('common');
  const locale = resolveLocale(i18n.language);
  const translate = (key: string, fallback: string) => {
    const value = t(key);
    return value === key ? fallback : value;
  };

  const statusLabel = formatStatus(status ?? 'LOBBY', translate);
  const phaseLabel = formatPhase(phase ?? 'LOBBY', translate);

  const timerConfigs: Array<{
    key: keyof RoomTimerState;
    labelKey: string;
    fallback: string;
  }> = [
    { key: 'ready', labelKey: 'roomOverview.timers.ready', fallback: 'Ready' },
    {
      key: 'collect',
      labelKey: 'roomOverview.timers.collect',
      fallback: 'Collect',
    },
    {
      key: 'review',
      labelKey: 'roomOverview.timers.review',
      fallback: 'Review',
    },
    { key: 'break', labelKey: 'roomOverview.timers.break', fallback: 'Break' },
  ];

  const timersList = timerConfigs
    .map(({ key, labelKey, fallback }) => {
      const timer = timers[key];
      if (!timer) return null;
      return renderTimer(
        translate(labelKey, fallback),
        timer,
        locale,
        labelKey,
      );
    })
    .filter(Boolean);

  const latestTimeline = timeline.length > 0 ? timeline[0] : null;

  return (
    <section className="space-y-6 rounded-lg bg-slate-900/80 p-6 shadow-lg">
      <header className="flex flex-col gap-1">
        <h2 className="text-lg font-semibold text-slate-100">
          {translate('roomOverview.title', 'Room overview')}
        </h2>
        <p className="text-sm text-slate-400">
          {translate('roomOverview.statusLabel', 'Status:')}{' '}
          <span className="font-medium text-slate-200">{statusLabel}</span> ·{' '}
          {translate('roomOverview.phaseLabel', 'Phase:')}{' '}
          <span className="font-medium text-slate-200">{phaseLabel}</span>
        </p>
      </header>

      <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
        <div className="space-y-4">
          <article className="rounded-md border border-slate-800 bg-slate-900/60 p-4 text-sm text-slate-200">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-400">
              {translate('roomOverview.sectionStatus', 'What is happening')}
            </h3>
            <dl className="mt-3 space-y-2 text-xs text-slate-300">
              <div className="flex items-center justify-between">
                <dt>{translate('roomOverview.statusLabel', 'Status:')}</dt>
                <dd className="font-medium text-slate-100">{statusLabel}</dd>
              </div>
              <div className="flex items-center justify-between">
                <dt>{translate('roomOverview.phaseLabel', 'Phase:')}</dt>
                <dd className="font-medium text-slate-100">{phaseLabel}</dd>
              </div>
              {hostName ? (
                <div className="flex items-center justify-between">
                  <dt>{translate('roomOverview.hostLabel', 'Host:')}</dt>
                  <dd className="font-medium text-slate-100">{hostName}</dd>
                </div>
              ) : null}
              <div className="flex items-center justify-between text-xs">
                <dt>{translate('roomOverview.bot.label', 'FairBot')}</dt>
                <dd
                  className={botEnabled ? 'text-emerald-300' : 'text-slate-400'}
                >
                  {botEnabled
                    ? translate(
                        'roomOverview.bot.enabled',
                        'FairBot is active for this room.',
                      )
                    : translate(
                        'roomOverview.bot.disabled',
                        'FairBot is currently disabled.',
                      )}
                </dd>
              </div>
            </dl>
          </article>

          {timersList.length > 0 ? (
            <div className="space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                {translate('roomOverview.sectionTimers', 'Timers')}
              </h3>
              <div className="grid gap-3 text-xs text-slate-300 sm:grid-cols-2">
                {timersList}
              </div>
            </div>
          ) : null}
        </div>

        <aside className="space-y-3 text-xs text-slate-300">
          <div className="rounded-md border border-slate-800 bg-slate-900/60 p-4">
            <h3 className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              {translate('roomOverview.timeline.latest', 'Latest event')}
            </h3>
            {latestTimeline ? (
              <div>
                <p className="mt-2 font-medium text-slate-100">
                  {formatEventType(latestTimeline.type, translate)}
                </p>
                <p className="mt-1 text-slate-400">
                  {new Date(latestTimeline.createdAt).toLocaleTimeString(
                    locale,
                    { hour: '2-digit', minute: '2-digit' },
                  )}
                </p>
              </div>
            ) : (
              <p className="mt-2 text-slate-500">
                {translate(
                  'roomOverview.timeline.empty',
                  'No events yet — waiting for activity.',
                )}
              </p>
            )}
          </div>

          <div className="rounded-md border border-slate-800 bg-slate-900/60 p-4 text-slate-200">
            <h3 className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              {translate('roomOverview.quickHelp.title', 'Quick tips')}
            </h3>
            <ul className="mt-2 space-y-2 text-slate-300">
              <li>
                {translate(
                  'roomOverview.quickHelp.waiting',
                  'Mark yourself ready so the host can start sooner.',
                )}
              </li>
              <li>
                {translate(
                  'roomOverview.quickHelp.host',
                  'Hosts can review settings before starting via the “Settings” button.',
                )}
              </li>
              <li>
                {translate(
                  'roomOverview.quickHelp.share',
                  'Copy the room link from the browser bar and share it with friends.',
                )}
              </li>
            </ul>
          </div>
        </aside>
      </div>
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

function renderTimer(
  label: string,
  timer: { startedAt: string; expiresAt: string },
  locale: string,
  key?: string,
) {
  const started = new Date(timer.startedAt);
  const expires = new Date(timer.expiresAt);
  const totalMs = expires.getTime() - started.getTime();
  const remainingMs = expires.getTime() - Date.now();
  const progress = Math.max(
    0,
    Math.min(100, 100 - (remainingMs / totalMs) * 100),
  );

  return (
    <div
      key={key}
      className="space-y-2 rounded-md border border-slate-800 bg-slate-900/60 p-3"
    >
      <header className="flex items-center justify-between text-[11px] uppercase tracking-wide text-slate-500">
        <span>{label}</span>
        <span>
          {expires.toLocaleTimeString(locale, {
            hour: '2-digit',
            minute: '2-digit',
          })}
        </span>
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
    LOBBY: 'Lobby',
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
    LOBBY: 'Lobby',
  };
  return translate(`roomOverview.phase.${phase}`, fallback[phase] ?? phase);
}

function formatEventType(
  type: RoomTimelineEvent['type'],
  translate: TranslateFn,
): string {
  return translate(`timeline.events.${type}`, type);
}
