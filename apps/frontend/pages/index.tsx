import { useTranslation } from 'next-i18next';
import { serverSideTranslations } from 'next-i18next/serverSideTranslations';
import type { GetStaticProps } from 'next';
import Head from 'next/head';
import Link from 'next/link';

export default function Home() {
  const { t } = useTranslation('common');

  return (
    <>
      <Head>
        <title>{t('app.title')} - FairPathAdam</title>
        <meta name="description" content={t('app.description')} />
        <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=5" />
      </Head>

      <div className="min-h-screen bg-background">
        {/* Header */}
        <header className="border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
          <div className="container mx-auto px-4 h-16 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center text-white font-bold">
                F
              </div>
              <span className="font-bold text-lg">FairPathAdam</span>
            </div>
            <nav className="flex items-center gap-4">
              <Link href="/rooms" className="text-sm font-medium hover:text-primary transition-colors">
                {t('nav.rooms')}
              </Link>
              <Link href="/docs" className="text-sm font-medium hover:text-primary transition-colors">
                {t('nav.rules')}
              </Link>
              <Link href="/auth/login" className="btn bg-primary text-white px-4 py-2">
                {t('nav.login')}
              </Link>
            </nav>
          </div>
        </header>

        {/* Hero Section */}
        <main className="container mx-auto px-4 py-16">
          <div className="max-w-4xl mx-auto text-center space-y-8">
            {/* Hero */}
            <div className="space-y-4">
              <h1 className="text-4xl md:text-6xl font-bold tracking-tight">
                {t('home.hero.title')}
              </h1>
              <p className="text-xl md:text-2xl text-secondary">
                {t('home.hero.subtitle')}
              </p>
            </div>

            {/* CTA Buttons */}
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link
                href="/rooms/create"
                className="btn bg-primary text-white px-8 py-4 text-lg hover:bg-primary/90"
              >
                {t('home.cta.createRoom')}
              </Link>
              <Link
                href="/rooms"
                className="btn border-2 border-border px-8 py-4 text-lg hover:bg-muted"
              >
                {t('home.cta.joinRoom')}
              </Link>
            </div>

            {/* Features */}
            <div className="grid md:grid-cols-3 gap-8 mt-16">
              <div className="card card-hover p-6 space-y-2">
                <div className="w-12 h-12 rounded-full bg-phase-answer-100 flex items-center justify-center mx-auto">
                  <span className="text-2xl">🤝</span>
                </div>
                <h3 className="font-semibold text-lg">{t('home.features.honesty.title')}</h3>
                <p className="text-sm text-secondary">{t('home.features.honesty.description')}</p>
              </div>

              <div className="card card-hover p-6 space-y-2">
                <div className="w-12 h-12 rounded-full bg-phase-review-100 flex items-center justify-center mx-auto">
                  <span className="text-2xl">⚖️</span>
                </div>
                <h3 className="font-semibold text-lg">{t('home.features.fairness.title')}</h3>
                <p className="text-sm text-secondary">{t('home.features.fairness.description')}</p>
              </div>

              <div className="card card-hover p-6 space-y-2">
                <div className="w-12 h-12 rounded-full bg-phase-results-100 flex items-center justify-center mx-auto">
                  <span className="text-2xl">🛡️</span>
                </div>
                <h3 className="font-semibold text-lg">{t('home.features.responsibility.title')}</h3>
                <p className="text-sm text-secondary">{t('home.features.responsibility.description')}</p>
              </div>
            </div>

            {/* How it works */}
            <div className="mt-16 space-y-8">
              <h2 className="text-3xl font-bold">{t('home.howItWorks.title')}</h2>
              <div className="grid md:grid-cols-4 gap-6">
                {[1, 2, 3, 4].map((step) => (
                  <div key={step} className="space-y-2">
                    <div className="w-10 h-10 rounded-full bg-primary text-white flex items-center justify-center font-bold mx-auto">
                      {step}
                    </div>
                    <h4 className="font-semibold">{t(`home.howItWorks.step${step}.title`)}</h4>
                    <p className="text-sm text-secondary">{t(`home.howItWorks.step${step}.description`)}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </main>

        {/* Footer */}
        <footer className="border-t border-border py-8 mt-16">
          <div className="container mx-auto px-4 text-center text-sm text-secondary">
            <p>© 2025 FairPathAdam. {t('footer.allRightsReserved')}</p>
          </div>
        </footer>
      </div>
    </>
  );
}

export const getStaticProps: GetStaticProps = async ({ locale }) => {
  return {
    props: {
      ...(await serverSideTranslations(locale ?? 'ru', ['common'])),
    },
  };
};
