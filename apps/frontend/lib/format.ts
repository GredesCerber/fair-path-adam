import { useMemo } from 'react';
import { useRouter } from 'next/router';
import { useTranslation } from 'next-i18next/pages';

/** Numbers and plurals in the viewer's language; scores keep one decimal. */
export function useFormat() {
  const { locale = 'en' } = useRouter();
  const { t } = useTranslation('common');
  return useMemo(() => {
    const numberFormat = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });
    const number = (value: number) => numberFormat.format(value);
    const points = (value: number) => {
      const count = Math.round(value * 10) / 10;
      return t('game.points', { count, formatted: number(count) });
    };
    return { number, points };
  }, [locale, t]);
}

export const clock = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
