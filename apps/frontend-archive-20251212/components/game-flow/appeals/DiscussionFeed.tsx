import { useState, useCallback, useMemo, type ChangeEvent } from 'react';
import type { RoundAppeal, PlayerState } from '@fairpath/shared';

import type { TranslateFn, ActionStatus, AppealCommentInput } from '../types';

export interface DiscussionFeedProps {
  appeal: RoundAppeal;
  players: PlayerState[];
  selfId: string | null;
  isHost: boolean;
  t: TranslateFn;
  onSubmitComment?: (input: AppealCommentInput) => Promise<boolean>;
  commentStatus: ActionStatus;
  roundNumber: number;
  showHeader?: boolean;
}

/**
 * Discussion feed with two-column message layout.
 * Shows avatar, name, role, and message with resolved indicators.
 * Composer fixed at bottom.
 */
export function DiscussionFeed({
  appeal,
  players,
  selfId,
  isHost,
  t,
  onSubmitComment,
  commentStatus,
  roundNumber,
  showHeader = true,
}: DiscussionFeedProps) {
  const [messageDraft, setMessageDraft] = useState('');
  const [composerError, setComposerError] = useState<string | null>(null);

  const resolvePlayerName = useCallback(
    (playerId: string | null | undefined, fallback?: string | null) => {
      if (!playerId) return fallback ?? t('gameFlow.appealPanel.unknownPlayer');
      const match =
        players.find((p) => p.id === playerId) ??
        players.find((p) => p.userId === playerId);
      return match?.displayName ?? match?.nickname ?? fallback ?? playerId;
    },
    [players, t],
  );

  const resolvePlayerRole = useCallback(
    (playerId: string | null | undefined): 'host' | 'appellant' | 'player' => {
      if (!playerId) return 'player';
      const player =
        players.find((p) => p.id === playerId) ??
        players.find((p) => p.userId === playerId);
      if (player?.isHost) return 'host';
      if (playerId === appeal.playerId) return 'appellant';
      return 'player';
    },
    [players, appeal.playerId],
  );

  const orderedMessages = useMemo(
    () =>
      [...appeal.discussion].sort(
        (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
      ),
    [appeal.discussion],
  );

  const handleSendMessage = useCallback(async () => {
    if (!onSubmitComment) return;
    const trimmed = messageDraft.trim();
    if (!trimmed) {
      setComposerError(t('gameFlow.errors.commentEmpty'));
      return;
    }
    setComposerError(null);
    const success = await onSubmitComment({
      appealId: appeal.id,
      roundNumber,
      message: trimmed,
    });
    if (success) {
      setMessageDraft('');
    }
  }, [appeal.id, messageDraft, onSubmitComment, roundNumber, t]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void handleSendMessage();
    }
  };

  const getRoleBadge = (role: 'host' | 'appellant' | 'player') => {
    switch (role) {
      case 'host':
        return (
          <span className="px-2 py-0.5 rounded-full text-[10px] uppercase tracking-wide bg-amber-500/20 text-amber-300 border border-amber-500/30">
            {t('lobby.hostBadge')}
          </span>
        );
      case 'appellant':
        return (
          <span className="px-2 py-0.5 rounded-full text-[10px] uppercase tracking-wide bg-phase-appeal/20 text-phase-appeal border border-phase-appeal/30">
            {t('gameFlow.appealDesktop.appellantBadge')}
          </span>
        );
      default:
        return null;
    }
  };

  const isDiscussionPhase = appeal.stage === 'DISCUSSION';
  const canSend = Boolean(onSubmitComment) && isDiscussionPhase;

  return (
    <div className="flex flex-col h-full">
      {showHeader ? (
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800/60">
          <div className="flex items-center gap-2">
            <svg
              className="w-5 h-5 text-emerald-400"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
              />
            </svg>
            <span className="text-sm font-semibold text-slate-200">
              {t('gameFlow.appealPanel.discussionHeading')}
            </span>
          </div>
          <span className="text-xs text-slate-500">
            {t('gameFlow.appealDesktop.messageCount', { count: orderedMessages.length })}
          </span>
        </div>
      ) : null}

      {/* Messages feed */}
      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
        {orderedMessages.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <svg
              className="w-12 h-12 text-slate-700 mb-3"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.5}
                d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
              />
            </svg>
            <p className="text-sm text-slate-500">
              {t('gameFlow.appealPanel.noMessages')}
            </p>
          </div>
        ) : (
          orderedMessages.map((msg) => {
            const authorName = resolvePlayerName(msg.authorId, msg.authorDisplayName);
            const role = resolvePlayerRole(msg.authorId);
            const isSelf = msg.authorId === selfId;
            const timestamp = new Date(msg.createdAt);
            const timeLabel = !Number.isNaN(timestamp.getTime())
              ? timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
              : '';

            return (
              <div
                key={msg.id}
                className={`grid grid-cols-[40px_1fr] gap-3 p-3 rounded-xl border transition-colors ${
                  isSelf
                    ? 'bg-emerald-500/5 border-emerald-500/20'
                    : 'bg-slate-900/50 border-slate-800/60 hover:border-slate-700/60'
                }`}
              >
                {/* Avatar column */}
                <div className="flex flex-col items-center">
                  <div
                    className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-semibold ${
                      role === 'host'
                        ? 'bg-amber-500/20 text-amber-300'
                        : role === 'appellant'
                          ? 'bg-phase-appeal/20 text-phase-appeal'
                          : 'bg-slate-700/50 text-slate-300'
                    }`}
                  >
                    {authorName.charAt(0).toUpperCase()}
                  </div>
                </div>

                {/* Content column */}
                <div className="min-w-0">
                  {/* Header */}
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <span className="font-medium text-sm text-slate-100 truncate">
                      {authorName}
                    </span>
                    {getRoleBadge(role)}
                    <span className="text-xs text-slate-500 ml-auto">{timeLabel}</span>
                  </div>

                  {/* Message */}
                  <p className="text-sm text-slate-200 whitespace-pre-wrap break-words">
                    {msg.message}
                  </p>

                  {/* Resolved indicator - reserved for future use when backend supports it */}
                  {'isResolved' in msg && (msg as { isResolved?: boolean }).isResolved && (
                    <div className="flex items-center gap-1.5 mt-2 text-xs text-emerald-400">
                      <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                        <path
                          fillRule="evenodd"
                          d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                          clipRule="evenodd"
                        />
                      </svg>
                      <span>{t('gameFlow.appealDesktop.messageResolved')}</span>
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Composer - sticky bottom */}
      {canSend && (
        <div className="sticky bottom-0 border-t border-slate-800/60 bg-slate-950/95 backdrop-blur-sm p-4">
          <div className="flex flex-col gap-2">
            <textarea
              className={`w-full rounded-xl border bg-slate-900/80 p-3 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-1 resize-none ${
                composerError
                  ? 'border-rose-500/50 focus:border-rose-500 focus:ring-rose-500/30'
                  : 'border-slate-700/60 focus:border-emerald-500 focus:ring-emerald-500/30'
              }`}
              rows={2}
              value={messageDraft}
              onChange={(e: ChangeEvent<HTMLTextAreaElement>) => {
                setMessageDraft(e.target.value);
                if (composerError) setComposerError(null);
              }}
              onKeyDown={handleKeyDown}
              placeholder={t('gameFlow.appealPanel.addMessagePlaceholder')}
              disabled={commentStatus.isPending}
            />
            <div className="flex items-center justify-between gap-2">
              <div className="flex-1">
                {composerError && (
                  <span className="text-xs text-rose-400">{composerError}</span>
                )}
                {commentStatus.error && !composerError && (
                  <span className="text-xs text-rose-400">{commentStatus.error}</span>
                )}
              </div>
              <button
                type="button"
                onClick={() => void handleSendMessage()}
                disabled={commentStatus.isPending || messageDraft.trim().length === 0}
                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 disabled:bg-slate-700 disabled:text-slate-500 text-white text-sm font-medium transition-colors"
              >
                {commentStatus.isPending ? (
                  <>
                    <svg
                      className="w-4 h-4 animate-spin"
                      fill="none"
                      viewBox="0 0 24 24"
                    >
                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                      />
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                      />
                    </svg>
                    <span>{t('gameFlow.appealPanel.messagePending')}</span>
                  </>
                ) : (
                  <>
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"
                      />
                    </svg>
                    <span>{t('gameFlow.appealPanel.sendMessage')}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
