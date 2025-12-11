import { PropsWithChildren } from 'react';
import { useRouter } from 'next/router';
import { useTranslation } from 'next-i18next';
import Nav from './Nav';

export const Layout = ({ children }: PropsWithChildren) => {
  const { t } = useTranslation('common');
  const router = useRouter();
  const year = new Date().getFullYear();

  const isFullBleed = router.pathname.startsWith('/game');
  const mainClass = isFullBleed
    ? 'w-full flex-1 px-3 pb-10 pt-5 sm:px-5 lg:px-6'
    : 'mx-auto w-full max-w-5xl flex-1 px-4 pb-10 pt-6 sm:px-6 lg:px-8';
  const footerClass = isFullBleed
    ? 'w-full border-t border-white/5 px-3 py-6 text-center text-sm text-slate-400 sm:px-5 lg:px-6'
    : 'mx-auto w-full max-w-5xl border-t border-white/5 px-4 py-6 text-center text-sm text-slate-400 sm:px-6 lg:px-8';

  return (
    <div className="flex min-h-screen flex-col bg-gradient-to-b from-slate-950 via-slate-900 to-slate-800 text-white">
      <Nav />
      <main className={mainClass}>{children}</main>
      <footer className={footerClass}>{t('layout.footer', { year })}</footer>
    </div>
  );
};

export default Layout;
