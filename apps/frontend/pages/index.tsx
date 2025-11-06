import Head from 'next/head';
import Link from 'next/link';
import { useTranslation } from 'next-i18next';
import { serverSideTranslations } from 'next-i18next/serverSideTranslations';

export default function Home() {
  const { t } = useTranslation('common');
  const faqItems = t('home.faq.items', { returnObjects: true }) as {
    question: string;
    answer: string;
  }[];

  return (
    <>
      <Head>
        <title>FairPathAdam</title>
      </Head>
      <main className="mx-auto min-h-screen max-w-6xl p-8">
        {/* Banner */}
        <div className="mx-auto mb-6 max-w-5xl rounded-md bg-amber-900/90 px-4 py-2 text-center text-sm text-amber-50">
          <span>{t('home.bannerText')} </span>
          <Link href="/feedback" className="ml-2 font-semibold underline">
            {t('home.bannerAction')}
          </Link>
        </div>

        {/* Hero */}
        <section className="mx-auto flex flex-col items-center gap-6 text-center">
          <h1 className="text-3xl font-bold leading-tight tracking-tight sm:text-5xl">
            {t('home.title')}
          </h1>
          <p className="max-w-3xl text-md text-slate-200 sm:text-lg">
            {t('home.description')}
          </p>

          <div className="mt-4 flex gap-4">
            <Link
              href="/rooms/create"
              className="rounded-full bg-primary px-6 py-3 font-semibold text-white transition hover:bg-primary/90"
            >
              {t('home.ctaCreate')}
            </Link>

            <Link
              href="/rooms"
              className="rounded-full border border-slate-300 px-6 py-3 font-semibold text-slate-200 transition hover:bg-white/5"
            >
              {t('home.ctaBrowse')}
            </Link>
          </div>
        </section>

        {/* Steps */}
        <section className="mx-auto mt-10 grid gap-6 px-4 sm:grid-cols-3">
          <div className="rounded-lg border bg-slate-800/60 p-4 text-left">
            <h3 className="mb-2 font-semibold">{t('home.step1.title')}</h3>
            <p className="text-sm text-slate-300">{t('home.step1.desc')}</p>
          </div>
          <div className="rounded-lg border bg-slate-800/60 p-4 text-left">
            <h3 className="mb-2 font-semibold">{t('home.step2.title')}</h3>
            <p className="text-sm text-slate-300">{t('home.step2.desc')}</p>
          </div>
          <div className="rounded-lg border bg-slate-800/60 p-4 text-left">
            <h3 className="mb-2 font-semibold">{t('home.step3.title')}</h3>
            <p className="text-sm text-slate-300">{t('home.step3.desc')}</p>
          </div>
        </section>

        {/* FAQ */}
        <section className="mx-auto mt-12 max-w-4xl px-4">
          <h2 className="mb-4 text-center text-2xl font-semibold sm:text-3xl">
            {t('home.faq.title')}
          </h2>
          <div className="space-y-3">
            {faqItems.map((item, idx) => (
              <details
                key={idx}
                className="group rounded-lg border border-slate-700 bg-slate-900/70 p-4"
              >
                <summary className="cursor-pointer text-left text-sm font-semibold text-slate-100 marker:text-primary">
                  {item.question}
                </summary>
                <p className="mt-2 text-sm text-slate-300">{item.answer}</p>
              </details>
            ))}
          </div>
        </section>

        {/* Footer CTA small */}
        <section className="mx-auto mt-10 max-w-3xl text-center text-sm text-slate-300">
          <p>
            {t('home.ctaHint')}{' '}
            <Link href="/rooms/create" className="ml-1 font-medium underline">
              {t('home.ctaCreate')}
            </Link>
          </p>
        </section>
      </main>
    </>
  );
}

export async function getStaticProps({ locale = 'ru' }) {
  return {
    props: {
      ...(await serverSideTranslations(locale, ['common'])),
    },
  };
}
