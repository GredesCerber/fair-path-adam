import Link from 'next/link';
import { useTranslation } from 'next-i18next/pages';
import {
  HandRaisedIcon,
  ScaleIcon,
  ShieldCheckIcon,
} from '@heroicons/react/24/outline';
import { AppLayout } from '../components/layout/AppLayout';
import { Card, buttonClass } from '../components/ui';
import { translationProps } from '../lib/pageProps';

const VIRTUES = [
  ['honesty', HandRaisedIcon],
  ['justice', ScaleIcon],
  ['responsibility', ShieldCheckIcon],
] as const;

const STEPS = ['create', 'answer', 'rate', 'win'] as const;

export default function Home() {
  const { t } = useTranslation('common');

  return (
    <AppLayout>
      <div className="mx-auto max-w-4xl space-y-10 px-3 py-10 text-center sm:px-6">
        <div className="space-y-3">
          <h1 className="text-4xl font-bold tracking-tight md:text-5xl">{t('home.title')}</h1>
          <p className="mx-auto max-w-xl text-lg text-secondary">{t('home.subtitle')}</p>
          <div className="flex flex-col justify-center gap-3 pt-3 sm:flex-row">
            <Link href="/rooms/create" className={buttonClass('primary', 'lg')}>
              {t('nav.create')}
            </Link>
            <Link href="/rooms" className={buttonClass('secondary', 'lg')}>
              {t('home.join')}
            </Link>
          </div>
        </div>

        <section className="space-y-4">
          <h2 className="text-2xl font-bold">{t('home.virtuesTitle')}</h2>
          <ul className="grid gap-3 md:grid-cols-3">
            {VIRTUES.map(([virtue, Icon]) => (
              <li key={virtue}>
                <Card className="h-full space-y-2">
                  <Icon aria-hidden className="mx-auto h-8 w-8 text-primary" />
                  <h3 className="text-lg font-semibold">{t(`virtues.${virtue}`)}</h3>
                  <p className="text-sm text-secondary">{t(`virtues.${virtue}Hint`)}</p>
                </Card>
              </li>
            ))}
          </ul>
        </section>

        <section className="space-y-4">
          <h2 className="text-2xl font-bold">{t('home.how.title')}</h2>
          <ol className="grid gap-4 text-left sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((step, index) => (
              <li key={step} className="border-t-4 border-primary pt-2">
                <h3 className="font-semibold">
                  {index + 1}. {t(`home.how.${step}.title`)}
                </h3>
                <p className="text-sm text-secondary">{t(`home.how.${step}.text`)}</p>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </AppLayout>
  );
}

export const getStaticProps = translationProps;
