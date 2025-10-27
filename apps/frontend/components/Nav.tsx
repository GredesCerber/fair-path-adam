import Image from 'next/image';
import Link from 'next/link';
import { useTranslation } from 'next-i18next';
import { useEffect, useState } from 'react';

export const Nav = () => {
  const { t } = useTranslation('common');
  const [loggedIn, setLoggedIn] = useState(false);

  useEffect(() => {
    try {
      setLoggedIn(Boolean(localStorage.getItem('accessToken')));
    } catch {
      setLoggedIn(false);
    }
  }, []);

  const handleLogout = () => {
    try {
      localStorage.removeItem('accessToken');
    } catch {}
    setLoggedIn(false);
    // reload to reflect auth state
    window.location.href = '/';
  };

  return (
    <nav className="mx-auto flex max-w-5xl items-center justify-between p-4">
      <div className="flex items-center gap-4">
        <Link href="/" className="group flex items-center gap-3 font-bold text-lg">
          <Image
            src="/logo_1.svg"
            alt={t('nav.logoAlt')}
            width={40}
            height={40}
            priority
            className="transition-transform duration-150 group-hover:scale-105"
          />
          <span>FairPathAdam</span>
        </Link>
        <Link href="/rooms" className="text-sm text-slate-300 hover:text-white">
          {t('nav.rooms')}
        </Link>
        <Link href="/docs" className="text-sm text-slate-300 hover:text-white">
          {t('nav.docs')}
        </Link>
      </div>

      <div className="flex items-center gap-3">
        {!loggedIn ? (
          <>
            <Link href="/auth/login" className="text-sm text-slate-300 hover:text-white">
              {t('nav.login')}
            </Link>
            <Link href="/auth/register" className="rounded-md bg-primary px-3 py-1 text-sm font-semibold">
              {t('nav.register')}
            </Link>
          </>
        ) : (
          <>
            <Link href="/profile" className="text-sm text-slate-300 hover:text-white">
              {t('nav.profile')}
            </Link>
            <button onClick={handleLogout} className="text-sm text-slate-300 hover:text-white">
              {t('nav.logout')}
            </button>
          </>
        )}
      </div>
    </nav>
  );
};

export default Nav;
