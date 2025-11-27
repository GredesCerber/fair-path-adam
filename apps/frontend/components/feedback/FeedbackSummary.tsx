export interface FeedbackSummaryProps {
  title: string;
  totalCount: number;
  averageRating: number | null;
  isLoading?: boolean;
  totalLabel: string;
  averageLabel: string;
  noReviewsLabel: string;
}

export function FeedbackSummary({
  title,
  totalCount,
  averageRating,
  isLoading = false,
  totalLabel,
  averageLabel,
  noReviewsLabel,
}: FeedbackSummaryProps) {
  const hasData = totalCount > 0;

  return (
    <section className="rounded-xl border border-slate-800/70 bg-slate-900/60 p-6 shadow-inner shadow-slate-950/20">
      <h2 className="text-base font-semibold text-slate-100">{title}</h2>
      {isLoading ? (
        <p className="mt-2 text-sm text-slate-400">…</p>
      ) : hasData ? (
        <div className="mt-3 flex flex-wrap items-center gap-6">
          <div className="flex min-w-[120px] flex-col">
            <span className="text-sm text-slate-400">{totalLabel}</span>
            <span className="text-2xl font-semibold text-slate-100">
              {totalCount}
            </span>
          </div>
          {typeof averageRating === 'number' ? (
            <div className="flex min-w-[120px] flex-col">
              <span className="text-sm text-slate-400">{averageLabel}</span>
              <span className="text-2xl font-semibold text-amber-300">
                {averageRating.toFixed(1)}
              </span>
            </div>
          ) : null}
        </div>
      ) : (
        <p className="mt-2 text-sm text-slate-400">{noReviewsLabel}</p>
      )}
    </section>
  );
}
