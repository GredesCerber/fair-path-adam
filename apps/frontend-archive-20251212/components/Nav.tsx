import Image from 'next/image';
import Link from 'next/link';
import { useTranslation } from 'next-i18next';
import { useEffect, useMemo, useState } from 'react';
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
  const [menuOpen, setMenuOpen] = useState(false);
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
      setMenuOpen(false);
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
      setMenuOpen(false);
    }
  };

  const nextLocale = locale === 'ru' ? 'kz' : 'ru';

  const primaryLinks = useMemo(
    () => {
      const base = [
        {
          key: 'rooms',
          href: '/rooms',
          label: t('nav.rooms'),
        },
        {
          key: 'docs',
          href: '/docs',
          label: t('nav.docs'),
        },
        {
          key: 'feedback',
          href: '/feedback',
          label: t('nav.feedback'),
        },
      ];

      if (loggedIn && adminResolved && isAdmin) {
        base.push({
          key: 'cards',
          href: '/admin/cards',
          label: t('nav.cards'),
        });
      }

      return base;
    },
    [adminResolved, isAdmin, loggedIn, t],
  );

  useEffect(() => {
    const handleRouteChange = () => setMenuOpen(false);
    router.events.on('routeChangeComplete', handleRouteChange);
    router.events.on('routeChangeError', handleRouteChange);
    return () => {
      router.events.off('routeChangeComplete', handleRouteChange);
      router.events.off('routeChangeError', handleRouteChange);
    };
  }, [router.events]);

  useEffect(() => {
    if (!menuOpen || typeof document === 'undefined') {
      return;
    }
    const original = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = original;
    };
  }, [menuOpen]);

  useEffect(() => {
    if (!menuOpen) {
      return;
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [menuOpen]);

  const toggleMenu = () => {
    setMenuOpen((prev) => !prev);
  };

  const closeMenu = () => {
    setMenuOpen(false);
  };

  const localeButton = (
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
  );

  const authLinks = loggedIn
    ? [
        {
          key: 'profile',
          href: '/profile',
          label: t('nav.profile'),
          type: 'link' as const,
        },
        {
          key: 'logout',
          label: t('nav.logout'),
          type: 'button' as const,
        },
      ]
    : [
        {
          key: 'login',
          href: '/auth/login',
          label: t('nav.login'),
          type: 'link' as const,
        },
        {
          key: 'register',
          href: '/auth/register',
          label: t('nav.register'),
          type: 'primary-link' as const,
        },
      ];

  const navClassName = menuOpen
    ? 'border-b border-white/5 bg-slate-950'
    : 'border-b border-white/5 bg-slate-950 backdrop-blur md:bg-slate-950/60';

  return (
    <nav className={navClassName}>
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
        <div className="flex items-center gap-5">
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
          <div className="hidden items-center gap-4 text-sm text-slate-300 md:flex">
            {primaryLinks.map((link) => (
              <Link
                key={link.key}
                href={link.href}
                className="transition hover:text-white"
              >
                {link.label}
              </Link>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2 md:gap-3">
          {localeButton}
          <div className="hidden items-center gap-3 md:flex">
            {authLinks.map((link) => {
              if (link.type === 'button') {
                return (
                  <button
                    key={link.key}
                    onClick={handleLogout}
                    className="text-sm text-slate-300 transition hover:text-white"
                  >
                    {link.label}
                  </button>
                );
              }
              if (link.type === 'primary-link') {
                return (
                  <Link
                    key={link.key}
                    href={link.href}
                    className="rounded-md bg-primary px-3 py-1 text-sm font-semibold text-white transition hover:bg-primary/80"
                  >
                    {link.label}
                  </Link>
                );
              }
              return (
                <Link
                  key={link.key}
                  href={link.href}
                  className="text-sm text-slate-300 transition hover:text-white"
                >
                  {link.label}
                </Link>
              );
            })}
          </div>
          <button
            type="button"
            className="rounded-md border border-white/20 p-2 text-slate-200 transition hover:border-white/40 hover:text-white md:hidden"
            onClick={toggleMenu}
            aria-label={menuOpen ? t('nav.menuClose') : t('nav.menuOpen')}
          >
            {menuOpen ? (
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                className="h-5 w-5"
                aria-hidden="true"
              >
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            ) : (
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                className="h-5 w-5"
                aria-hidden="true"
              >
                <line x1="3.5" y1="6" x2="20.5" y2="6" />
                <line x1="3.5" y1="12" x2="20.5" y2="12" />
                <line x1="3.5" y1="18" x2="20.5" y2="18" />
              </svg>
            )}
          </button>
        </div>
      </div>

      {menuOpen ? (
        // Mobile drawer replicates navigation/actions for small screens.
        <div className="md:hidden">
          <div className="fixed inset-0 z-40 flex justify-end px-4 py-6">
            <button
              type="button"
              className="absolute inset-0 bg-slate-950/70 backdrop-blur-sm"
              aria-hidden="true"
              onClick={closeMenu}
            />
            <div
              className="relative ml-auto flex h-full w-full max-w-sm flex-col overflow-y-auto rounded-2xl border border-white/10 bg-slate-950/95 px-6 py-6 shadow-2xl shadow-black/40"
              role="dialog"
              aria-modal="true"
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-slate-200">
                  FairPathAdam
                </span>
                <button
                  type="button"
                  className="rounded-md border border-white/20 p-2 text-slate-200 transition hover:border-white/40 hover:text-white"
                  onClick={closeMenu}
                  aria-label={t('nav.menuClose')}
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    className="h-5 w-5"
                    aria-hidden="true"
                  >
                    <line x1="18" y1="6" x2="6" y2="18" />
                    <line x1="6" y1="6" x2="18" y2="18" />
                  </svg>
                </button>
              </div>

              <nav
                className="mt-6 flex flex-col gap-3 rounded-xl border border-white/10 bg-slate-900/90 p-4 shadow-inner shadow-black/30"
                aria-label={t('nav.menuOpen')}
              >
                {primaryLinks.map((link) => (
                  <Link
                    key={`mobile-${link.key}`}
                    href={link.href}
                    className="text-base font-medium text-slate-100 transition hover:text-white"
                    onClick={closeMenu}
                  >
                    {link.label}
                  </Link>
                ))}
              </nav>

              <div className="mt-6 space-y-4 border-t border-white/10 pt-6">
                <div className="flex gap-3">
                  {localeButton}
                </div>
                <div className="flex flex-col gap-3">
                  {authLinks.map((link) => {
                    if (link.type === 'button') {
                      return (
                        <button
                          key={`mobile-${link.key}`}
                          onClick={() => {
                            closeMenu();
                            handleLogout();
                          }}
                          className="rounded-md border border-white/15 px-3 py-2 text-sm text-slate-100 transition hover:border-white/30 hover:text-white"
                        >
                          {link.label}
                        </button>
                      );
                    }
                    if (link.type === 'primary-link') {
                      return (
                        <Link
                          key={`mobile-${link.key}`}
                          href={link.href}
                          className="rounded-md bg-primary px-3 py-2 text-center text-sm font-semibold text-white transition hover:bg-primary/80"
                          onClick={closeMenu}
                        >
                          {link.label}
                        </Link>
                      );
                    }
                    return (
                      <Link
                        key={`mobile-${link.key}`}
                        href={link.href}
                        className="rounded-md border border-white/15 px-3 py-2 text-sm text-slate-100 transition hover:border-white/30 hover:text-white"
                        onClick={closeMenu}
                      >
                        {link.label}
                      </Link>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </nav>
  );
};

export default Nav;
