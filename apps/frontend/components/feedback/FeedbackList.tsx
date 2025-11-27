import { useMemo } from 'react';
import type { FeedbackEntry } from '@fairpath/shared';
import clsx from 'clsx';
import { formatRelative } from 'lib/date';

export interface FeedbackListProps {
  feedback: FeedbackEntry[];
  isLoading?: boolean;
  onLoadMore?: () => void;
  hasMore?: boolean;
  loadMoreLabel: string;
  emptyLabel: string;
  locale?: string;
}

export function FeedbackList({
  feedback,
  isLoading = false,
  onLoadMore,
  hasMore = false,
  loadMoreLabel,
  emptyLabel,
  locale,
}: FeedbackListProps) {
  const items = useMemo(() => feedback ?? [], [feedback]);

  if (!isLoading && items.length === 0) {
    return (
      <div className="rounded-xl border border-slate-800/60 bg-slate-900/60 p-6 text-center text-sm text-slate-400">
        {emptyLabel}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <ul className="space-y-3">
        {items.map((entry) => (
          <li
            key={entry.id}
            className="rounded-xl border border-slate-800/70 bg-slate-900/60 p-5 shadow-inner shadow-slate-950/20"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div
                  className={clsx(
                    'flex h-10 w-10 items-center justify-center rounded-full border border-slate-700/60 bg-slate-800 text-sm font-semibold uppercase text-slate-200',
                    entry.authorAvatarUrl
                      ? 'overflow-hidden border-emerald-500/40'
                      : 'border-slate-700/60',
                  )}
                >
                  {entry.authorAvatarUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={entry.authorAvatarUrl}
                      alt={entry.authorName}
                      className="h-full w-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    entry.authorName
                      .split(' ')
                      .filter(Boolean)
                      .map((part) => part[0])
                      .join('')
                      .slice(0, 2)
                      .toUpperCase() || '–'
                  )}
                </div>
                <div className="flex flex-col">
                  <span className="text-sm font-semibold text-slate-100">
                    {entry.authorName}
                  </span>
                  <span className="text-xs text-slate-500">
                    {formatRelative(entry.createdAt, locale)}
                  </span>
                </div>
              </div>
              {typeof entry.rating === 'number' && (
                <div className="flex items-center gap-1 text-sm text-amber-300">
                  <span className="text-lg">★</span>
                  <span>{entry.rating}</span>
                </div>
              )}
            </div>
            <p className="mt-3 whitespace-pre-line text-sm text-slate-200">
              {entry.message}
            </p>
          </li>
        ))}
      </ul>
      {hasMore ? (
        <button
          type="button"
          onClick={onLoadMore}
          disabled={isLoading}
          className="w-full rounded-lg border border-slate-700 bg-slate-900/60 px-4 py-2 text-sm font-semibold text-slate-200 transition hover:border-slate-500 hover:text-white disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isLoading ? '…' : loadMoreLabel}
        </button>
      ) : null}
    </div>
  );
}
