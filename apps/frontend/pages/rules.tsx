import Link from 'next/link';
import { useTranslation } from 'next-i18next/pages';
import { AppLayout } from '../components/layout/AppLayout';
import { Card, buttonClass } from '../components/ui';
import { VIRTUES } from '../components/game-flow/virtues';
import { translationProps } from '../lib/pageProps';

const STEPS = ['create', 'answer', 'rate', 'win'] as const;

export default function RulesPage() {
  const { t } = useTranslation('common');

  return (
    <AppLayout title={t('nav.rules')}>
      <div className="mx-auto max-w-3xl space-y-4 px-3 py-6 sm:px-6">
        <h1 className="text-3xl font-bold">{t('rules.title')}</h1>

        <Card>
          <h2 className="mb-2 text-xl font-semibold">{t('rules.goalTitle')}</h2>
          <p>{t('rules.goal')}</p>
        </Card>

        <Card>
          <h2 className="mb-2 text-xl font-semibold">{t('home.virtuesTitle')}</h2>
          <dl className="space-y-3">
            {VIRTUES.map((virtue) => (
              <div key={virtue}>
                <dt className="font-semibold">{t(`virtues.${virtue}`)}</dt>
                <dd className="text-secondary">{t(`virtues.${virtue}Hint`)}</dd>
              </div>
            ))}
          </dl>
        </Card>

        <Card>
          <h2 className="mb-2 text-xl font-semibold">{t('rules.howTitle')}</h2>
          <ol className="list-decimal space-y-3 pl-5">
            {STEPS.map((step) => (
              <li key={step}>
                <p className="font-semibold">{t(`home.how.${step}.title`)}</p>
                <p className="text-secondary">{t(`home.how.${step}.text`)}</p>
              </li>
            ))}
          </ol>
        </Card>

        <Card>
          <h2 className="mb-2 text-xl font-semibold">{t('rules.scoringTitle')}</h2>
          <ul className="list-disc space-y-2 pl-5">
            <li>{t('rules.scoring.caps')}</li>
            <li>{t('rules.scoring.other')}</li>
            <li>{t('rules.scoring.sum')}</li>
          </ul>
        </Card>

        <Card>
          <h2 className="mb-2 text-xl font-semibold">{t('rules.botTitle')}</h2>
          <p>{t('rules.bot')}</p>
        </Card>

        <div className="flex flex-col justify-center gap-3 sm:flex-row">
          <Link href="/rooms/create" className={buttonClass('primary', 'lg')}>
            {t('nav.create')}
          </Link>
          <Link href="/rooms" className={buttonClass('secondary', 'lg')}>
            {t('home.join')}
          </Link>
        </div>
      </div>
    </AppLayout>
  );
}

export const getStaticProps = translationProps;
