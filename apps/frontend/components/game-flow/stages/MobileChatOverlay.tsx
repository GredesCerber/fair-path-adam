import { Fragment, useEffect, useRef, useState } from 'react';
import type { RoundAppeal, PlayerState } from '@fairpath/shared';
import { Button, Card } from '@fairpath/ui';

import type { TranslateFn, ActionStatus, AppealCommentInput } from '../types';
import { DiscussionFeed } from '../appeals/DiscussionFeed';

export default function MobileChatOverlay({
  isOpen,
  unreadCount,
  onOpen,
  onClose,
  appeal,
  players,
  selfId,
  isHost,
  t,
  onSubmitAppealComment,
  commentStatus,
  roundNumber,
  visible = true,
}: {
  isOpen: boolean;
  unreadCount: number;
  onOpen: () => void;
  onClose: () => void;
  appeal: RoundAppeal;
  players: PlayerState[];
  selfId: string | null;
  isHost: boolean;
  t: TranslateFn;
  onSubmitAppealComment?: (input: AppealCommentInput) => Promise<boolean>;
  commentStatus: ActionStatus;
  roundNumber: number;
  visible?: boolean;
}) {
  const [internalOpen, setInternalOpen] = useState(isOpen);
  useEffect(() => setInternalOpen(isOpen), [isOpen]);
  const triggerRef = useRef<HTMLButtonElement | null>(null);

  if (!visible) return null;

  return (
    <>
      {/* Chat button - shown only on small screens */}
      <div className="fixed left-4 bottom-4 z-40 md:hidden">
        <button
          ref={triggerRef}
          type="button"
          onClick={() => {
            onOpen();
            setInternalOpen(true);
          }}
          className="relative inline-flex items-center justify-center w-14 h-14 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg"
          aria-label={t('gameFlow.appealPanel.openDiscussion')}
        >
          <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M21 10c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
          </svg>
          {unreadCount > 0 ? (
            <span className="absolute -top-1 -right-1 inline-flex items-center justify-center px-2 py-0.5 text-xs font-semibold bg-rose-500 rounded-full">
              {unreadCount}
            </span>
          ) : null}
        </button>
      </div>

      {/* Overlay dialog */}
      {internalOpen ? (
        <div className="fixed inset-0 z-50 md:hidden">
          <div className="absolute inset-0 bg-black/50" onClick={() => { onClose(); setInternalOpen(false); }} />
          <div className="absolute left-4 right-4 bottom-4 top-12">
            <Card className="h-full overflow-hidden bg-slate-950 text-slate-100 border border-slate-800 shadow-2xl">
              <div className="flex items-center justify-between p-3 border-b border-slate-800/80">
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-semibold">{t('gameFlow.appealPanel.discussionHeading')}</h3>
                  <span className="text-xs text-slate-400">{t('gameFlow.appealDesktop.messageCount', { count: appeal.discussion.length })}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Button variant="ghost" onClick={() => { onClose(); setInternalOpen(false); }}>
                    {t('actions.close')}
                  </Button>
                </div>
              </div>
              <div className="h-full">
                <DiscussionFeed
                  appeal={appeal}
                  players={players}
                  selfId={selfId}
                  isHost={isHost}
                  t={t}
                  onSubmitComment={onSubmitAppealComment}
                  commentStatus={commentStatus}
                  roundNumber={roundNumber}
                  showHeader={false}
                />
              </div>
            </Card>
          </div>
        </div>
      ) : null}
    </>
  );
}
