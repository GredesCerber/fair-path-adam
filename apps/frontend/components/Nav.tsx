import Image from 'next/image';
import Link from 'next/link';
import { useTranslation } from 'next-i18next';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import { syncSocketAuthToken, syncSocketUserId } from '../lib/socket';
import { enableSkipRoomLeave, disableSkipRoomLeave } from '../lib/sessionFlags';
import {
  clearStoredAdminFlag,
  getStoredAdminFlag,
  setStoredAdminFlag,
} from '../lib/admin';

export const Nav = () => {
  const { t } = useTranslation('common');
  const initialAdmin = getStoredAdminFlag();
  const [loggedIn, setLoggedIn] = useState(false);
  const [isAdmin, setIsAdmin] = useState<boolean>(Boolean(initialAdmin));
  const [adminResolved, setAdminResolved] = useState<boolean>(
    initialAdmin !== null,
  );
  const [isSwitchingLocale, setIsSwitchingLocale] = useState(false);
  const [storedLocaleApplied, setStoredLocaleApplied] = useState(false);
  const router = useRouter();
  const { locale = 'ru', isReady, asPath, pathname, query } = router;

  useEffect(() => {
    try {
      setLoggedIn(Boolean(localStorage.getItem('accessToken')));
    } catch {
      setLoggedIn(false);
    }
  }, []);

  useEffect(() => {
    if (!loggedIn) {
      setIsAdmin(false);
      setAdminResolved(true);
      clearStoredAdminFlag();
      return;
    }

    let cancelled = false;

    const resolveAdmin = async () => {
      const backend =
        process.env.NEXT_PUBLIC_BACKEND_URL ?? 'http://localhost:4200';

      try {
        let token: string | null = null;
        try {
          token = window.localStorage.getItem('accessToken');
        } catch {
          token = null;
        }

        if (!token) {
          if (!cancelled) {
            setIsAdmin(false);
            setAdminResolved(true);
            clearStoredAdminFlag();
          }
          return;
        }

        const response = await fetch(`${backend}/api/profile`, {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${token}`,
          },
          credentials: 'include',
        });

        if (!response.ok) {
          if (response.status === 401) {
            clearStoredAdminFlag();
            setLoggedIn(false);
          }
          if (!cancelled) {
            setIsAdmin(false);
            setAdminResolved(true);
          }
          return;
        }

        const json = await response.json();
        const adminFlag = Boolean(json?.profile?.isAdmin);

        if (!cancelled) {
          setIsAdmin(adminFlag);
          setAdminResolved(true);
          setStoredAdminFlag(adminFlag);
        }
      } catch (error) {
        console.warn('Failed to resolve admin status', error);
        if (!cancelled) {
          setAdminResolved(true);
        }
      }
    };

    void resolveAdmin();

    return () => {
      cancelled = true;
    };
  }, [loggedIn]);

  useEffect(() => {
    if (!isReady || storedLocaleApplied) {
      return;
    }

    let cancelled = false;

    const applyStoredLocale = async () => {
      try {
        const storedLocale =
          typeof window !== 'undefined'
            ? window.localStorage.getItem('preferredLocale')
            : null;
        if (storedLocale && storedLocale !== locale) {
          await router.replace({ pathname, query }, asPath, {
            locale: storedLocale,
            scroll: false,
          });
        }
      } catch {}

      if (!cancelled) {
        setStoredLocaleApplied(true);
      }
    };

    applyStoredLocale();

    return () => {
      cancelled = true;
    };
  }, [asPath, isReady, locale, pathname, query, router, storedLocaleApplied]);

  const handleLogout = () => {
    try {
      syncSocketAuthToken(null);
      syncSocketUserId(null);
    } catch {}
    clearStoredAdminFlag();
    setLoggedIn(false);
    // reload to reflect auth state
    window.location.href = '/';
  };

  const handleLocaleToggle = async () => {
    const nextLocale = locale === 'ru' ? 'kz' : 'ru';
    try {
      setIsSwitchingLocale(true);
      if (typeof window !== 'undefined') {
        try {
          localStorage.setItem('preferredLocale', nextLocale);
        } catch {}
      }
      enableSkipRoomLeave();
      await router.replace({ pathname, query }, asPath, {
        locale: nextLocale,
        scroll: false,
      });
    } finally {
      disableSkipRoomLeave();
      setIsSwitchingLocale(false);
      setStoredLocaleApplied(true);
    }
  };

  const nextLocale = locale === 'ru' ? 'kz' : 'ru';

  return (
    <nav className="mx-auto flex max-w-5xl items-center justify-between p-4">
      <div className="flex items-center gap-4">
        <Link
          href="/"
          className="group flex items-center gap-3 font-bold text-lg"
        >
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
        <Link
          href="/feedback"
          className="text-sm text-slate-300 hover:text-white"
        >
          {t('nav.feedback')}
        </Link>
        {loggedIn && adminResolved && isAdmin && (
          <Link
            href="/admin/cards"
            className="text-sm text-slate-300 hover:text-white"
          >
            {t('nav.cards')}
          </Link>
        )}
      </div>

      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={handleLocaleToggle}
          disabled={isSwitchingLocale}
          className="rounded-md border border-white/20 px-3 py-1 text-sm text-slate-200 transition hover:border-white/40 hover:text-white disabled:cursor-not-allowed disabled:opacity-60"
          aria-label={t('nav.localeToggle', {
            locale: nextLocale.toUpperCase(),
          })}
          title={t('nav.localeCurrent', { locale: locale.toUpperCase() })}
        >
          {locale.toUpperCase()}
        </button>
        {!loggedIn ? (
          <>
            <Link
              href="/auth/login"
              className="text-sm text-slate-300 hover:text-white"
            >
              {t('nav.login')}
            </Link>
            <Link
              href="/auth/register"
              className="rounded-md bg-primary px-3 py-1 text-sm font-semibold"
            >
              {t('nav.register')}
            </Link>
          </>
        ) : (
          <>
            <Link
              href="/profile"
              className="text-sm text-slate-300 hover:text-white"
            >
              {t('nav.profile')}
            </Link>
            <button
              onClick={handleLogout}
              className="text-sm text-slate-300 hover:text-white"
            >
              {t('nav.logout')}
            </button>
          </>
        )}
      </div>
    </nav>
  );
};

export default Nav;
