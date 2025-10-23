import Head from 'next/head';
import Link from 'next/link';
import { useTranslation } from 'next-i18next';
import { serverSideTranslations } from 'next-i18next/serverSideTranslations';

export default function Home() {
  const { t } = useTranslation('common');

  return (
    <>
      <Head>
        <title>FairPathAdam</title>
      </Head>
      <main className="mx-auto flex min-h-screen max-w-5xl flex-col items-center justify-center gap-6 p-8 text-center">
        <h1 className="text-4xl font-bold sm:text-6xl">{t('home.title')}</h1>
        <p className="max-w-2xl text-lg text-slate-200 sm:text-xl">{t('home.description')}</p>
        <div className="flex gap-4">
          <Link
            data-testid="cta-get-started"
            className="rounded-full bg-primary px-6 py-3 font-semibold text-white transition hover:bg-primary/80"
            href="/auth/register"
          >
            {t('home.cta')}
          </Link>
          <Link
            className="rounded-full border border-white px-6 py-3 font-semibold text-white transition hover:bg-white/10"
            href="/docs"
          >
            {t('home.docs')}
          </Link>
        </div>
      </main>
    </>
  );
}

export async function getStaticProps({ locale = 'ru' }) {
  return {
    props: {
      ...(await serverSideTranslations(locale, ['common']))
    }
  };
}
