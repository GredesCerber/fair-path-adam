import type { PlayerState } from '@fairpath/shared/types/entities';
import { useTranslation } from 'next-i18next';
import Image from 'next/image';
import { Card } from '@fairpath/ui';

export interface LobbyProps {
  players: PlayerState[];
  roomCode: string;
  self?: PlayerState | null;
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
  onOpenSettings?: () => void;
  settingsDisabled?: boolean;
}

export const Lobby = ({
  players,
  roomCode,
  self,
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
  onOpenSettings,
  settingsDisabled
}: LobbyProps) => {
  const { t } = useTranslation('common');
  const activePlayers = players.filter((player) => player.status !== 'LEFT');
  const readyCount = activePlayers.filter((player) => player.isReady).length;
  const totalCount = activePlayers.length;
  const remainingToStart = readyThreshold != null ? Math.max(readyThreshold - readyCount, 0) : 0;
  const needsMoreReady = readyThreshold != null && remainingToStart > 0;
  const readyLabel = self?.isReady ? t('rooms.actions.unready') : t('rooms.actions.ready');
  const showReadyButton = Boolean(self && onToggleReady);
  const showHostControls = Boolean(hostActionsEnabled && (onStart || onToggleBot || onDeleteRoom || onOpenSettings));
  const readinessLine = readyThreshold != null
    ? needsMoreReady
      ? t('lobby.readyNeedMore', { count: remainingToStart })
      : t('lobby.readyAllSet')
    : t('lobby.waiting');
  const footerLine = readyThreshold != null && !needsMoreReady ? t('lobby.readyPrompt') : t('lobby.waiting');

  return (
    <Card data-testid="lobby-screen" title={t('lobby.title', { code: roomCode })}>
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1 text-xs text-slate-400">
          <p className="font-medium text-slate-200">{t('lobby.readySummary', { ready: readyCount, total: totalCount })}</p>
          <p>{readinessLine}</p>
          <p className="text-slate-500">{botEnabled ? t('lobby.botEnabled') : t('lobby.botDisabled')}</p>
        </div>
        {(showReadyButton || showHostControls) && (
          <div className="flex flex-wrap gap-2 text-xs">
            {showReadyButton && (
              <button
                type="button"
                onClick={onToggleReady}
                className="rounded bg-emerald-600 px-3 py-2 font-semibold text-emerald-50 shadow hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-50"
                disabled={readyDisabled}
              >
                {readyLabel}
              </button>
            )}
            {showHostControls && onOpenSettings && (
              <button
                type="button"
                onClick={onOpenSettings}
                className="rounded bg-slate-700 px-3 py-2 font-semibold text-slate-100 shadow hover:bg-slate-600 disabled:cursor-not-allowed disabled:opacity-60"
                disabled={Boolean(settingsDisabled) || Boolean(deleting)}
              >
                {t('rooms.actions.settings')}
              </button>
            )}
            {showHostControls && onStart && (
              <button
                type="button"
                onClick={onStart}
                className="rounded bg-indigo-600 px-3 py-2 font-semibold text-indigo-50 shadow hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
                disabled={startDisabled}
              >
                {t('rooms.actions.start')}
              </button>
            )}
            {showHostControls && onToggleBot && (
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
            {showHostControls && onDeleteRoom && (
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
        )}
      </div>
      <ul className="space-y-3">
        {players.map((player) => {
          const displayName = player.displayName || t('rooms.labels.noData');
          const initials = displayName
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
            <li className="flex items-center justify-between gap-3 rounded-md border border-white/5 bg-slate-900/60 p-3 text-sm" key={player.id}>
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
                  <span className="font-medium text-slate-100">{displayName}</span>
                  {player.nickname ? (
                    <span className="text-xs text-slate-500">@{player.nickname}</span>
                  ) : null}
                  {player.isHost ? (
                    <span className="text-xs uppercase text-secondary">{t('lobby.hostBadge')}</span>
                  ) : null}
                </div>
              </div>
              <span className={`text-xs uppercase ${statusClass}`}>{statusLabel}</span>
            </li>
          );
        })}
      </ul>
      <p className="mt-4 text-xs text-slate-400">{footerLine}</p>
    </Card>
  );
};
