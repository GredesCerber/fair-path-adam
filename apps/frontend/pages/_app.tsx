import Head from 'next/head';
import type { AppProps } from 'next/app';
import { appWithTranslation } from 'next-i18next';
import type { UserConfig } from 'next-i18next';
import nextI18NextConfig from '../next-i18next.config.js';
import '../styles/globals.css';
import Layout from '../components/Layout';

function FairPathApp({ Component, pageProps }: AppProps) {
  return (
    <>
      <Head>
        <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
        <link rel="icon" href="/logo_1.svg" type="image/svg+xml" sizes="any" />
        <meta name="theme-color" content="#0e7490" />
      </Head>
      <Layout>
        <Component {...pageProps} />
      </Layout>
    </>
  );
}

// Explicitly cast to UserConfig so Turborepo-based builds hydrate the shared i18n instance.
export default appWithTranslation(
  FairPathApp,
  nextI18NextConfig as unknown as UserConfig,
);
