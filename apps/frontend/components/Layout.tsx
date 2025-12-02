import { PropsWithChildren } from 'react';
import { useTranslation } from 'next-i18next';
import Nav from './Nav';

export const Layout = ({ children }: PropsWithChildren) => {
  const { t } = useTranslation('common');
  const year = new Date().getFullYear();

  return (
    <div className="flex min-h-screen flex-col bg-gradient-to-b from-slate-950 via-slate-900 to-slate-800 text-white">
      <Nav />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 pb-10 pt-6 sm:px-6 lg:px-8">
        {children}
      </main>
      <footer className="mx-auto w-full max-w-5xl border-t border-white/5 px-4 py-6 text-center text-sm text-slate-400 sm:px-6 lg:px-8">
        {t('layout.footer', { year })}
      </footer>
    </div>
  );
};

export default Layout;
