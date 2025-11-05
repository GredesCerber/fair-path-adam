import Head from 'next/head';
import Link from 'next/link';
import { useTranslation } from 'next-i18next';
import { serverSideTranslations } from 'next-i18next/serverSideTranslations';

interface DocsPageProps {
  generatedAtIso: string;
}

interface TitleDetailItem {
  title: string;
  detail: string;
}

interface NameDescriptionItem {
  name: string;
  description: string;
}

interface RoleItem {
  role: string;
  detail: string;
}

interface QuestionAnswerItem {
  question: string;
  answer: string;
}

const asArray = <T,>(value: unknown): T[] => (Array.isArray(value) ? (value as T[]) : []);

export default function DocsPage({ generatedAtIso }: DocsPageProps) {
  const { t, i18n } = useTranslation('common');

  const overviewItems = asArray<string>(t('docsPage.overview.items', { returnObjects: true }));
  const setupSteps = asArray<TitleDetailItem>(t('docsPage.setup.steps', { returnObjects: true }));
  const roundPhases = asArray<NameDescriptionItem>(t('docsPage.roundFlow.phases', { returnObjects: true }));
  const roleItems = asArray<RoleItem>(t('docsPage.roles.items', { returnObjects: true }));
  const scoringItems = asArray<string>(t('docsPage.scoring.items', { returnObjects: true }));
  const fairbotItems = asArray<string>(t('docsPage.fairbot.items', { returnObjects: true }));
  const faqItems = asArray<QuestionAnswerItem>(t('docsPage.faq.items', { returnObjects: true }));

  const locale = i18n.language === 'kz' ? 'kk-KZ' : 'ru-RU';
  const formattedDate = new Date(generatedAtIso).toLocaleDateString(locale, {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });
  const updatedLabel = t('docsPage.lastUpdated', { date: formattedDate });

  return (
    <>
      <Head>
        <title>FairPathAdam — {t('docsPage.hero.title')}</title>
        <meta
          name="description"
          content="FairPathAdam rules and game flow overview for players and hosts."
        />
      </Head>
      <main className="space-y-12 py-6">
        <header className="space-y-4">
          <p className="text-sm text-slate-400">{updatedLabel}</p>
          <h1 className="text-3xl font-semibold sm:text-4xl">{t('docsPage.hero.title')}</h1>
          <p className="max-w-3xl text-base text-slate-200 sm:text-lg">{t('docsPage.hero.subtitle')}</p>
          <Link
            href="/rooms"
            className="inline-flex w-fit items-center gap-2 rounded-full bg-primary px-5 py-2 text-sm font-semibold text-white transition hover:bg-primary/80"
          >
            {t('docsPage.ctaRooms')}
          </Link>
        </header>

        <section className="space-y-4 rounded-xl border border-slate-800 bg-slate-900/60 p-6">
          <h2 className="text-2xl font-semibold">{t('docsPage.overview.title')}</h2>
          <ul className="space-y-3 text-sm text-slate-200 sm:text-base">
            {overviewItems.map((item, index) => (
              <li key={index} className="flex gap-3">
                <span className="mt-1 inline-flex h-2 w-2 flex-shrink-0 rounded-full bg-primary" aria-hidden />
                <span>{item}</span>
              </li>
            ))}
          </ul>
          <p className="rounded-md border border-slate-800/60 bg-slate-950/40 px-4 py-3 text-sm text-slate-300">
            {t('docsPage.overview.note')}
          </p>
        </section>

        <section className="space-y-6 rounded-xl border border-slate-800 bg-slate-900/60 p-6">
          <h2 className="text-2xl font-semibold">{t('docsPage.setup.title')}</h2>
          <ol className="space-y-4">
            {setupSteps.map((step, index) => (
              <li key={step.title} className="rounded-lg border border-slate-800/60 bg-slate-950/40 p-4">
                <div className="flex items-start gap-3">
                  <span className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-primary/20 text-sm font-semibold text-primary">
                    {index + 1}
                  </span>
                  <div className="space-y-2">
                    <h3 className="text-lg font-semibold">{step.title}</h3>
                    <p className="text-sm text-slate-300">{step.detail}</p>
                  </div>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section className="space-y-4 rounded-xl border border-slate-800 bg-slate-900/60 p-6">
          <h2 className="text-2xl font-semibold">{t('docsPage.roundFlow.title')}</h2>
          <div className="grid gap-4 md:grid-cols-2">
            {roundPhases.map((phase) => (
              <article key={phase.name} className="rounded-lg border border-slate-800/60 bg-slate-950/40 p-4">
                <h3 className="text-lg font-semibold text-primary">{phase.name}</h3>
                <p className="mt-2 text-sm text-slate-300">{phase.description}</p>
              </article>
            ))}
          </div>
          <p className="rounded-md border border-primary/30 bg-primary/5 px-4 py-3 text-sm text-primary">
            {t('docsPage.roundFlow.tip')}
          </p>
        </section>

        <section className="grid gap-6 md:grid-cols-2">
          <article className="space-y-4 rounded-xl border border-slate-800 bg-slate-900/60 p-6">
            <h2 className="text-2xl font-semibold">{t('docsPage.roles.title')}</h2>
            <ul className="space-y-3">
              {roleItems.map((item) => (
                <li key={item.role} className="rounded-lg border border-slate-800/60 bg-slate-950/40 p-4">
                  <h3 className="text-base font-semibold text-primary">{item.role}</h3>
                  <p className="mt-1 text-sm text-slate-300">{item.detail}</p>
                </li>
              ))}
            </ul>
          </article>

          <article className="space-y-4 rounded-xl border border-slate-800 bg-slate-900/60 p-6">
            <h2 className="text-2xl font-semibold">{t('docsPage.scoring.title')}</h2>
            <ul className="space-y-3 text-sm text-slate-300">
              {scoringItems.map((item, index) => (
                <li key={index} className="flex gap-3">
                  <span className="mt-1 inline-flex h-2 w-2 flex-shrink-0 rounded-full bg-emerald-400" aria-hidden />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </article>
        </section>

        <section className="space-y-6 rounded-xl border border-slate-800 bg-slate-900/60 p-6">
          <h2 className="text-2xl font-semibold">{t('docsPage.fairbot.title')}</h2>
          <ul className="space-y-3 text-sm text-slate-300">
            {fairbotItems.map((item, index) => (
              <li key={index} className="flex gap-3">
                <span className="mt-1 inline-flex h-2 w-2 flex-shrink-0 rounded-full bg-sky-400" aria-hidden />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="space-y-4 rounded-xl border border-slate-800 bg-slate-900/60 p-6">
          <h2 className="text-2xl font-semibold">{t('docsPage.faq.title')}</h2>
          <div className="space-y-3">
            {faqItems.map((item) => (
              <details key={item.question} className="group rounded-lg border border-slate-800/60 bg-slate-950/40 p-4">
                <summary className="cursor-pointer text-base font-semibold text-slate-100">
                  {item.question}
                </summary>
                <p className="mt-2 text-sm text-slate-300">{item.answer}</p>
              </details>
            ))}
          </div>
        </section>
      </main>
    </>
  );
}

export async function getStaticProps({ locale = 'ru' }: { locale: string }) {
  const generatedAtIso = new Date().toISOString();

  return {
    props: {
      generatedAtIso,
      ...(await serverSideTranslations(locale, ['common']))
    }
  };
}
