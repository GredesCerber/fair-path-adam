import { useEffect, useId, useRef, useState } from 'react';
import { useTranslation } from 'next-i18next/pages';
import { useRouter } from 'next/router';
import { api } from '../../lib/api';
import { CATEGORIES } from '../../lib/categories';
import { ACCESS_TOKEN_KEY } from '../../lib/identity';
import { LOCALES, LOCALE_NAMES } from '../../lib/locales';
import { useErrorText } from '../../lib/useErrorText';
import { VIRTUES } from '../game-flow/virtues';
import { Alert, Button, Input } from '../ui';

export interface GameCard {
  id: string;
  key: string;
  category: string;
  difficulty: number;
  impactHonesty: number;
  impactFairness: number;
  impactResponsibility: number;
  translations: { locale: string; title: string; body: string }[];
}

const IMPACTS = ['impactHonesty', 'impactFairness', 'impactResponsibility'] as const;

export function CardEditor({
  card: initial,
  onClose,
  onChanged,
}: {
  card: GameCard;
  onClose: () => void;
  onChanged: () => void;
}) {
  const { t } = useTranslation('common');
  const errorText = useErrorText();
  const router = useRouter();
  const [card, setCard] = useState(initial);
  const [locale, setLocale] = useState(router.locale ?? 'en');
  const [error, setError] = useState<string | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const bodyId = useId();
  const categoryId = useId();

  // The native dialog traps focus and closes on Escape.
  useEffect(() => {
    dialog.current?.showModal();
  }, []);

  const text = card.translations.find((item) => item.locale === locale);
  const setText = (field: 'title' | 'body', value: string) =>
    setCard({
      ...card,
      translations: [
        ...card.translations.filter((item) => item.locale !== locale),
        { locale, title: text?.title ?? '', body: text?.body ?? '', [field]: value },
      ],
    });

  const send = async (method: string, path: string, body?: unknown) => {
    const result = await api(path, {
      method,
      body,
      token: localStorage.getItem(ACCESS_TOKEN_KEY),
    });
    if (result.ok) {
      // Closing first gives the focus back to the page.
      dialog.current?.close();
      onChanged();
    }
    else setError(result.error);
  };

  const save = (event: React.FormEvent) => {
    event.preventDefault();
    const written = card.translations.filter(
      (item) => item.title.trim() || item.body.trim(),
    );
    // A language filled in by half would otherwise be dropped silently.
    if (written.some((item) => !item.title.trim() || !item.body.trim())) {
      setError('card_needs_text');
      return;
    }
    const translations = written
      .map(({ locale: code, title, body }) => ({ locale: code, title, body }));
    if (!translations.length) {
      setError('card_needs_text');
      return;
    }
    const { id, ...fields } = card;
    void send(id ? 'PUT' : 'POST', id ? `/cards/${id}` : '/cards', {
      key: fields.key,
      category: fields.category,
      difficulty: fields.difficulty,
      impactHonesty: fields.impactHonesty,
      impactFairness: fields.impactFairness,
      impactResponsibility: fields.impactResponsibility,
      translations,
    });
  };

  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      aria-labelledby={`${bodyId}-title`}
      className="max-h-[90vh] w-full max-w-2xl rounded-card border border-border bg-card p-4 text-foreground backdrop:bg-black/50 sm:p-6"
    >
      <form onSubmit={save} className="space-y-4">
        <h2 id={`${bodyId}-title`} className="text-xl font-bold">
          {t(card.id ? 'cards.editTitle' : 'cards.newTitle')}
        </h2>
        <Input
          label={t('cards.key')}
          required
          pattern="[A-Za-z0-9_-]+"
          value={card.key}
          onChange={(event) => setCard({ ...card, key: event.target.value })}
        />
        <div>
          <label htmlFor={categoryId} className="mb-1.5 block text-sm font-medium">
            {t('cards.category')}
          </label>
          <select
            id={categoryId}
            className="input"
            value={card.category}
            onChange={(event) => setCard({ ...card, category: event.target.value })}
          >
            {CATEGORIES.map((item, index) => (
              <option key={item} value={item}>
                {t(`virtues.${VIRTUES[index]}`)}
              </option>
            ))}
          </select>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Input
            label={t('cards.difficulty')}
            type="number"
            min={1}
            max={5}
            required
            value={card.difficulty}
            onChange={(event) => setCard({ ...card, difficulty: Number(event.target.value) })}
          />
          {IMPACTS.map((field, index) => (
            <Input
              key={field}
              label={t(`virtues.${VIRTUES[index]}`)}
              type="number"
              min={1}
              max={6}
              required
              value={card[field]}
              onChange={(event) => setCard({ ...card, [field]: Number(event.target.value) })}
            />
          ))}
        </div>
        <div role="group" aria-label={t('cards.language')} className="flex flex-wrap gap-2">
          {LOCALES.map((item) => (
            <Button
              key={item}
              lang={item}
              variant={locale === item ? 'primary' : 'secondary'}
              aria-pressed={locale === item}
              onClick={() => setLocale(item)}
            >
              {LOCALE_NAMES[item as keyof typeof LOCALE_NAMES]}
            </Button>
          ))}
        </div>
        <Input
          label={t('cards.cardTitle')}
          lang={locale}
          value={text?.title ?? ''}
          onChange={(event) => setText('title', event.target.value)}
        />
        <div>
          <label htmlFor={bodyId} className="mb-1.5 block text-sm font-medium">
            {t('cards.body')}
          </label>
          <textarea
            id={bodyId}
            lang={locale}
            rows={4}
            className="input"
            value={text?.body ?? ''}
            onChange={(event) => setText('body', event.target.value)}
          />
        </div>
        {error && <Alert>{errorText(error)}</Alert>}
        <div className="flex flex-wrap gap-2">
          <Button type="submit">{t('common.save')}</Button>
          <Button variant="secondary" onClick={() => dialog.current?.close()}>
            {t('common.cancel')}
          </Button>
          {card.id && (
            <Button
              variant="danger"
              onClick={() => {
                if (window.confirm(t('cards.confirmDelete'))) {
                  void send('DELETE', `/cards/${card.id}`);
                }
              }}
            >
              {t('common.delete')}
            </Button>
          )}
        </div>
      </form>
    </dialog>
  );
}
