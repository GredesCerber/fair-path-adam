import { useEffect, useState } from 'react';
import { serverSideTranslations } from 'next-i18next/serverSideTranslations';
import { useTranslation } from 'next-i18next';
import { useRouter } from 'next/router';

const BACKEND_BASE = process.env.NEXT_PUBLIC_BACKEND_URL ?? 'http://localhost:4000';

interface Card {
  id: string;
  title: string;
  body: string;
  locale: string;
  category: string;
  difficulty: number;
  tags: string;
  pluginKey: string | null;
  impactHonesty: number;
  impactFairness: number;
  impactResponsibility: number;
  imageUrl: string | null;
  payload: Record<string, unknown>;
  createdAt: string;
}

type CardFormData = Omit<Card, 'id' | 'createdAt' | 'payload'> & {
  payload?: Record<string, unknown>;
};

export default function AdminCards() {
  const { t } = useTranslation('common');
  const router = useRouter();
  const [cards, setCards] = useState<Card[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [editingCard, setEditingCard] = useState<Card | null>(null);
  const [filterLocale, setFilterLocale] = useState<string>('');
  const [filterCategory, setFilterCategory] = useState<string>('');
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const [formData, setFormData] = useState<CardFormData>({
    title: '',
    body: '',
    locale: 'ru',
    category: 'HONESTY',
    difficulty: 1,
    tags: '',
    pluginKey: null,
    impactHonesty: 0,
    impactFairness: 0,
    impactResponsibility: 0,
    imageUrl: null,
  });

  useEffect(() => {
    loadCards();
  }, []);

  async function loadCards() {
    try {
      setLoading(true);
      setError(null);
      const res = await fetch(`${BACKEND_BASE}/api/cards`, {
        credentials: 'include',
      });

      if (!res.ok) {
        throw new Error(t('admin.cards.messages.loadError'));
      }

      const data = await res.json();
      setCards(data.cards || []);
    } catch (err) {
      console.error('Failed to load cards:', err);
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccessMessage(null);

    try {
      const url = editingCard
        ? `${BACKEND_BASE}/api/cards/${editingCard.id}`
        : `${BACKEND_BASE}/api/cards`;

      const method = editingCard ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(formData),
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || (editingCard ? 'update_failed' : 'create_failed'));
      }

      const successMsg = editingCard
        ? t('admin.cards.messages.updated')
        : t('admin.cards.messages.success');

      setSuccessMessage(successMsg);
      await loadCards();
      resetForm();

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
      const res = await fetch(`${BACKEND_BASE}/api/cards/${cardId}`, {
        method: 'DELETE',
        credentials: 'include',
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
        })
      );
    }
  }

  function handleEdit(card: Card) {
    setEditingCard(card);
    setFormData({
      title: card.title,
      body: card.body,
      locale: card.locale,
      category: card.category,
      difficulty: card.difficulty,
      tags: card.tags,
      pluginKey: card.pluginKey,
      impactHonesty: card.impactHonesty,
      impactFairness: card.impactFairness,
      impactResponsibility: card.impactResponsibility,
      imageUrl: card.imageUrl,
    });
    setShowForm(true);
  }

  function resetForm() {
    setFormData({
      title: '',
      body: '',
      locale: 'ru',
      category: 'HONESTY',
      difficulty: 1,
      tags: '',
      pluginKey: null,
      impactHonesty: 0,
      impactFairness: 0,
      impactResponsibility: 0,
      imageUrl: null,
    });
    setEditingCard(null);
    setShowForm(false);
  }

  const filteredCards = cards.filter((card) => {
    if (filterLocale && card.locale !== filterLocale) return false;
    if (filterCategory && card.category !== filterCategory) return false;
    return true;
  });

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-6xl mx-auto px-4">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">{t('admin.cards.title')}</h1>
          <p className="text-gray-600 mt-2">{t('admin.cards.subtitle')}</p>
        </div>

        {successMessage && (
          <div className="mb-4 p-4 bg-green-50 border border-green-200 rounded-lg text-green-800">
            {successMessage}
          </div>
        )}

        {error && (
          <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg text-red-800">
            {error}
          </div>
        )}

        <div className="mb-6 flex gap-4 items-center">
          <button
            onClick={() => {
              resetForm();
              setShowForm(!showForm);
            }}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
          >
            {showForm ? t('admin.cards.form.cancel') : t('admin.cards.actions.create')}
          </button>

          <select
            value={filterLocale}
            onChange={(e) => setFilterLocale(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="">{t('admin.cards.list.filter.all')} ({t('admin.cards.form.locale')})</option>
            <option value="ru">ru</option>
            <option value="kz">kz</option>
          </select>

          <select
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="">{t('admin.cards.list.filter.all')} ({t('admin.cards.form.category')})</option>
            <option value="HONESTY">{t('admin.cards.categories.HONESTY')}</option>
            <option value="FAIRNESS">{t('admin.cards.categories.FAIRNESS')}</option>
            <option value="RESPONSIBILITY">{t('admin.cards.categories.RESPONSIBILITY')}</option>
          </select>
        </div>

        {showForm && (
          <div className="mb-8 bg-white p-6 rounded-lg shadow-md">
            <h2 className="text-xl font-bold mb-4">
              {editingCard ? t('admin.cards.form.update') : t('admin.cards.form.submit')}
            </h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    {t('admin.cards.form.title')}
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    {t('admin.cards.form.locale')}
                  </label>
                  <select
                    value={formData.locale}
                    onChange={(e) => setFormData({ ...formData, locale: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  >
                    <option value="ru">ru</option>
                    <option value="kz">kz</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    {t('admin.cards.form.category')}
                  </label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  >
                    <option value="HONESTY">{t('admin.cards.categories.HONESTY')}</option>
                    <option value="FAIRNESS">{t('admin.cards.categories.FAIRNESS')}</option>
                    <option value="RESPONSIBILITY">{t('admin.cards.categories.RESPONSIBILITY')}</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    {t('admin.cards.form.difficulty')}
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="5"
                    value={formData.difficulty}
                    onChange={(e) =>
                      setFormData({ ...formData, difficulty: parseInt(e.target.value) })
                    }
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {t('admin.cards.form.prompt')}
                </label>
                <textarea
                  required
                  rows={4}
                  value={formData.body}
                  onChange={(e) => setFormData({ ...formData, body: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {t('admin.cards.form.imageUrl')}
                </label>
                <input
                  type="url"
                  value={formData.imageUrl || ''}
                  onChange={(e) => setFormData({ ...formData, imageUrl: e.target.value || null })}
                  placeholder={t('admin.cards.form.imageUrlPlaceholder')}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {t('admin.cards.form.tags')}
                </label>
                <input
                  type="text"
                  value={formData.tags}
                  onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    {t('admin.cards.form.impact.honesty')}
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="10"
                    value={formData.impactHonesty}
                    onChange={(e) =>
                      setFormData({ ...formData, impactHonesty: parseInt(e.target.value) })
                    }
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    {t('admin.cards.form.impact.fairness')}
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="10"
                    value={formData.impactFairness}
                    onChange={(e) =>
                      setFormData({ ...formData, impactFairness: parseInt(e.target.value) })
                    }
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    {t('admin.cards.form.impact.responsibility')}
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="10"
                    value={formData.impactResponsibility}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        impactResponsibility: parseInt(e.target.value),
                      })
                    }
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
              </div>

              <div className="flex gap-4">
                <button
                  type="submit"
                  className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
                >
                  {editingCard ? t('admin.cards.form.update') : t('admin.cards.form.submit')}
                </button>
                <button
                  type="button"
                  onClick={resetForm}
                  className="px-6 py-2 bg-gray-300 text-gray-700 rounded-lg hover:bg-gray-400 transition"
                >
                  {t('admin.cards.form.cancel')}
                </button>
              </div>
            </form>
          </div>
        )}

        <div className="bg-white rounded-lg shadow-md p-6">
          <h2 className="text-xl font-bold mb-4">{t('admin.cards.list.title')}</h2>

          {loading && <p className="text-gray-600">Loading...</p>}

          {!loading && filteredCards.length === 0 && (
            <p className="text-gray-500">{t('admin.cards.list.empty')}</p>
          )}

          {!loading && filteredCards.length > 0 && (
            <div className="space-y-4">
              {filteredCards.map((card) => (
                <div
                  key={card.id}
                  className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <h3 className="font-semibold text-lg">{card.title}</h3>
                        <span className="px-2 py-1 text-xs bg-blue-100 text-blue-800 rounded">
                          {card.locale}
                        </span>
                        <span className="px-2 py-1 text-xs bg-green-100 text-green-800 rounded">
                          {t(`admin.cards.categories.${card.category}`)}
                        </span>
                        <span className="px-2 py-1 text-xs bg-purple-100 text-purple-800 rounded">
                          {t('admin.cards.form.difficulty')}: {card.difficulty}
                        </span>
                      </div>
                      <p className="text-gray-700 mb-2">{card.body}</p>
                      {card.imageUrl && (
                        <div className="mb-2">
                          <img
                            src={card.imageUrl}
                            alt={card.title}
                            className="max-w-xs h-32 object-cover rounded"
                          />
                        </div>
                      )}
                      <div className="flex gap-4 text-sm text-gray-600">
                        <span>
                          {t('admin.cards.form.impact.honesty')}: {card.impactHonesty}
                        </span>
                        <span>
                          {t('admin.cards.form.impact.fairness')}: {card.impactFairness}
                        </span>
                        <span>
                          {t('admin.cards.form.impact.responsibility')}: {card.impactResponsibility}
                        </span>
                      </div>
                      {card.tags && (
                        <div className="mt-2 text-sm text-gray-500">
                          {t('admin.cards.form.tags')}: {card.tags}
                        </div>
                      )}
                    </div>
                    <div className="flex gap-2 ml-4">
                      <button
                        onClick={() => handleEdit(card)}
                        className="px-3 py-1 bg-yellow-500 text-white rounded hover:bg-yellow-600 transition text-sm"
                      >
                        {t('admin.cards.actions.edit')}
                      </button>
                      <button
                        onClick={() => handleDelete(card.id)}
                        className="px-3 py-1 bg-red-500 text-white rounded hover:bg-red-600 transition text-sm"
                      >
                        {t('admin.cards.actions.delete')}
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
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
