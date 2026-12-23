import { serverSideTranslations } from 'next-i18next/pages/serverSideTranslations';
import { DEFAULT_LOCALE } from './locales';

export async function translationProps({ locale }: { locale?: string }) {
  return {
    props: await serverSideTranslations(locale ?? DEFAULT_LOCALE, ['common']),
  };
}
