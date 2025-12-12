import Head from 'next/head';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { useTranslation } from 'next-i18next';
import { serverSideTranslations } from 'next-i18next/serverSideTranslations';

export default function Home() {
  const { t } = useTranslation('common');
  const [qrValue, setQrValue] = useState(
    process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3200',
  );
  const faqItems = t('home.faq.items', { returnObjects: true }) as {
    question: string;
    answer: string;
  }[];

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setQrValue(window.location.origin);
    }
  }, []);

  return (
    <>
      <Head>
        <title>FairPathAdam</title>
      </Head>
      <main className="mx-auto min-h-screen w-full max-w-6xl px-3 py-8 sm:px-5 lg:px-8">
        {/* Banner */}
        <div className="mx-auto mb-6 w-full max-w-5xl rounded-md bg-amber-900/90 px-4 py-2 text-center text-sm text-amber-50">
          <span>{t('home.bannerText')} </span>
          <Link href="/feedback" className="ml-2 font-semibold underline">
            {t('home.bannerAction')}
          </Link>
        </div>

        {/* Hero */}
        <section className="mx-auto flex w-full flex-col items-center gap-6 px-1 text-center sm:px-3">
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
        <section className="mx-auto mt-10 grid w-full gap-6 px-1 sm:grid-cols-3 sm:px-3">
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
        <section className="mx-auto mt-12 w-full max-w-4xl px-1 sm:px-3">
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

        {/* QR code */}
        <section className="mx-auto mt-12 flex w-full max-w-3xl flex-col items-center gap-4 rounded-2xl border border-slate-800 bg-slate-900/70 px-3 py-8 text-center shadow-inner shadow-black/20 sm:px-5">
          <h2 className="text-2xl font-semibold sm:text-3xl">
            {t('home.qr.title')}
          </h2>
          <p className="max-w-xl text-sm text-slate-300 sm:text-base">
            {t('home.qr.description')}
          </p>
          <div className="rounded-xl bg-white p-4 shadow-lg shadow-black/30">
            <QRCodeSVG
              value={qrValue}
              size={168}
              bgColor="#ffffff"
              fgColor="#0f172a"
            />
          </div>
          <p className="break-all text-xs text-slate-400">
            {qrValue}
          </p>
        </section>

        {/* Footer CTA small */}
        <section className="mx-auto mt-10 w-full max-w-3xl px-1 text-center text-sm text-slate-300 sm:px-0">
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
