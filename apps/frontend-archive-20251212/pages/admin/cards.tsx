import Image from 'next/image';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { serverSideTranslations } from 'next-i18next/serverSideTranslations';
import { useTranslation } from 'next-i18next';
import {
  clearStoredAdminFlag,
  setStoredAdminFlag,
} from '../../lib/admin';

const BACKEND_BASE =
  process.env.NEXT_PUBLIC_BACKEND_URL ?? 'http://localhost:4200';

interface CardTranslation {
  id?: string;
  locale: 'ru' | 'kz';
  title: string;
  body: string;
}

interface Card {
  id: string;
  key: string;
  category: string;
  difficulty: number;
  tags: string[];
  pluginKey: string | null;
  impactHonesty: number;
  impactFairness: number;
  impactResponsibility: number;
  imageUrl: string | null;
  payload: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
  translations: CardTranslation[];
}

type CardFormData = {
  key: string;
  category: string;
  difficulty: number;
  tags: string;
  pluginKey: string | null;
  impactHonesty: number;
  impactFairness: number;
  impactResponsibility: number;
  imageUrl: string | null;
  payload?: Record<string, unknown>;
  translations: {
    ru: { title: string; body: string };
    kz: { title: string; body: string };
  };
};

export default function AdminCards() {
  const { t } = useTranslation('common');
  const [cards, setCards] = useState<Card[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [checkingAdmin, setCheckingAdmin] = useState<boolean>(true);
  const [isModalOpen, setModalOpen] = useState(false);
  const [editingCard, setEditingCard] = useState<Card | null>(null);
  const [filterCategory, setFilterCategory] = useState<string>('');
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const createInitialFormData = (): CardFormData => ({
    key: '',
    category: 'HONESTY',
    difficulty: 1,
    tags: '',
    pluginKey: null,
    impactHonesty: 0,
    impactFairness: 0,
    impactResponsibility: 0,
    imageUrl: null,
    translations: {
      ru: { title: '', body: '' },
      kz: { title: '', body: '' },
    },
  });

  const [formData, setFormData] = useState<CardFormData>(() =>
    createInitialFormData(),
  );

  function resetFormState() {
    setFormData(createInitialFormData());
    setEditingCard(null);
  }

  function closeModal() {
    resetFormState();
    setModalOpen(false);
  }

  function openCreateModal() {
    resetFormState();
    setModalOpen(true);
  }

  const loadCards = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const accessToken =
        typeof window !== 'undefined'
          ? window.localStorage.getItem('accessToken')
          : null;

      if (!accessToken) {
        throw new Error(t('admin.cards.messages.authRequired'));
      }

      const headers: HeadersInit = {
        Authorization: `Bearer ${accessToken}`,
      };

      const res = await fetch(`${BACKEND_BASE}/api/cards`, {
        headers,
        credentials: 'include',
      });

      if (!res.ok) {
        throw new Error(t('admin.cards.messages.loadError'));
      }

      const data = await res.json();
      // Normalize server response so UI always renders DB-backed values in consistent shapes.
      const normalizedCards: Card[] = (data.cards || []).map(
        (raw: Partial<Card>) => {
          const rawTags = raw?.tags as unknown;
          const tags: string[] = Array.isArray(rawTags)
            ? rawTags.filter((tag): tag is string => typeof tag === 'string')
            : typeof rawTags === 'string'
              ? rawTags
                  .split(',')
                  .map((tag) => tag.trim())
                  .filter(Boolean)
              : [];

          return {
            ...raw,
            tags,
            payload:
              (raw?.payload as Record<string, unknown> | undefined) ?? {},
            translations: Array.isArray(raw?.translations)
              ? raw.translations
              : [],
          } as Card;
        },
      );
      setCards(normalizedCards);
    } catch (err) {
      console.error('Failed to load cards:', err);
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    let cancelled = false;

    const verifyAdmin = async () => {
      setCheckingAdmin(true);

      let token: string | null = null;
      try {
        token = window.localStorage.getItem('accessToken');
      } catch {
        token = null;
      }

      if (!token) {
        if (!cancelled) {
          clearStoredAdminFlag();
          setIsAdmin(false);
          setError(t('admin.cards.messages.authRequired'));
          setLoading(false);
          setCheckingAdmin(false);
        }
        return;
      }

      try {
        const response = await fetch(`${BACKEND_BASE}/api/profile`, {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${token}`,
          },
          credentials: 'include',
        });

        if (response.status === 401) {
          if (!cancelled) {
            clearStoredAdminFlag();
            setIsAdmin(false);
            setError(t('admin.cards.messages.authRequired'));
            setLoading(false);
          }
          return;
        }

        if (response.status === 403) {
          if (!cancelled) {
            setStoredAdminFlag(false);
            setIsAdmin(false);
            setError(t('admin.cards.messages.forbidden'));
            setLoading(false);
          }
          return;
        }

        if (!response.ok) {
          if (!cancelled) {
            setIsAdmin(false);
            setError(t('admin.cards.messages.loadError'));
            setLoading(false);
          }
          return;
        }

        const json = await response.json();
        const adminFlag = Boolean(json?.profile?.isAdmin);
        setStoredAdminFlag(adminFlag);

        if (cancelled) {
          return;
        }

        setIsAdmin(adminFlag);

        if (!adminFlag) {
          setError(t('admin.cards.messages.forbidden'));
          setLoading(false);
          return;
        }

        await loadCards();
      } catch (adminError) {
        if (!cancelled) {
          console.error('Failed to verify admin access', adminError);
          setIsAdmin(false);
          setError(t('admin.cards.messages.loadError'));
          setLoading(false);
        }
      } finally {
        if (!cancelled) {
          setCheckingAdmin(false);
        }
      }
    };

    void verifyAdmin();

    return () => {
      cancelled = true;
    };
  }, [loadCards, t]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccessMessage(null);

    // Validate that at least one translation is provided
    if (!formData.translations.ru.title && !formData.translations.kz.title) {
      setError('At least one translation is required');
      return;
    }

    try {
      const url = editingCard
        ? `${BACKEND_BASE}/api/cards/${editingCard.id}`
        : `${BACKEND_BASE}/api/cards`;

      const method = editingCard ? 'PUT' : 'POST';

      const accessToken =
        typeof window !== 'undefined'
          ? window.localStorage.getItem('accessToken')
          : null;

      if (!accessToken) {
        setError(t('admin.cards.messages.authRequired'));
        return;
      }

      // Convert form data to API format
      const translations = [];
      if (formData.translations.ru.title) {
        translations.push({
          locale: 'ru',
          title: formData.translations.ru.title,
          body: formData.translations.ru.body,
        });
      }
      if (formData.translations.kz.title) {
        translations.push({
          locale: 'kz',
          title: formData.translations.kz.title,
          body: formData.translations.kz.body,
        });
      }

      const requestBody = {
        key: formData.key,
        category: formData.category,
        difficulty: formData.difficulty,
        tags: formData.tags,
        pluginKey: formData.pluginKey,
        impactHonesty: formData.impactHonesty,
        impactFairness: formData.impactFairness,
        impactResponsibility: formData.impactResponsibility,
        imageUrl: formData.imageUrl,
        payload: formData.payload,
        translations,
      };

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        credentials: 'include',
        body: JSON.stringify(requestBody),
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(
          errData.error || (editingCard ? 'update_failed' : 'create_failed'),
        );
      }

      const successMsg = editingCard
        ? t('admin.cards.messages.updated')
        : t('admin.cards.messages.success');

      setSuccessMessage(successMsg);
      await loadCards();
      closeModal();

      setTimeout(() => setSuccessMessage(null), 3000);
    } catch (err) {
      const errorMsg = editingCard
        ? t('admin.cards.messages.updateError', {
            message: err instanceof Error ? err.message : String(err),
          })
        : t('admin.cards.messages.error', {
            message: err instanceof Error ? err.message : String(err),
          });
      setError(errorMsg);
    }
  }

  async function handleDelete(cardId: string) {
    if (!confirm(t('admin.cards.actions.confirmDelete'))) {
      return;
    }

    try {
      setError(null);
      const accessToken =
        typeof window !== 'undefined'
          ? window.localStorage.getItem('accessToken')
          : null;

      if (!accessToken) {
        setError(t('admin.cards.messages.authRequired'));
        return;
      }

      const res = await fetch(`${BACKEND_BASE}/api/cards/${cardId}`, {
        method: 'DELETE',
        credentials: 'include',
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });

      if (!res.ok) {
        throw new Error('delete_failed');
      }

      setSuccessMessage(t('admin.cards.messages.deleted'));
      await loadCards();

      setTimeout(() => setSuccessMessage(null), 3000);
    } catch (err) {
      setError(
        t('admin.cards.messages.deleteError', {
          message: err instanceof Error ? err.message : String(err),
        }),
      );
    }
  }

  function handleEdit(card: Card) {
    setEditingCard(card);

    const ruTranslation = card.translations?.find((t) => t.locale === 'ru');
    const kzTranslation = card.translations?.find((t) => t.locale === 'kz');

    setFormData({
      key: card.key,
      category: card.category,
      difficulty: card.difficulty,
      tags: Array.isArray(card.tags)
        ? card.tags.join(', ')
        : typeof card.tags === 'string'
          ? card.tags
          : '',
      pluginKey: card.pluginKey,
      impactHonesty: card.impactHonesty,
      impactFairness: card.impactFairness,
      impactResponsibility: card.impactResponsibility,
      imageUrl: card.imageUrl,
      payload: card.payload,
      translations: {
        ru: {
          title: ruTranslation?.title || '',
          body: ruTranslation?.body || '',
        },
        kz: {
          title: kzTranslation?.title || '',
          body: kzTranslation?.body || '',
        },
      },
    });
    setModalOpen(true);
  }

  const filteredCards = cards.filter((card) => {
    if (filterCategory && card.category !== filterCategory) return false;
    return true;
  });

  // Helper to get display title
  const getCardTitle = (card: Card, locale: 'ru' | 'kz' = 'ru') => {
    const translation = card.translations?.find((t) => t.locale === locale);
    return translation?.title || card.key;
  };

  const getCardBody = (card: Card, locale: 'ru' | 'kz' = 'ru') => {
    const translation = card.translations?.find((t) => t.locale === locale);
    return translation?.body || '';
  };

  const panelClass =
    'rounded-2xl border border-white/10 bg-white/5 p-6 shadow-xl backdrop-blur';
  const inputClass =
    'w-full rounded-xl border border-white/10 bg-slate-950/60 px-4 py-2 text-sm text-slate-100 placeholder-slate-400 focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-500/40';
  const selectClass = `${inputClass} pr-10`;
  const chipClass =
    'inline-flex items-center gap-2 rounded-full border border-white/10 bg-slate-900/60 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-slate-200';
  const primaryButton =
    'inline-flex items-center justify-center rounded-lg bg-sky-500 px-4 py-2 text-sm font-semibold text-slate-950 transition-colors hover:bg-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-500/40';
  const secondaryButton =
    'inline-flex items-center justify-center rounded-lg border border-white/10 bg-slate-900/60 px-4 py-2 text-sm font-semibold text-slate-200 transition-colors hover:border-sky-400 hover:text-white focus:outline-none focus:ring-2 focus:ring-sky-500/40';
  const actionButton =
    'inline-flex items-center justify-center rounded-lg px-3 py-1 text-sm font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-sky-500/40';
  const warningButton = `${actionButton} bg-amber-500 text-slate-950 hover:bg-amber-400`;
  const dangerButton = `${actionButton} bg-rose-500 text-white hover:bg-rose-400`;
  const successBanner =
    'rounded-xl border border-emerald-400/40 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-100';
  const errorBanner =
    'rounded-xl border border-rose-400/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-100';
  const subtleText = 'text-sm text-slate-300';

  if (checkingAdmin) {
    return (
      <main className="mx-auto flex min-h-screen max-w-4xl items-center justify-center px-4 py-10 text-slate-200">
        <p>{t('admin.cards.messages.checking')}</p>
      </main>
    );
  }

  if (isAdmin === false) {
    return (
      <main className="mx-auto flex min-h-screen max-w-3xl items-center justify-center px-4 py-10">
        <div className="space-y-4 rounded-xl border border-rose-500/40 bg-rose-900/30 p-6 text-sm text-rose-100">
          <h1 className="text-lg font-semibold text-white">
            {t('admin.cards.title')}
          </h1>
          <p>{error ?? t('admin.cards.messages.forbidden')}</p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              href="/"
              className="inline-flex items-center justify-center rounded-md border border-rose-400/40 px-4 py-2 text-sm font-semibold text-rose-100 transition hover:border-rose-300 hover:text-white"
            >
              {t('nav.rooms')}
            </Link>
            <Link
              href="/auth/login"
              className="inline-flex items-center justify-center rounded-md bg-rose-500 px-4 py-2 text-sm font-semibold text-white shadow hover:bg-rose-400"
            >
              {t('nav.login')}
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <div className="space-y-6 py-6">
      <section className={`${panelClass} space-y-4`}>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-2">
            <h1 className="text-3xl font-semibold text-white">
              {t('admin.cards.title')}
            </h1>
            <p className={subtleText}>{t('admin.cards.subtitle')}</p>
          </div>
          <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:items-center sm:justify-end">
            <button onClick={openCreateModal} className={primaryButton}>
              {t('admin.cards.actions.create')}
            </button>
            <select
              value={filterCategory}
              onChange={(event) => setFilterCategory(event.target.value)}
              className={`${selectClass} min-w-[200px]`}
            >
              <option value="">
                {t('admin.cards.list.filter.all')} (
                {t('admin.cards.form.category')})
              </option>
              <option value="HONESTY">
                {t('admin.cards.categories.HONESTY')}
              </option>
              <option value="FAIRNESS">
                {t('admin.cards.categories.FAIRNESS')}
              </option>
              <option value="RESPONSIBILITY">
                {t('admin.cards.categories.RESPONSIBILITY')}
              </option>
            </select>
          </div>
        </div>

        {successMessage ? (
          <div className={successBanner}>{successMessage}</div>
        ) : null}
        {error ? <div className={errorBanner}>{error}</div> : null}
      </section>

      {isModalOpen ? (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/70 px-4 py-8 backdrop-blur-sm"
          onClick={closeModal}
        >
          <div
            className="relative max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-3xl border border-white/10 bg-slate-950/95 p-6 shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              onClick={closeModal}
              className="absolute right-4 top-4 rounded-full border border-white/10 bg-slate-900/80 p-2 text-sm font-semibold text-slate-300 transition hover:border-sky-400 hover:text-white focus:outline-none focus:ring-2 focus:ring-sky-500/40"
              aria-label={t('admin.cards.form.cancel')}
            >
              ×
            </button>
            <div className="space-y-6">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="text-xl font-semibold text-white">
                    {editingCard
                      ? t('admin.cards.form.update')
                      : t('admin.cards.form.submit')}
                  </h2>
                </div>
                {editingCard ? (
                  <span className="text-xs uppercase tracking-wide text-slate-500">
                    ID: {editingCard.id}
                  </span>
                ) : null}
              </div>

              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-slate-200">
                      Card Key *{' '}
                      <span className="text-xs text-slate-400">
                        (unique identifier)
                      </span>
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.key}
                      onChange={(event) =>
                        setFormData({ ...formData, key: event.target.value })
                      }
                      className={inputClass}
                      placeholder="e.g. honesty-example-1"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-slate-200">
                      {t('admin.cards.form.category')}
                    </label>
                    <select
                      value={formData.category}
                      onChange={(event) =>
                        setFormData({
                          ...formData,
                          category: event.target.value,
                        })
                      }
                      className={selectClass}
                    >
                      <option value="HONESTY">
                        {t('admin.cards.categories.HONESTY')}
                      </option>
                      <option value="FAIRNESS">
                        {t('admin.cards.categories.FAIRNESS')}
                      </option>
                      <option value="RESPONSIBILITY">
                        {t('admin.cards.categories.RESPONSIBILITY')}
                      </option>
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-slate-200">
                      {t('admin.cards.form.difficulty')}
                    </label>
                    <input
                      type="number"
                      min="1"
                      max="5"
                      value={formData.difficulty}
                      onChange={(event) =>
                        setFormData({
                          ...formData,
                          difficulty: parseInt(event.target.value, 10),
                        })
                      }
                      className={inputClass}
                    />
                  </div>
                </div>

                {/* Russian Translation */}
                <div className="space-y-3 rounded-xl border border-sky-500/30 bg-sky-500/5 p-4">
                  <h3 className="text-sm font-semibold text-sky-300 uppercase tracking-wide">
                    🇷🇺 Русский (Russian)
                  </h3>
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-slate-200">
                      {t('admin.cards.form.title')}
                    </label>
                    <input
                      type="text"
                      value={formData.translations.ru.title}
                      onChange={(event) =>
                        setFormData({
                          ...formData,
                          translations: {
                            ...formData.translations,
                            ru: {
                              ...formData.translations.ru,
                              title: event.target.value,
                            },
                          },
                        })
                      }
                      className={inputClass}
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-slate-200">
                      {t('admin.cards.form.prompt')}
                    </label>
                    <textarea
                      rows={5}
                      value={formData.translations.ru.body}
                      onChange={(event) =>
                        setFormData({
                          ...formData,
                          translations: {
                            ...formData.translations,
                            ru: {
                              ...formData.translations.ru,
                              body: event.target.value,
                            },
                          },
                        })
                      }
                      className={`${inputClass} min-h-[120px]`}
                    />
                  </div>
                </div>

                {/* Kazakh Translation */}
                <div className="space-y-3 rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-4">
                  <h3 className="text-sm font-semibold text-emerald-300 uppercase tracking-wide">
                    🇰🇿 Қазақша (Kazakh)
                  </h3>
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-slate-200">
                      {t('admin.cards.form.title')}
                    </label>
                    <input
                      type="text"
                      value={formData.translations.kz.title}
                      onChange={(event) =>
                        setFormData({
                          ...formData,
                          translations: {
                            ...formData.translations,
                            kz: {
                              ...formData.translations.kz,
                              title: event.target.value,
                            },
                          },
                        })
                      }
                      className={inputClass}
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-slate-200">
                      {t('admin.cards.form.prompt')}
                    </label>
                    <textarea
                      rows={5}
                      value={formData.translations.kz.body}
                      onChange={(event) =>
                        setFormData({
                          ...formData,
                          translations: {
                            ...formData.translations,
                            kz: {
                              ...formData.translations.kz,
                              body: event.target.value,
                            },
                          },
                        })
                      }
                      className={`${inputClass} min-h-[120px]`}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-200">
                    {t('admin.cards.form.imageUrl')}
                  </label>
                  <input
                    type="url"
                    value={formData.imageUrl ?? ''}
                    onChange={(event) =>
                      setFormData({
                        ...formData,
                        imageUrl: event.target.value || null,
                      })
                    }
                    placeholder={t('admin.cards.form.imageUrlPlaceholder')}
                    className={inputClass}
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-200">
                    {t('admin.cards.form.tags')}
                  </label>
                  <input
                    type="text"
                    value={formData.tags}
                    onChange={(event) =>
                      setFormData({ ...formData, tags: event.target.value })
                    }
                    className={inputClass}
                    placeholder="e.g. school, teamwork"
                  />
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-slate-200">
                      {t('admin.cards.form.impact.honesty')}
                    </label>
                    <input
                      type="number"
                      min="0"
                      max="10"
                      value={formData.impactHonesty}
                      onChange={(event) =>
                        setFormData({
                          ...formData,
                          impactHonesty: parseInt(event.target.value, 10),
                        })
                      }
                      className={inputClass}
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-slate-200">
                      {t('admin.cards.form.impact.fairness')}
                    </label>
                    <input
                      type="number"
                      min="0"
                      max="10"
                      value={formData.impactFairness}
                      onChange={(event) =>
                        setFormData({
                          ...formData,
                          impactFairness: parseInt(event.target.value, 10),
                        })
                      }
                      className={inputClass}
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-slate-200">
                      {t('admin.cards.form.impact.responsibility')}
                    </label>
                    <input
                      type="number"
                      min="0"
                      max="10"
                      value={formData.impactResponsibility}
                      onChange={(event) =>
                        setFormData({
                          ...formData,
                          impactResponsibility: parseInt(
                            event.target.value,
                            10,
                          ),
                        })
                      }
                      className={inputClass}
                    />
                  </div>
                </div>

                <div className="flex flex-wrap gap-3">
                  <button type="submit" className={primaryButton}>
                    {editingCard
                      ? t('admin.cards.form.update')
                      : t('admin.cards.form.submit')}
                  </button>
                  <button
                    type="button"
                    onClick={closeModal}
                    className={secondaryButton}
                  >
                    {t('admin.cards.form.cancel')}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      ) : null}

      <section className={panelClass}>
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-xl font-semibold text-white">
            {t('admin.cards.list.title')}
          </h2>
          <span className="text-xs uppercase tracking-wide text-slate-400">
            {filteredCards.length} / {cards.length}
          </span>
        </div>

        {loading ? (
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            {[0, 1, 2, 3].map((key) => (
              <div
                key={key}
                className="h-40 animate-pulse rounded-xl border border-white/10 bg-slate-900/40"
              />
            ))}
          </div>
        ) : null}

        {!loading && filteredCards.length === 0 ? (
          <div className="mt-6 rounded-xl border border-dashed border-white/10 bg-slate-900/40 p-6 text-center text-sm text-slate-300">
            {t('admin.cards.list.empty')}
          </div>
        ) : null}

        {!loading && filteredCards.length > 0 ? (
          <div className="mt-6 grid gap-4">
            {filteredCards.map((card) => (
              <article
                key={card.id}
                className="rounded-xl border border-white/10 bg-slate-900/60 p-5 shadow-sm transition-colors hover:border-sky-400/40"
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-lg font-semibold text-white">
                        {getCardTitle(card, 'ru')}
                      </h3>
                      <span className={chipClass}>
                        {t(`admin.cards.categories.${card.category}`)}
                      </span>
                      <span className={chipClass}>
                        {t('admin.cards.form.difficulty')}: {card.difficulty}
                      </span>
                      <span className="text-xs text-slate-400">
                        ({card.key})
                      </span>
                    </div>

                    <div className="space-y-2">
                      <div className="rounded-lg border border-sky-500/20 bg-sky-500/5 p-3">
                        <p className="text-xs font-semibold text-sky-300 mb-1">
                          🇷🇺 RU:
                        </p>
                        <p className="text-sm leading-relaxed text-slate-200">
                          {getCardBody(card, 'ru')}
                        </p>
                      </div>
                      <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-3">
                        <p className="text-xs font-semibold text-emerald-300 mb-1">
                          🇰🇿 KZ:
                        </p>
                        <p className="text-sm leading-relaxed text-slate-200">
                          {getCardBody(card, 'kz')}
                        </p>
                      </div>
                    </div>

                    {card.imageUrl ? (
                      <Image
                        src={card.imageUrl}
                        alt={getCardTitle(card)}
                        width={320}
                        height={180}
                        className="max-h-40 w-full max-w-sm rounded-lg border border-white/10 object-cover"
                        sizes="(max-width: 640px) 100vw, 320px"
                      />
                    ) : null}
                    <dl className="grid gap-2 text-xs text-slate-300 sm:grid-cols-3">
                      <div>
                        <dt className="uppercase tracking-wide text-slate-500">
                          {t('admin.cards.form.impact.honesty')}
                        </dt>
                        <dd className="text-sm text-slate-100">
                          {card.impactHonesty}
                        </dd>
                      </div>
                      <div>
                        <dt className="uppercase tracking-wide text-slate-500">
                          {t('admin.cards.form.impact.fairness')}
                        </dt>
                        <dd className="text-sm text-slate-100">
                          {card.impactFairness}
                        </dd>
                      </div>
                      <div>
                        <dt className="uppercase tracking-wide text-slate-500">
                          {t('admin.cards.form.impact.responsibility')}
                        </dt>
                        <dd className="text-sm text-slate-100">
                          {card.impactResponsibility}
                        </dd>
                      </div>
                    </dl>
                    {card.tags && card.tags.length > 0 ? (
                      <p className="text-xs uppercase tracking-wide text-slate-400">
                        {t('admin.cards.form.tags')}:{' '}
                        {Array.isArray(card.tags)
                          ? card.tags.join(', ')
                          : card.tags}
                      </p>
                    ) : null}
                  </div>
                  <div className="flex gap-2 sm:flex-col">
                    <button
                      onClick={() => handleEdit(card)}
                      className={warningButton}
                    >
                      {t('admin.cards.actions.edit')}
                    </button>
                    <button
                      onClick={() => handleDelete(card.id)}
                      className={dangerButton}
                    >
                      {t('admin.cards.actions.delete')}
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        ) : null}
      </section>
    </div>
  );
}

export async function getStaticProps({ locale }: { locale: string }) {
  return {
    props: {
      ...(await serverSideTranslations(locale, ['common'])),
    },
  };
}
