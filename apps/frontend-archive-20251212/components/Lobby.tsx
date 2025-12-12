import type { PlayerState } from '@fairpath/shared/types/entities';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'next-i18next';
import Image from 'next/image';
import {
  ExclamationTriangleIcon,
  ClipboardDocumentCheckIcon,
  ClipboardDocumentIcon,
  LinkIcon,
  LockClosedIcon,
  QrCodeIcon,
  QuestionMarkCircleIcon,
  UserGroupIcon,
} from '@heroicons/react/24/outline';
import { Card, Modal } from '@fairpath/ui';
import { QRCodeSVG } from 'qrcode.react';

export interface LobbyProps {
  players: PlayerState[];
  spectators?: PlayerState[];
  roomCode: string;
  self?: PlayerState | null;
  shareUrl?: string;
  isPrivateRoom?: boolean;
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
  shareUrl,
  isPrivateRoom = false,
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
  const readyRatio = totalCount > 0 ? Math.min(1, readyCount / totalCount) : 0;
  const readyPercent = Math.round(readyRatio * 100);
  const hostPlayer = players.find((player) => player.isHost) ?? null;
  const hostName =
    hostPlayer?.displayName ??
    hostPlayer?.nickname ??
    t('rooms.labels.noData');
  const readyProgressText = players.length
    ? t('lobby.readySummary', { ready: readyCount, total: totalCount })
    : t('lobby.waiting');
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied' | 'error'>('idle');
  const [showQr, setShowQr] = useState(false);
  const copyFeedback =
    copyStatus === 'copied'
      ? t('lobby.share.copySuccess')
      : copyStatus === 'error'
        ? t('lobby.share.copyError')
        : null;
  const shareDisabled = !shareUrl;
  const shareBadgeLabel = t(
    isPrivateRoom ? 'lobby.share.badges.private' : 'lobby.share.badges.public',
  );
  const shareBadgeClass = isPrivateRoom
    ? 'border-rose-500/40 bg-rose-500/10 text-rose-200'
    : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200';
  const CopyIcon = useMemo(
    () => (copyStatus === 'copied' ? ClipboardDocumentCheckIcon : ClipboardDocumentIcon),
    [copyStatus],
  );

  useEffect(() => {
    if (copyStatus === 'idle') return;
    const timeout = setTimeout(() => {
      setCopyStatus('idle');
    }, 2500);
    return () => clearTimeout(timeout);
  }, [copyStatus]);

  useEffect(() => {
    if (!shareUrl) {
      setShowQr(false);
      setCopyStatus('idle');
    }
  }, [shareUrl]);

  const handleCloseQr = useCallback(() => {
    setShowQr(false);
  }, []);

  useEffect(() => {
    if (!showQr) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        handleCloseQr();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showQr, handleCloseQr]);

  const handleCopyShareUrl = useCallback(async () => {
    if (!shareUrl) return;

    const writeClipboard = async () => {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
        return true;
      }
      return false;
    };

    try {
      const copiedViaNavigator = await writeClipboard();
      if (!copiedViaNavigator) {
        const textarea = document.createElement('textarea');
        textarea.value = shareUrl;
        textarea.setAttribute('readonly', '');
        textarea.style.position = 'absolute';
        textarea.style.left = '-9999px';
        document.body.appendChild(textarea);
        textarea.select();
        const copied = document.execCommand('copy');
        document.body.removeChild(textarea);
        if (!copied) throw new Error('execCommand failed');
      }
      setCopyStatus('copied');
    } catch {
      setCopyStatus('error');
    }
  }, [shareUrl]);

  const renderHostControls = () => {
    if (!showHostControls) return null;

    return (
      <div className="flex flex-wrap gap-2">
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

  return (
    <div data-testid="lobby-screen" className="space-y-6">
      <section className="rounded-2xl border border-slate-800/70 bg-slate-950/50 p-6 text-slate-100 shadow-inner shadow-slate-950/30">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2">
            <h2 className="text-2xl font-semibold lg:text-3xl">
              {t('lobby.title', { code: roomCode })}
            </h2>
            <p className="text-sm text-slate-300">{readinessLine}</p>
            <p className="text-xs text-slate-500">
              {t('lobby.hostBadge')}: {hostName}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center rounded-full border border-emerald-500/40 bg-emerald-500/10 px-4 py-1 text-xs font-semibold uppercase tracking-wide text-emerald-200">
              {readyProgressText}
            </span>
            <span className="text-xs text-slate-400">
              {botEnabled ? t('lobby.botEnabled') : t('lobby.botDisabled')}
            </span>
          </div>
        </div>
        {needsMoreReady ? (
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm text-amber-100">
            <ExclamationTriangleIcon className="h-5 w-5" aria-hidden="true" />
            <span>{t('lobby.readyHint', { count: remainingToStart })}</span>
          </div>
        ) : (
          <p className="mt-4 text-sm text-slate-300">{footerLine}</p>
        )}
      </section>

      <div className="grid gap-6 xl:grid-cols-[2fr_1fr]">
        <Card className="border border-slate-800/70 bg-slate-900/60 p-6 text-slate-100 shadow-inner shadow-slate-950/30">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-slate-300">
              <UserGroupIcon className="h-5 w-5" aria-hidden="true" />
              <h3 className="text-sm font-semibold uppercase tracking-wide">
                {t('lobby.playersHeading')}
              </h3>
            </div>
            <span className="text-xs text-slate-400">{readyProgressText}</span>
          </div>
          <ul className="mt-4 space-y-3">
            {players.map((player) => {
              const displayName = player.displayName || t('rooms.labels.noData');
              const initials =
                displayName
                  .split(' ')
                  .filter(Boolean)
                  .map((part) => part[0])
                  .join('')
                  .slice(0, 2)
                  .toUpperCase() || '?';
              const isActive = player.status !== 'LEFT';
              let statusClass = 'text-slate-400';
              let statusLabel = t('lobby.playerWaiting');

              if (!isActive) {
                statusClass = 'text-rose-300';
                statusLabel = t('lobby.playerLeft');
              } else if (player.status === 'DISCONNECTED') {
                statusClass = 'text-amber-300';
                statusLabel = t('lobby.playerDisconnected');
              } else if (player.isReady) {
                statusClass = 'text-emerald-300';
                statusLabel = t('lobby.playerReady');
              }

              return (
                <li
                  key={player.id}
                  className="rounded-xl border border-slate-800/60 bg-slate-900/70 p-4 shadow-sm shadow-slate-950/20"
                >
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      {player.avatarUrl ? (
                        <Image
                          src={player.avatarUrl}
                          alt={displayName}
                          width={44}
                          height={44}
                          className="h-11 w-11 rounded-full border border-slate-700/60 object-cover"
                          referrerPolicy="no-referrer"
                        />
                      ) : (
                        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-slate-800 text-xs font-semibold uppercase text-slate-200">
                          {initials}
                        </div>
                      )}
                      <div className="flex flex-col gap-1">
                        <span className="font-semibold text-slate-50">
                          {displayName}
                        </span>
                        {player.nickname ? (
                          <span className="text-xs text-slate-400">
                            @{player.nickname}
                          </span>
                        ) : null}
                        <div className="flex flex-wrap gap-2 text-[11px] uppercase tracking-wide text-slate-400">
                          {player.isHost ? (
                            <span className="rounded-full border border-indigo-500/40 bg-indigo-500/10 px-2 py-0.5 text-indigo-100">
                              {t('lobby.hostBadge')}
                            </span>
                          ) : null}
                          {player.isReady && isActive ? (
                            <span className="rounded-full border border-emerald-500/40 bg-emerald-500/10 px-2 py-0.5 text-emerald-200">
                              {t('lobby.playerReady')}
                            </span>
                          ) : null}
                        </div>
                      </div>
                    </div>
                    <span className={`text-xs font-semibold uppercase tracking-wide ${statusClass}`}>
                      {statusLabel}
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>

          {spectators.length > 0 ? (
            <div className="mt-6 border-t border-slate-800/60 pt-4">
              <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                {t('lobby.spectatorsHeading', { count: spectators.length })}
              </h4>
              <ul className="mt-3 space-y-2">
                {spectators.map((spectator) => {
                  const displayName = spectator.displayName || t('rooms.labels.noData');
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
                      className="flex items-center justify-between gap-3 rounded-lg border border-slate-800/60 bg-slate-900/60 p-3 text-xs text-slate-300"
                    >
                      <div className="flex items-center gap-3">
                        {spectator.avatarUrl ? (
                          <Image
                            src={spectator.avatarUrl}
                            alt={displayName}
                            width={36}
                            height={36}
                            className="h-9 w-9 rounded-full border border-slate-700/60 object-cover"
                            referrerPolicy="no-referrer"
                          />
                        ) : (
                          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-800 text-[11px] font-semibold uppercase text-slate-200">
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
        </Card>

        <div className="space-y-4">
          <Card className="border border-slate-800/70 bg-slate-900/60 p-6 text-slate-100 shadow-inner shadow-slate-950/30">
            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-300">
                  {t('lobby.actionsHeading')}
                </h3>
                <p className="mt-1 text-sm text-slate-300">{readinessLine}</p>
                {isSpectator ? (
                  <p className="mt-2 text-xs text-slate-400">
                    {t('lobby.spectatorNotice')}
                  </p>
                ) : null}
              </div>
              <div>
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>{readyProgressText}</span>
                  <span>{readyPercent}%</span>
                </div>
                <div
                  className="mt-2 h-2 rounded-full bg-slate-800/60"
                  role="progressbar"
                  aria-valuenow={readyPercent}
                  aria-valuemin={0}
                  aria-valuemax={100}
                >
                  <div
                    className="h-full rounded-full bg-emerald-400 transition-all"
                    style={{ width: `${readyPercent}%` }}
                  />
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                {renderReadyButton()}
                {renderHostControls()}
              </div>
              <p className="text-xs text-slate-500">{footerLine}</p>
            </div>
          </Card>

          <Card className="border border-slate-800/70 bg-slate-900/60 p-6 text-slate-100 shadow-inner shadow-slate-950/30">
            <div className="space-y-4">
              <header className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-2 text-slate-300">
                  <LinkIcon className="h-5 w-5" aria-hidden="true" />
                  <h3 className="text-sm font-semibold uppercase tracking-wide">
                    {t('lobby.share.title')}
                  </h3>
                </div>
                <span
                  className={`inline-flex items-center rounded-full border px-3 py-1 text-[10px] font-semibold uppercase tracking-wide ${shareBadgeClass}`}
                >
                  {shareBadgeLabel}
                </span>
              </header>
              <p className="text-xs text-slate-400">
                {shareDisabled ? t('lobby.share.missing') : t('lobby.share.description')}
              </p>
              <label className="block text-xs text-slate-400">
                {t('lobby.share.inputLabel')}
                <div className="mt-2 flex items-center gap-2">
                  <input
                    type="text"
                    value={shareUrl ?? ''}
                    readOnly
                    onFocus={(event) => event.target.select()}
                    className="w-full rounded-lg border border-slate-700 bg-slate-950/60 px-3 py-2 text-sm text-slate-100 focus:border-indigo-500 focus:outline-none"
                    aria-label={t('lobby.share.inputLabel')}
                  />
                </div>
              </label>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleCopyShareUrl}
                  className="inline-flex items-center gap-2 rounded bg-indigo-600 px-3 py-2 text-sm font-semibold text-indigo-50 shadow hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
                  disabled={shareDisabled}
                >
                  <CopyIcon className="h-5 w-5" aria-hidden="true" />
                  <span>
                    {copyStatus === 'copied'
                      ? t('lobby.share.copySuccess')
                      : t('lobby.share.copy')}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowQr((prev) => !prev)}
                  className="inline-flex items-center gap-2 rounded border border-slate-700 px-3 py-2 text-sm font-semibold text-slate-100 shadow hover:border-indigo-500 hover:text-indigo-100 disabled:cursor-not-allowed disabled:opacity-50"
                  disabled={shareDisabled}
                >
                  <QrCodeIcon className="h-5 w-5" aria-hidden="true" />
                  <span>
                    {showQr ? t('lobby.share.hideQr') : t('lobby.share.showQr')}
                  </span>
                </button>
              </div>
              {copyFeedback ? (
                <p
                  className={`text-xs ${copyStatus === 'error' ? 'text-rose-300' : 'text-emerald-300'}`}
                >
                  {copyFeedback}
                </p>
              ) : null}
              {isPrivateRoom ? (
                <div className="rounded-xl border border-rose-500/40 bg-rose-500/5 px-4 py-3 text-xs text-rose-100">
                  <div className="flex items-start gap-3">
                    <LockClosedIcon className="h-5 w-5 text-rose-200" aria-hidden="true" />
                    <div className="space-y-2">
                      <p className="text-sm font-semibold text-rose-50">
                        {t('lobby.share.privateConfirm.title')}
                      </p>
                      <p>{t('lobby.share.privateNotice')}</p>
                      <ul className="list-disc space-y-1 pl-4 text-rose-100/90">
                        <li>{t('lobby.share.privateConfirm.link')}</li>
                        <li>{t('lobby.share.privateConfirm.password')}</li>
                      </ul>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="rounded-xl border border-slate-800/60 bg-slate-950/40 px-4 py-3 text-xs text-slate-300">
                  <p className="text-sm font-semibold text-slate-100">
                    {t('lobby.share.publicHint.title')}
                  </p>
                  <p className="mt-1 text-slate-400">
                    {t('lobby.share.publicHint.description')}
                  </p>
                </div>
              )}
              <div className="flex items-center gap-2 pt-2 text-xs text-slate-400">
                <QuestionMarkCircleIcon className="h-5 w-5" aria-hidden="true" />
                <span>{t('lobby.quickActions.walkthrough')}</span>
              </div>
            </div>
          </Card>
        </div>
      </div>
      {showQr && shareUrl ? (
        <Modal open>
          <div
            className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/80 px-4 py-6"
            onClick={handleCloseQr}
          >
            <div
              className="relative w-full max-w-sm rounded-xl border border-white/10 bg-slate-900/95 p-6 text-slate-100 shadow-2xl"
              onClick={(event) => event.stopPropagation()}
            >
              <header className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs uppercase tracking-wide text-slate-500">
                    {t('lobby.share.title')}
                  </p>
                  <h2 id="lobby-share-qr-title" className="text-lg font-semibold text-slate-50">
                    {t('lobby.share.modalTitle')}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={handleCloseQr}
                  className="rounded-md bg-slate-800 px-3 py-1 text-xs font-semibold text-slate-200 hover:bg-slate-700"
                  aria-label={t('rooms.actions.close')}
                >
                  {t('rooms.actions.close')}
                </button>
              </header>
              <div className="mt-6 flex flex-col items-center gap-4">
                <div className="rounded-xl border border-slate-800/60 bg-slate-950/80 p-5">
                  <QRCodeSVG
                    value={shareUrl}
                    size={200}
                    bgColor="transparent"
                    fgColor="#f8fafc"
                  />
                </div>
                <p className="text-center text-xs text-slate-400">
                  {t('lobby.share.qrHelp')}
                </p>
                <span className="break-all rounded bg-slate-800/70 px-2 py-1 text-[11px] text-slate-300">
                  {shareUrl}
                </span>
              </div>
            </div>
          </div>
        </Modal>
      ) : null}
    </div>
  );
};
