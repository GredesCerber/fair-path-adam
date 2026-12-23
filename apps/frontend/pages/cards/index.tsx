import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'next-i18next/pages';
import { useRouter } from 'next/router';
import Link from 'next/link';
import { AppLayout } from '../../components/layout/AppLayout';
import { Alert, Badge, Card, Loading, buttonClass, Button, Input } from '../../components/ui';
import { CardEditor, type GameCard } from '../../components/cards/CardEditor';
import { VIRTUES } from '../../components/game-flow/virtues';
import { api } from '../../lib/api';
import { ACCESS_TOKEN_KEY } from '../../lib/identity';
import { translationProps } from '../../lib/pageProps';
import { useErrorText } from '../../lib/useErrorText';
import { CATEGORIES } from '../../lib/categories';

const NEW_CARD: GameCard = {
  id: '',
  key: '',
  category: 'HONESTY',
  difficulty: 1,
  impactHonesty: 1,
  impactFairness: 1,
  impactResponsibility: 1,
  translations: [],
};

export default function CardsEditorPage() {
  const { t } = useTranslation('common');
  const errorText = useErrorText();
  const { locale = 'en' } = useRouter();
  const [access, setAccess] = useState<'checking' | 'admin' | 'none' | 'failed'>('checking');
  const [cards, setCards] = useState<GameCard[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<GameCard | null>(null);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('ALL');

  const load = useCallback(async () => {
    const result = await api<{ cards: GameCard[] }>('/cards');
    if (result.ok) setCards(result.data.cards ?? []);
    else setError(result.error);
  }, []);

  useEffect(() => {
    const token = localStorage.getItem(ACCESS_TOKEN_KEY);
    if (!token) {
      setAccess('none');
      return;
    }
    void api<{ isAdmin: boolean }>('/auth/me', { token }).then((result) => {
      // A failure that says nothing about the role is shown as a failure.
      if (!result.ok && result.status !== 401) {
        setError(result.error);
        setAccess('failed');
      } else setAccess(result.ok && result.data.isAdmin ? 'admin' : 'none');
    });
    void load();
  }, [load]);

  const textOf = (card: GameCard) =>
    card.translations.find((item) => item.locale === locale) ?? card.translations[0];
  const needle = query.trim().toLowerCase();
  const shown = (cards ?? []).filter(
    (card) =>
      (category === 'ALL' || card.category === category) &&
      [card.key, ...card.translations.flatMap((item) => [item.title, item.body])].some((text) =>
        text.toLowerCase().includes(needle),
      ),
  );

  return (
    <AppLayout title={t('nav.cards')}>
      <div className="mx-auto max-w-5xl space-y-4 px-3 py-6 sm:px-6">
        {access === 'checking' ? (
          <Loading text={t('common.loading')} />
        ) : access === 'failed' ? (
          <Alert>{errorText(error ?? 'unknown')}</Alert>
        ) : access === 'none' ? (
          <Card className="mx-auto max-w-md space-y-3 text-center">
            <h1 className="text-xl font-bold">{t('cards.adminOnly')}</h1>
            <p className="text-secondary">{t('cards.adminOnlyText')}</p>
            <Link href="/" className={buttonClass()}>
              {t('cards.toHome')}
            </Link>
          </Card>
        ) : (
          <>
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div>
                <h1 className="text-3xl font-bold">{t('cards.title')}</h1>
                <p className="text-secondary">{t('cards.subtitle')}</p>
              </div>
              <Button onClick={() => setSelected(NEW_CARD)}>{t('cards.add')}</Button>
            </div>
            {error && <Alert>{errorText(error)}</Alert>}
            <Input
              label={t('cards.search')}
              hideLabel
              type="search"
              placeholder={t('cards.search')}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
            <div role="group" aria-label={t('cards.category')} className="flex flex-wrap gap-2">
              {['ALL', ...CATEGORIES].map((item, index) => (
                <Button
                  key={item}
                  variant={category === item ? 'primary' : 'secondary'}
                  aria-pressed={category === item}
                  onClick={() => setCategory(item)}
                >
                  {index ? t(`virtues.${VIRTUES[index - 1]}`) : t('cards.all')}
                </Button>
              ))}
            </div>
            {!cards ? (
              !error && <Loading text={t('common.loading')} />
            ) : shown.length === 0 ? (
              <p className="text-secondary">{t('cards.empty')}</p>
            ) : (
              <ul className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                {shown.map((card) => (
                  <li key={card.id}>
                    <button
                      type="button"
                      onClick={() => setSelected(card)}
                      className="card card-hover block h-full w-full p-4 text-left"
                    >
                      <span className="flex flex-wrap justify-between gap-2">
                        <Badge tone="info">
                          {t(`virtues.${VIRTUES[CATEGORIES.indexOf(card.category)] ?? 'honesty'}`)}
                        </Badge>
                        <span className="text-xs uppercase text-secondary">
                          {card.translations.map((item) => item.locale).join(' · ')}
                        </span>
                      </span>
                      <span lang={textOf(card)?.locale} className="mt-2 block font-semibold">
                        {textOf(card)?.title || card.key}
                      </span>
                      <span lang={textOf(card)?.locale} className="truncate-3 text-sm text-secondary">
                        {textOf(card)?.body || t('cards.noBody')}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {cards && (
              <p role="status" className="text-center text-sm text-secondary">
                {t('cards.total', { total: cards.length, shown: shown.length })}
              </p>
            )}
            {selected && (
              <CardEditor
                card={selected}
                onClose={() => setSelected(null)}
                onChanged={() => {
                  setSelected(null);
                  void load();
                }}
              />
            )}
          </>
        )}
      </div>
    </AppLayout>
  );
}

export const getStaticProps = translationProps;
