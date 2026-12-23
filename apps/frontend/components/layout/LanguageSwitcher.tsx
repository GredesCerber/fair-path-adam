import { useRouter } from 'next/router';
import { useTranslation } from 'next-i18next/pages';
import clsx from 'clsx';
import { LOCALES, LOCALE_COOKIE, LOCALE_NAMES } from '../../lib/locales';

export function LanguageSwitcher() {
  const { t } = useTranslation('common');
  const router = useRouter();

  const choose = (locale: string) => {
    document.cookie = `${LOCALE_COOKIE}=${locale}; path=/; max-age=31536000; samesite=lax`;
    void router.push(
      { pathname: router.pathname, query: router.query },
      router.asPath,
      { locale, scroll: false },
    );
  };

  return (
    <div
      role="group"
      aria-label={t('lang.label')}
      className="flex rounded-lg border border-border p-0.5"
    >
      {LOCALES.map((locale) => (
        <button
          key={locale}
          type="button"
          lang={locale}
          title={LOCALE_NAMES[locale as keyof typeof LOCALE_NAMES]}
          aria-pressed={router.locale === locale}
          onClick={() => choose(locale)}
          className={clsx(
            'min-h-[40px] min-w-[38px] rounded-md px-1.5 text-sm font-semibold uppercase',
            router.locale === locale
              ? 'bg-primary text-on-primary'
              : 'text-secondary hover:bg-muted hover:text-foreground',
          )}
        >
          {locale}
        </button>
      ))}
    </div>
  );
}
