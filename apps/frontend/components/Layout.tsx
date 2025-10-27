import { PropsWithChildren } from 'react';
import { useTranslation } from 'next-i18next';
import Nav from './Nav';

export const Layout = ({ children }: PropsWithChildren) => {
  const { t } = useTranslation('common');
  const year = new Date().getFullYear();

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-950 via-slate-900 to-slate-800 text-white">
      <Nav />
      <div className="mx-auto max-w-5xl p-4">{children}</div>
      <footer className="mt-8 border-t border-white/5 p-4 text-center text-sm text-slate-400">
        {t('layout.footer', { year })}
      </footer>
    </div>
  );
};

export default Layout;
