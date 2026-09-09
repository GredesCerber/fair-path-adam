import { useState, useEffect, useCallback } from 'react';
import { useTranslation } from 'next-i18next';
import { serverSideTranslations } from 'next-i18next/serverSideTranslations';
import type { GetStaticProps } from 'next';
import Head from 'next/head';
import { useRouter } from 'next/router';
import { ResponsiveLayout } from '../../components/layout';
import { 
  Card, 
  CardContent, 
  CardHeader, 
  CardTitle, 
  Button, 
  Input, 
  Badge,
  Spinner 
} from '../../components/ui';

interface CardTranslation {
  locale: string;
  title: string;
  body: string; // Backend uses 'body', we display as description
}

interface GameCard {
  id: string;
  key: string;
  category: string;
  difficulty: number;
  impactHonesty: number;
  impactFairness: number;
  impactResponsibility: number;
  translations: CardTranslation[];
  payload?: {
    guidance?: string;
    followUpQuestions?: string[];
  };
}

type LocaleFilter = 'all' | 'ru' | 'kz';

export default function CardsEditorPage() {
  const { i18n } = useTranslation('common');
  const router = useRouter();
  const [cards, setCards] = useState<GameCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [checkingAdmin, setCheckingAdmin] = useState(true);
  const [selectedCard, setSelectedCard] = useState<GameCard | null>(null);
  const [filter, setFilter] = useState<string>('');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [localeFilter, setLocaleFilter] = useState<LocaleFilter>('all');
  const [editLocale, setEditLocale] = useState<'ru' | 'kz'>('ru');

  // Check admin status
  useEffect(() => {
    const checkAdmin = async () => {
      try {
        const token = localStorage.getItem('accessToken');
        if (!token) {
          setCheckingAdmin(false);
          return;
        }

        const response = await fetch(
          `${process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:4200'}/api/auth/me`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        if (response.ok) {
          const data = await response.json();
          setIsAdmin(data.isAdmin === true);
        }
      } catch (err) {
        console.error('Failed to check admin status:', err);
      } finally {
        setCheckingAdmin(false);
      }
    };

    checkAdmin();
  }, []);

  const fetchCards = useCallback(async () => {
    try {
      // Cards API is now public, no auth needed for reading
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:4200'}/api/cards`
      );

      if (response.ok) {
        const data = await response.json();
        setCards(data.cards || []);
      } else {
        setError(i18n.language === 'kz' ? 'Карточкаларды жүктеу мүмкін болмады' : 'Не удалось загрузить карточки');
      }
    } catch (err) {
      setError(i18n.language === 'kz' ? 'Желі қатесі' : 'Ошибка сети');
    } finally {
      setLoading(false);
    }
  }, [i18n.language]);

  useEffect(() => {
    fetchCards();
  }, [fetchCards]);

  const getCategoryColor = (category: string) => {
    switch (category) {
      case 'HONESTY':
        return 'info';
      case 'FAIRNESS':
        return 'success';
      case 'RESPONSIBILITY':
        return 'warning';
      default:
        return 'default';
    }
  };

  const getCategoryLabel = (category: string, locale: string = i18n.language) => {
    const labels: Record<string, Record<string, string>> = {
      HONESTY: { ru: 'Честность', kz: 'Адалдық' },
      FAIRNESS: { ru: 'Справедливость', kz: 'Әділдік' },
      RESPONSIBILITY: { ru: 'Ответственность', kz: 'Жауапкершілік' },
      ALL: { ru: 'Все', kz: 'Барлығы' },
    };
    return labels[category]?.[locale] || category;
  };

  const getTranslation = (card: GameCard, locale: string): CardTranslation | undefined => {
    return card.translations.find((tr) => tr.locale === locale);
  };

  const filteredCards = cards.filter((card) => {
    // Filter by locale
    if (localeFilter !== 'all') {
      const hasLocale = card.translations.some((tr) => tr.locale === localeFilter);
      if (!hasLocale) return false;
    }

    // Filter by text search
    const matchesText =
      filter === '' ||
      card.key.toLowerCase().includes(filter.toLowerCase()) ||
      card.translations.some(
        (tr) =>
          tr.title.toLowerCase().includes(filter.toLowerCase()) ||
          tr.body.toLowerCase().includes(filter.toLowerCase())
      );
    
    // Filter by category
    const matchesCategory =
      categoryFilter === 'ALL' || card.category === categoryFilter;
    
    return matchesText && matchesCategory;
  });

  const handleSaveCard = async () => {
    if (!selectedCard || !isAdmin) return;

    try {
      const token = localStorage.getItem('accessToken');
      if (!token) return;

      const method = selectedCard.id ? 'PUT' : 'POST';
      const url = selectedCard.id 
        ? `${process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:4200'}/api/cards/${selectedCard.id}`
        : `${process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:4200'}/api/cards`;

      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          key: selectedCard.key,
          category: selectedCard.category,
          difficulty: selectedCard.difficulty,
          impactHonesty: selectedCard.impactHonesty,
          impactFairness: selectedCard.impactFairness,
          impactResponsibility: selectedCard.impactResponsibility,
          translations: selectedCard.translations,
        }),
      });

      if (response.ok) {
        setSelectedCard(null);
        fetchCards();
      } else {
        const data = await response.json();
        alert(data.error || 'Failed to save card');
      }
    } catch (err) {
      alert('Network error');
    }
  };

  const handleDeleteCard = async () => {
    if (!selectedCard?.id || !isAdmin) return;

    if (!confirm(i18n.language === 'kz' ? 'Карточканы шынымен жойғыңыз келе ме?' : 'Вы уверены, что хотите удалить эту карточку?')) {
      return;
    }

    try {
      const token = localStorage.getItem('accessToken');
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:4200'}/api/cards/${selectedCard.id}`,
        {
          method: 'DELETE',
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (response.ok) {
        setSelectedCard(null);
        fetchCards();
      }
    } catch (err) {
      alert('Network error');
    }
  };

  const updateTranslation = (locale: 'ru' | 'kz', field: 'title' | 'body', value: string) => {
    if (!selectedCard) return;
    
    const existingTranslations = [...selectedCard.translations];
    const idx = existingTranslations.findIndex((tr) => tr.locale === locale);
    
    if (idx >= 0) {
      existingTranslations[idx] = { ...existingTranslations[idx], [field]: value };
    } else {
      existingTranslations.push({ locale, title: '', body: '', [field]: value });
    }
    
    setSelectedCard({ ...selectedCard, translations: existingTranslations });
  };

  const pageTitle = i18n.language === 'kz' ? 'Карточкалар - FairPathAdam' : 'Карточки - FairPathAdam';

  // Show spinner while checking admin
  if (checkingAdmin) {
    return (
      <ResponsiveLayout>
        <Head>
          <title>{pageTitle}</title>
        </Head>
        <div className="flex items-center justify-center min-h-screen">
          <Spinner size="lg" />
        </div>
      </ResponsiveLayout>
    );
  }

  // Not admin - show access denied
  if (!isAdmin) {
    return (
      <ResponsiveLayout>
        <Head>
          <title>{pageTitle}</title>
        </Head>
        <div className="container mx-auto px-4 py-16 max-w-md text-center">
          <Card>
            <CardContent className="py-8">
              <div className="text-6xl mb-4">🔒</div>
              <h2 className="text-xl font-bold mb-2">
                {i18n.language === 'kz' ? 'Тек әкімшілер үшін' : 'Только для администраторов'}
              </h2>
              <p className="text-secondary mb-6">
                {i18n.language === 'kz' 
                  ? 'Карточкаларды өңдеу тек ADMIN_EMAILS тізіміндегі қолданушыларға қолжетімді'
                  : 'Редактирование карточек доступно только пользователям из списка ADMIN_EMAILS'}
              </p>
              <Button onClick={() => router.push('/')}>
                {i18n.language === 'kz' ? 'Басты бетке' : 'На главную'}
              </Button>
            </CardContent>
          </Card>
        </div>
      </ResponsiveLayout>
    );
  }

  if (loading) {
    return (
      <ResponsiveLayout>
        <Head>
          <title>{pageTitle}</title>
        </Head>
        <div className="flex items-center justify-center min-h-screen">
          <Spinner size="lg" />
        </div>
      </ResponsiveLayout>
    );
  }

  return (
    <ResponsiveLayout>
      <Head>
        <title>{pageTitle}</title>
      </Head>

      <div className="container mx-auto px-4 py-8">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold text-foreground">
              {i18n.language === 'kz' ? 'Карточкалар редакторы' : 'Редактор карточек'}
            </h1>
            <p className="text-secondary mt-1">
              {i18n.language === 'kz' 
                ? 'Ойын жағдайларын басқару (RU/KZ)'
                : 'Управление игровыми ситуациями (RU/KZ)'}
            </p>
          </div>
          <Button onClick={() => setSelectedCard({ 
            id: '', 
            key: '', 
            category: 'HONESTY',
            difficulty: 1,
            impactHonesty: 1,
            impactFairness: 1,
            impactResponsibility: 1,
            translations: [
              { locale: 'ru', title: '', body: '' },
              { locale: 'kz', title: '', body: '' }
            ]
          })}>
            + {i18n.language === 'kz' ? 'Жаңа карточка' : 'Добавить карточку'}
          </Button>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-300 rounded-lg">
            {error}
          </div>
        )}

        {/* Filters */}
        <Card className="mb-6">
          <CardContent className="p-4">
            <div className="flex flex-col lg:flex-row gap-4">
              <div className="flex-1">
                <Input
                  placeholder={i18n.language === 'kz' ? 'Атауы немесе сипаттамасы бойынша іздеу...' : 'Поиск по названию или описанию...'}
                  value={filter}
                  onChange={(e) => setFilter(e.target.value)}
                />
              </div>
              <div className="flex flex-wrap gap-2">
                {/* Category filter */}
                {['ALL', 'HONESTY', 'FAIRNESS', 'RESPONSIBILITY'].map((cat) => (
                  <Button
                    key={cat}
                    variant={categoryFilter === cat ? 'primary' : 'outline'}
                    size="sm"
                    onClick={() => setCategoryFilter(cat)}
                  >
                    {getCategoryLabel(cat)}
                  </Button>
                ))}
              </div>
              <div className="flex gap-2">
                {/* Locale filter */}
                {(['all', 'ru', 'kz'] as LocaleFilter[]).map((loc) => (
                  <Button
                    key={loc}
                    variant={localeFilter === loc ? 'secondary' : 'ghost'}
                    size="sm"
                    onClick={() => setLocaleFilter(loc)}
                  >
                    {loc === 'all' ? '🌐' : loc.toUpperCase()}
                  </Button>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Cards Grid */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredCards.length === 0 ? (
            <Card className="col-span-full">
              <CardContent className="p-8 text-center">
                <p className="text-secondary">
                  {cards.length === 0
                    ? (i18n.language === 'kz' ? 'Карточкалар табылмады. Бірінші карточканы жасаңыз!' : 'Карточки не найдены. Создайте первую карточку!')
                    : (i18n.language === 'kz' ? 'Сүзгіге сәйкес карточкалар жоқ' : 'Нет карточек, соответствующих фильтру')}
                </p>
              </CardContent>
            </Card>
          ) : (
            filteredCards.map((card) => {
              const ruTranslation = getTranslation(card, 'ru');
              const kzTranslation = getTranslation(card, 'kz');
              const displayTranslation = i18n.language === 'kz' ? (kzTranslation || ruTranslation) : (ruTranslation || kzTranslation);
              
              return (
                <Card
                  key={card.id}
                  className="cursor-pointer hover:shadow-lg transition-shadow"
                  onClick={() => setSelectedCard(card)}
                >
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <Badge variant={getCategoryColor(card.category) as 'info' | 'success' | 'warning' | 'default'}>
                        {getCategoryLabel(card.category)}
                      </Badge>
                      <div className="flex gap-1">
                        {ruTranslation && <Badge size="sm" variant="default">RU</Badge>}
                        {kzTranslation && <Badge size="sm" variant="default">KZ</Badge>}
                      </div>
                    </div>
                    <CardTitle className="text-lg mt-2 line-clamp-2">
                      {displayTranslation?.title || card.key}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-secondary line-clamp-3">
                      {displayTranslation?.body || (i18n.language === 'kz' ? 'Сипаттама жоқ' : 'Нет описания')}
                    </p>
                    <div className="flex gap-2 mt-4">
                      <Badge size="sm" variant="info" title={i18n.language === 'kz' ? 'Адалдық' : 'Честность'}>
                        {i18n.language === 'kz' ? 'А' : 'Ч'}: {card.impactHonesty}
                      </Badge>
                      <Badge size="sm" variant="success" title={i18n.language === 'kz' ? 'Әділдік' : 'Справедливость'}>
                        {i18n.language === 'kz' ? 'Ә' : 'С'}: {card.impactFairness}
                      </Badge>
                      <Badge size="sm" variant="warning" title={i18n.language === 'kz' ? 'Жауапкершілік' : 'Ответственность'}>
                        {i18n.language === 'kz' ? 'Ж' : 'О'}: {card.impactResponsibility}
                      </Badge>
                    </div>
                  </CardContent>
                </Card>
              );
            })
          )}
        </div>

        {/* Card Editor Modal */}
        {selectedCard && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
            <Card className="w-full max-w-3xl max-h-[90vh] overflow-y-auto">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>
                    {selectedCard.id 
                      ? (i18n.language === 'kz' ? 'Карточканы өңдеу' : 'Редактировать карточку')
                      : (i18n.language === 'kz' ? 'Жаңа карточка' : 'Новая карточка')}
                  </CardTitle>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant={editLocale === 'ru' ? 'primary' : 'outline'}
                      onClick={() => setEditLocale('ru')}
                    >
                      🇷🇺 RU
                    </Button>
                    <Button
                      size="sm"
                      variant={editLocale === 'kz' ? 'primary' : 'outline'}
                      onClick={() => setEditLocale('kz')}
                    >
                      🇰🇿 KZ
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <form className="space-y-4" onSubmit={(e) => e.preventDefault()}>
                  <Input
                    label={i18n.language === 'kz' ? 'Карточка кілті' : 'Ключ карточки'}
                    value={selectedCard.key}
                    onChange={(e) =>
                      setSelectedCard({ ...selectedCard, key: e.target.value })
                    }
                    placeholder="unique_card_key"
                  />

                  <div>
                    <label className="block text-sm font-medium mb-2">
                      {i18n.language === 'kz' ? 'Санат' : 'Категория'}
                    </label>
                    <div className="flex gap-2 flex-wrap">
                      {['HONESTY', 'FAIRNESS', 'RESPONSIBILITY'].map((cat) => (
                        <Button
                          key={cat}
                          type="button"
                          variant={selectedCard.category === cat ? 'primary' : 'outline'}
                          size="sm"
                          onClick={() =>
                            setSelectedCard({ ...selectedCard, category: cat })
                          }
                        >
                          {getCategoryLabel(cat)}
                        </Button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <Input
                      label={i18n.language === 'kz' ? 'Күрделілік (1-5)' : 'Сложность (1-5)'}
                      type="number"
                      min={1}
                      max={5}
                      value={selectedCard.difficulty}
                      onChange={(e) =>
                        setSelectedCard({
                          ...selectedCard,
                          difficulty: parseInt(e.target.value) || 1,
                        })
                      }
                    />
                    <Input
                      label={i18n.language === 'kz' ? 'Адалдық' : 'Честность'}
                      type="number"
                      value={selectedCard.impactHonesty}
                      onChange={(e) =>
                        setSelectedCard({
                          ...selectedCard,
                          impactHonesty: parseInt(e.target.value) || 0,
                        })
                      }
                    />
                    <Input
                      label={i18n.language === 'kz' ? 'Әділдік' : 'Справедливость'}
                      type="number"
                      value={selectedCard.impactFairness}
                      onChange={(e) =>
                        setSelectedCard({
                          ...selectedCard,
                          impactFairness: parseInt(e.target.value) || 0,
                        })
                      }
                    />
                    <Input
                      label={i18n.language === 'kz' ? 'Жауапкершілік' : 'Ответственность'}
                      type="number"
                      value={selectedCard.impactResponsibility}
                      onChange={(e) =>
                        setSelectedCard({
                          ...selectedCard,
                          impactResponsibility: parseInt(e.target.value) || 0,
                        })
                      }
                    />
                  </div>

                  {/* Translation Editor */}
                  <div className="border-t pt-4">
                    <h4 className="font-medium mb-3 flex items-center gap-2">
                      {editLocale === 'ru' ? '🇷🇺 Русский' : '🇰🇿 Қазақша'}
                    </h4>
                    <Input
                      label={editLocale === 'ru' ? 'Название' : 'Атауы'}
                      value={getTranslation(selectedCard, editLocale)?.title || ''}
                      onChange={(e) => updateTranslation(editLocale, 'title', e.target.value)}
                      placeholder={editLocale === 'ru' ? 'Название ситуации' : 'Жағдайдың атауы'}
                    />
                    <div className="mt-3">
                      <label className="block text-sm font-medium mb-2">
                        {editLocale === 'ru' ? 'Описание ситуации' : 'Жағдайдың сипаттамасы'}
                      </label>
                      <textarea
                        className="w-full px-4 py-3 rounded-lg border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary min-h-[120px]"
                        value={getTranslation(selectedCard, editLocale)?.body || ''}
                        onChange={(e) => updateTranslation(editLocale, 'body', e.target.value)}
                        placeholder={editLocale === 'ru' 
                          ? 'Опишите ситуацию, в которой игрок должен принять решение...'
                          : 'Ойыншы шешім қабылдауы керек жағдайды сипаттаңыз...'}
                      />
                    </div>
                  </div>

                  {/* Preview other locale */}
                  <div className="border-t pt-4 opacity-60">
                    <h4 className="font-medium mb-2 text-sm">
                      {editLocale === 'ru' ? '🇰🇿 KZ Preview' : '🇷🇺 RU Preview'}
                    </h4>
                    <p className="text-sm">
                      <strong>{getTranslation(selectedCard, editLocale === 'ru' ? 'kz' : 'ru')?.title || '(empty)'}</strong>
                    </p>
                    <p className="text-xs text-secondary mt-1 line-clamp-2">
                      {getTranslation(selectedCard, editLocale === 'ru' ? 'kz' : 'ru')?.body || '(empty)'}
                    </p>
                  </div>

                  <div className="flex gap-3 pt-4 border-t">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setSelectedCard(null)}
                    >
                      {i18n.language === 'kz' ? 'Болдырмау' : 'Отмена'}
                    </Button>
                    <Button type="button" onClick={handleSaveCard}>
                      {i18n.language === 'kz' ? 'Сақтау' : 'Сохранить'}
                    </Button>
                    {selectedCard.id && (
                      <Button type="button" variant="danger" onClick={handleDeleteCard}>
                        {i18n.language === 'kz' ? 'Жою' : 'Удалить'}
                      </Button>
                    )}
                  </div>
                </form>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Stats Footer */}
        <div className="mt-8 text-center text-secondary">
          <p>
            {i18n.language === 'kz' ? 'Барлық карточкалар' : 'Всего карточек'}: <strong>{cards.length}</strong> | 
            {i18n.language === 'kz' ? ' Көрсетілген' : ' Показано'}: <strong>{filteredCards.length}</strong>
          </p>
        </div>
      </div>
    </ResponsiveLayout>
  );
}

export const getStaticProps: GetStaticProps = async ({ locale }) => {
  return {
    props: {
      ...(await serverSideTranslations(locale ?? 'ru', ['common'])),
    },
  };
};
