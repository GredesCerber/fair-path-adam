import Link from 'next/link';
import { useTranslation } from 'next-i18next/pages';
import { AppLayout } from '../components/layout/AppLayout';
import { buttonClass } from '../components/ui';
import { translationProps } from '../lib/pageProps';

export default function NotFound() {
  const { t } = useTranslation('common');
  return (
    <AppLayout title="404">
      <div className="space-y-4 px-3 py-16 text-center">
        <h1 className="text-3xl font-bold">404</h1>
        <p className="text-secondary">{t('errors.page_not_found')}</p>
        <Link href="/" className={buttonClass()}>
          {t('cards.toHome')}
        </Link>
      </div>
    </AppLayout>
  );
}

export const getStaticProps = translationProps;
