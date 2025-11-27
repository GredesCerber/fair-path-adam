import Head from 'next/head';
import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'next-i18next';
import { serverSideTranslations } from 'next-i18next/serverSideTranslations';
import type {
  CreateFeedbackRequest,
  CreateFeedbackResponse,
  FeedbackEntry,
  FeedbackListResponse,
} from '@fairpath/shared';
import { FeedbackList } from '../components/feedback/FeedbackList';
import { FeedbackForm } from '../components/feedback/FeedbackForm';
import { FeedbackSummary } from '../components/feedback/FeedbackSummary';

const BACKEND_BASE =
  process.env.NEXT_PUBLIC_BACKEND_URL ?? 'http://localhost:4000';
const PAGE_SIZE = 10;
const MIN_MESSAGE_LENGTH = 10;
const MAX_MESSAGE_LENGTH = 2000;

export default function FeedbackPage() {
  const { t, i18n } = useTranslation('common');

  const [feedback, setFeedback] = useState<FeedbackEntry[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [totalCount, setTotalCount] = useState(0);
  const [averageRating, setAverageRating] = useState<number | null>(null);

  const fetchFeedback = useCallback(
    async ({
      cursor = null,
      append = false,
      silent = false,
    }: {
      cursor?: string | null;
      append?: boolean;
      silent?: boolean;
    } = {}) => {
      if (append) {
        setIsLoadingMore(true);
      } else if (!silent) {
        setIsLoading(true);
        setLoadError(null);
      }

      try {
        const params = new URLSearchParams();
        params.set('limit', String(PAGE_SIZE));
        if (cursor) {
          params.set('cursor', cursor);
        }

        const response = await fetch(
          `${BACKEND_BASE}/api/feedback?${params.toString()}`,
        );

        if (!response.ok) {
          throw new Error('load_failed');
        }

        const data = (await response.json()) as FeedbackListResponse;

        setFeedback((prev) =>
          append ? [...prev, ...data.feedback] : data.feedback,
        );
        setNextCursor(data.nextCursor);
        setTotalCount(data.totalCount ?? data.feedback.length);
        setAverageRating(
          typeof data.averageRating === 'number' ? data.averageRating : null,
        );
      } catch (error) {
        if (!append && !silent) {
          setLoadError(t('feedback.errors.load'));
        }
      } finally {
        if (append) {
          setIsLoadingMore(false);
        } else if (!silent) {
          setIsLoading(false);
        }
      }
    },
    [t],
  );

  useEffect(() => {
    void fetchFeedback();
  }, [fetchFeedback]);

  const handleLoadMore = useCallback(() => {
    if (!nextCursor || isLoadingMore) {
      return;
    }
    void fetchFeedback({ cursor: nextCursor, append: true });
  }, [fetchFeedback, isLoadingMore, nextCursor]);

  useEffect(() => {
    if (!formSuccess) {
      return;
    }
    const timer = window.setTimeout(() => setFormSuccess(null), 4000);
    return () => window.clearTimeout(timer);
  }, [formSuccess]);

  const handleSubmitFeedback = useCallback(
    async ({
      message,
      rating,
      authorName,
    }: {
      message: string;
      rating: number | null;
      authorName: string;
    }) => {
      setFormError(null);
      setFormSuccess(null);
      setIsSubmitting(true);

      const errorMessages: Record<string, string> = {
        message_required: t('feedback.errors.messageRequired'),
        message_too_short: t('feedback.errors.messageTooShort', {
          min: MIN_MESSAGE_LENGTH,
        }),
        message_too_long: t('feedback.errors.messageTooLong'),
        invalid_rating: t('feedback.errors.invalidRating'),
      };

      try {
        const headers: Record<string, string> = {
          'Content-Type': 'application/json',
        };
        if (typeof window !== 'undefined') {
          const token = window.localStorage.getItem('accessToken');
          if (token) {
            headers.Authorization = `Bearer ${token}`;
          }
        }

        const payload: CreateFeedbackRequest = {
          message,
        };

        if (typeof rating === 'number') {
          payload.rating = rating;
        }
        if (authorName) {
          payload.authorName = authorName;
        }

        const response = await fetch(`${BACKEND_BASE}/api/feedback`, {
          method: 'POST',
          headers,
          body: JSON.stringify(payload),
        });

        if (!response.ok) {
          const body = (await response.json().catch(() => null)) as
            | { error?: string }
            | null;
          const errorCode = body?.error ?? 'unknown';
          throw new Error(errorMessages[errorCode] ?? t('feedback.errors.submit'));
        }

        const { feedback: created } =
          (await response.json()) as CreateFeedbackResponse;

        setFeedback((prev) => [created, ...prev]);
        setTotalCount((prev) => prev + 1);
        setFormSuccess(t('feedback.form.success'));
        void fetchFeedback({ silent: true });
      } catch (error) {
        const messageText =
          error instanceof Error && error.message
            ? error.message
            : t('feedback.errors.submit');
        setFormError(messageText);
      } finally {
        setIsSubmitting(false);
      }
    },
    [fetchFeedback, t],
  );

  const isInitialLoading = isLoading && feedback.length === 0;
  const hasMore = Boolean(nextCursor);

  return (
    <>
      <Head>
        <title>{t('feedback.metaTitle')}</title>
      </Head>
      <main className="mx-auto min-h-screen max-w-5xl px-4 py-8">
        <header className="max-w-3xl">
          <h1 className="text-3xl font-bold text-slate-100">
            {t('feedback.title')}
          </h1>
          <p className="mt-2 text-sm text-slate-300">
            {t('feedback.subtitle')}
          </p>
        </header>

        <div className="mt-8 grid gap-6 lg:grid-cols-[2fr,1fr]">
          <section className="space-y-4">
            <FeedbackSummary
              title={t('feedback.summary.title')}
              totalCount={totalCount}
              averageRating={averageRating}
              isLoading={isInitialLoading}
              totalLabel={t('feedback.summary.total')}
              averageLabel={t('feedback.summary.average')}
              noReviewsLabel={t('feedback.summary.empty')}
            />

            <section className="space-y-4">
              <h2 className="text-lg font-semibold text-slate-100">
                {t('feedback.list.title')}
              </h2>
              {loadError ? (
                <div className="rounded-md border border-rose-500/60 bg-rose-950/50 px-3 py-2 text-sm text-rose-100">
                  {loadError}
                </div>
              ) : null}
              {isInitialLoading ? (
                <div className="rounded-xl border border-slate-800/60 bg-slate-900/60 p-6 text-center text-sm text-slate-400">
                  {t('feedback.list.loading')}
                </div>
              ) : (
                <FeedbackList
                  feedback={feedback}
                  isLoading={isLoadingMore}
                  onLoadMore={hasMore ? handleLoadMore : undefined}
                  hasMore={hasMore}
                  loadMoreLabel={t('feedback.list.loadMore')}
                  emptyLabel={t('feedback.list.empty')}
                  locale={i18n.language}
                />
              )}
            </section>
          </section>

          <aside className="space-y-4">
            <FeedbackForm
              labels={{
                title: t('feedback.form.title'),
                subtitle: t('feedback.form.subtitle'),
                nameLabel: t('feedback.form.nameLabel'),
                nameOptional: t('feedback.form.optional'),
                namePlaceholder: t('feedback.form.namePlaceholder'),
                ratingLabel: t('feedback.form.ratingLabel'),
                ratingOptional: t('feedback.form.optional'),
                ratingNone: t('feedback.form.ratingNone'),
                ratingHint: t('feedback.form.ratingHint'),
                messageLabel: t('feedback.form.messageLabel'),
                messagePlaceholder: t('feedback.form.messagePlaceholder'),
                submit: t('feedback.form.submit'),
                submitting: t('feedback.form.submitting'),
                counterLabel: (current, max) =>
                  t('feedback.form.counter', { current, max }),
                tooShortError: (min) =>
                  t('feedback.form.errors.tooShort', { min }),
              }}
              minLength={MIN_MESSAGE_LENGTH}
              maxLength={MAX_MESSAGE_LENGTH}
              onSubmit={handleSubmitFeedback}
              isSubmitting={isSubmitting}
              errorMessage={formError}
              successMessage={formSuccess}
            />
          </aside>
        </div>
      </main>
    </>
  );
}

export async function getStaticProps({ locale = 'ru' }) {
  return {
    props: {
      ...(await serverSideTranslations(locale, ['common'])),
    },
  };
}
