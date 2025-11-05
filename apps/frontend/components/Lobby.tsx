import type { PlayerState } from '@fairpath/shared/types/entities';
import { useTranslation } from 'next-i18next';
import Image from 'next/image';
import {
  ExclamationTriangleIcon,
  LinkIcon,
  QuestionMarkCircleIcon,
  UserGroupIcon,
} from '@heroicons/react/24/outline';
import { Card } from '@fairpath/ui';

export interface LobbyProps {
  players: PlayerState[];
  spectators?: PlayerState[];
  roomCode: string;
  self?: PlayerState | null;
  isSpectator?: boolean;
  onToggleReady?: () => void;
  readyDisabled?: boolean;
  hostActionsEnabled?: boolean;
  onStart?: () => void;
  startDisabled?: boolean;
  onToggleBot?: () => void;
  botEnabled?: boolean;
  configUpdating?: boolean;
  readyThreshold?: number | null;
  onDeleteRoom?: () => void;
  deleteDisabled?: boolean;
  deleting?: boolean;
  onEndRoom?: () => void;
  endDisabled?: boolean;
  ending?: boolean;
  onOpenSettings?: () => void;
  settingsDisabled?: boolean;
}

export const Lobby = ({
  players,
  spectators = [],
  roomCode,
  self,
  isSpectator = false,
  onToggleReady,
  readyDisabled,
  hostActionsEnabled,
  onStart,
  startDisabled,
  onToggleBot,
  botEnabled = false,
  configUpdating = false,
  readyThreshold,
  onDeleteRoom,
  deleteDisabled,
  deleting,
  onEndRoom,
  endDisabled,
  ending,
  onOpenSettings,
  settingsDisabled,
}: LobbyProps) => {
  const { t } = useTranslation('common');
  const activePlayers = players.filter((player) => player.status !== 'LEFT');
  const readyCount = activePlayers.filter((player) => player.isReady).length;
  const totalCount = activePlayers.length;
  const remainingToStart =
    readyThreshold != null ? Math.max(readyThreshold - readyCount, 0) : 0;
  const needsMoreReady = readyThreshold != null && remainingToStart > 0;
  const readyLabel = self?.isReady
    ? t('rooms.actions.unready')
    : t('rooms.actions.ready');
  const showReadyButton = Boolean(self && onToggleReady && !isSpectator);
  const showHostControls = Boolean(
    (hostActionsEnabled && (onStart || onToggleBot || onOpenSettings)) ||
      onDeleteRoom ||
      onEndRoom,
  );
  const readinessLine =
    readyThreshold != null
      ? needsMoreReady
        ? t('lobby.readyNeedMore', { count: remainingToStart })
        : t('lobby.readyAllSet')
      : t('lobby.waiting');
  const footerLine =
    readyThreshold != null && !needsMoreReady
      ? t('lobby.readyPrompt')
      : t('lobby.waiting');

  const renderHostControls = () => {
    if (!showHostControls) return null;

    return (
      <div className="flex flex-wrap gap-2 text-xs">
        {onOpenSettings && (
          <button
            type="button"
            onClick={onOpenSettings}
            className="rounded border border-slate-600 px-3 py-2 font-semibold text-slate-100 shadow hover:border-slate-500 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
            disabled={Boolean(settingsDisabled) || Boolean(deleting)}
          >
            {t('rooms.actions.settings')}
          </button>
        )}
        {onStart && (
          <button
            type="button"
            onClick={onStart}
            className="rounded bg-indigo-600 px-3 py-2 font-semibold text-indigo-50 shadow hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
            disabled={startDisabled}
          >
            {t('rooms.actions.start')}
          </button>
        )}
        {onToggleBot && (
          <button
            type="button"
            onClick={onToggleBot}
            className="rounded bg-amber-600 px-3 py-2 font-semibold text-amber-50 shadow hover:bg-amber-500 disabled:cursor-not-allowed disabled:opacity-60"
            disabled={Boolean(startDisabled) || configUpdating}
          >
            {configUpdating
              ? t('rooms.actions.updatingBot')
              : botEnabled
                ? t('rooms.actions.disableBot')
                : t('rooms.actions.enableBot')}
          </button>
        )}
        {onEndRoom && (
          <button
            type="button"
            onClick={onEndRoom}
            className="rounded bg-slate-700 px-3 py-2 font-semibold text-slate-100 shadow hover:bg-slate-600 disabled:cursor-not-allowed disabled:opacity-60"
            disabled={Boolean(endDisabled) || Boolean(ending)}
          >
            {ending ? t('rooms.actions.ending') : t('rooms.actions.end')}
          </button>
        )}
        {onDeleteRoom && (
          <button
            type="button"
            onClick={onDeleteRoom}
            className="rounded bg-rose-600 px-3 py-2 font-semibold text-rose-50 shadow hover:bg-rose-500 disabled:cursor-not-allowed disabled:opacity-60"
            disabled={Boolean(deleteDisabled) || Boolean(deleting)}
          >
            {deleting ? t('rooms.actions.deleting') : t('rooms.actions.delete')}
          </button>
        )}
      </div>
    );
  };

  const renderReadyButton = () => {
    if (!showReadyButton) return null;

    return (
      <button
        type="button"
        onClick={onToggleReady}
        className="rounded bg-emerald-600 px-3 py-2 text-sm font-semibold text-emerald-50 shadow hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-50"
        disabled={readyDisabled}
      >
        {readyLabel}
      </button>
    );
  };

  const keyActions = (
    <div className="flex flex-col gap-3">
      <div className="rounded-md border border-emerald-800/60 bg-emerald-950/40 p-4 text-sm text-emerald-100">
        <div className="mb-2 flex items-center gap-2">
          <UserGroupIcon className="h-5 w-5" aria-hidden="true" />
          <span className="font-semibold">{t('lobby.summaryHeading')}</span>
        </div>
        <p className="text-emerald-200">
          {t('lobby.readySummary', { ready: readyCount, total: totalCount })}
        </p>
        <p className="text-emerald-300">{readinessLine}</p>
        <p className="text-xs text-emerald-400/80">
          {botEnabled ? t('lobby.botEnabled') : t('lobby.botDisabled')}
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          {renderReadyButton()}
          {renderHostControls()}
        </div>
      </div>

      {isSpectator ? (
        <div className="rounded-md border border-slate-700/50 bg-slate-900/70 p-3 text-xs text-slate-200">
          {t('lobby.spectatorNotice')}
        </div>
      ) : null}

      {needsMoreReady ? (
        <div className="flex items-center gap-2 rounded-md border border-amber-700/50 bg-amber-950/30 p-3 text-xs text-amber-200">
          <ExclamationTriangleIcon className="h-4 w-4" aria-hidden="true" />
          <span>{t('lobby.readyHint', { count: remainingToStart })}</span>
        </div>
      ) : (
        <div className="rounded-md border border-slate-700/60 bg-slate-900/60 p-3 text-xs text-slate-300">
          {footerLine}
        </div>
      )}

      <div className="grid gap-3 text-xs text-slate-300">
        <div className="flex items-center gap-2">
          <LinkIcon className="h-4 w-4" aria-hidden="true" />
          <span>{t('lobby.quickActions.shareLink')}</span>
        </div>
        <div className="flex items-center gap-2 text-slate-400">
          <QuestionMarkCircleIcon className="h-4 w-4" aria-hidden="true" />
          <span>{t('lobby.quickActions.walkthrough')}</span>
        </div>
      </div>
    </div>
  );

  return (
    <Card
      data-testid="lobby-screen"
      title={t('lobby.title', { code: roomCode })}
    >
      <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
        <div>
          <ul className="space-y-3">
            {players.map((player) => {
              const displayName =
                player.displayName || t('rooms.labels.noData');
              const initials =
                displayName
                  .split(' ')
                  .filter(Boolean)
                  .map((part) => part[0])
                  .join('')
                  .slice(0, 2)
                  .toUpperCase() || '?';
              const isActive = player.status !== 'LEFT';
              let statusClass = 'text-slate-500';
              let statusLabel = t('lobby.playerWaiting');

              if (!isActive) {
                statusClass = 'text-rose-400';
                statusLabel = t('lobby.playerLeft');
              } else if (player.status === 'DISCONNECTED') {
                statusClass = 'text-amber-400';
                statusLabel = t('lobby.playerDisconnected');
              } else if (player.isReady) {
                statusClass = 'text-emerald-400';
                statusLabel = t('lobby.playerReady');
              }

              return (
                <li
                  key={player.id}
                  className="flex items-center justify-between gap-3 rounded-md border border-white/5 bg-slate-900/60 p-3 text-sm"
                >
                  <div className="flex items-center gap-3">
                    {player.avatarUrl ? (
                      <Image
                        src={player.avatarUrl}
                        alt={displayName}
                        width={40}
                        height={40}
                        className="h-10 w-10 rounded-full border border-white/5 object-cover"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-800 text-xs font-semibold uppercase text-slate-200">
                        {initials}
                      </div>
                    )}
                    <div className="flex flex-col">
                      <span className="font-medium text-slate-100">
                        {displayName}
                      </span>
                      {player.nickname ? (
                        <span className="text-xs text-slate-500">
                          @{player.nickname}
                        </span>
                      ) : null}
                      {player.isHost ? (
                        <span className="text-xs uppercase text-secondary">
                          {t('lobby.hostBadge')}
                        </span>
                      ) : null}
                    </div>
                  </div>
                  <span className={`text-xs uppercase ${statusClass}`}>
                    {statusLabel}
                  </span>
                </li>
              );
            })}
          </ul>
          {spectators.length > 0 ? (
            <div className="mt-6">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                {t('lobby.spectatorsHeading', { count: spectators.length })}
              </h3>
              <ul className="mt-2 space-y-2">
                {spectators.map((spectator) => {
                  const displayName =
                    spectator.displayName || t('rooms.labels.noData');
                  const initials =
                    displayName
                      .split(' ')
                      .filter(Boolean)
                      .map((part) => part[0])
                      .join('')
                      .slice(0, 2)
                      .toUpperCase() || '?';

                  return (
                    <li
                      key={spectator.id}
                      className="flex items-center justify-between gap-3 rounded-md border border-white/5 bg-slate-900/40 p-2 text-xs text-slate-300"
                    >
                      <div className="flex items-center gap-3">
                        {spectator.avatarUrl ? (
                          <Image
                            src={spectator.avatarUrl}
                            alt={displayName}
                            width={32}
                            height={32}
                            className="h-8 w-8 rounded-full border border-white/5 object-cover"
                            referrerPolicy="no-referrer"
                          />
                        ) : (
                          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-800 text-[11px] font-semibold uppercase text-slate-200">
                            {initials}
                          </div>
                        )}
                        <div className="flex flex-col">
                          <span className="font-medium text-slate-100">
                            {displayName}
                          </span>
                          {spectator.nickname ? (
                            <span className="text-[11px] text-slate-500">
                              @{spectator.nickname}
                            </span>
                          ) : null}
                        </div>
                      </div>
                      <span className="text-[10px] uppercase tracking-wide text-slate-500">
                        {t('lobby.spectatorBadge')}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
          ) : null}
        </div>
        {keyActions}
      </div>
    </Card>
  );
};
