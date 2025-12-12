import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'next-i18next';
import { serverSideTranslations } from 'next-i18next/serverSideTranslations';
import type { GetStaticPropsContext } from 'next';
import Image from 'next/image';
import { useRouter } from 'next/router';
import type { AgeCategory, User } from '@fairpath/shared';
import { clearStoredAdminFlag, setStoredAdminFlag } from '../../lib/admin';
import { subscribeProfileRefresh } from '../../lib/profileSync';

const backendUrl =
  process.env.NEXT_PUBLIC_BACKEND_URL ?? 'http://localhost:4200';
const AGE_OPTIONS: AgeCategory[] = [
  'CHILD',
  'TEEN',
  'YOUNG_ADULT',
  'ADULT',
  'SENIOR',
];

interface GeneralFormState {
  displayName: string;
  nickname: string;
  avatarUrl: string;
  bio: string;
  ageCategory: string;
}

interface EmailFormState {
  email: string;
  currentPassword: string;
}

interface PasswordFormState {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

interface ProfileErrorState {
  key: string;
  message?: string;
}

const defaultGeneralState: GeneralFormState = {
  displayName: '',
  nickname: '',
  avatarUrl: '',
  bio: '',
  ageCategory: '',
};

const defaultEmailState: EmailFormState = {
  email: '',
  currentPassword: '',
};

const defaultPasswordState: PasswordFormState = {
  currentPassword: '',
  newPassword: '',
  confirmPassword: '',
};

const formatErrorMessage = (error: unknown) =>
  error instanceof Error ? error.message : String(error);

export default function ProfilePage() {
  const { t } = useTranslation('common');
  const router = useRouter();

  const [profile, setProfile] = useState<User | null>(null);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [profileError, setProfileError] = useState<ProfileErrorState | null>(
    null,
  );

  const [generalForm, setGeneralForm] =
    useState<GeneralFormState>(defaultGeneralState);
  const [emailForm, setEmailForm] = useState<EmailFormState>(defaultEmailState);
  const [passwordForm, setPasswordForm] =
    useState<PasswordFormState>(defaultPasswordState);

  const [generalStatus, setGeneralStatus] = useState<string | null>(null);
  const [emailStatus, setEmailStatus] = useState<string | null>(null);
  const [passwordStatus, setPasswordStatus] = useState<string | null>(null);

  const [generalLoading, setGeneralLoading] = useState(false);
  const [emailLoading, setEmailLoading] = useState(false);
  const [passwordLoading, setPasswordLoading] = useState(false);

  const fetchProfile = useCallback(
    async (options?: { silent?: boolean; signal?: AbortSignal }) => {
      const silent = options?.silent ?? false;
      const signal = options?.signal;
      const token =
        typeof window !== 'undefined'
          ? localStorage.getItem('accessToken')
          : null;

      if (!token) {
        setProfileError({ key: 'not_authenticated' });
        clearStoredAdminFlag();
        if (!silent) {
          setLoadingProfile(false);
        }
        router.replace('/auth/login');
        return;
      }

      if (!silent) {
        setLoadingProfile(true);
      }

      try {
        const res = await fetch(`${backendUrl}/api/profile`, {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${token}`,
          },
          signal,
        });

        if (res.status === 401) {
          setProfileError({ key: 'unauthorized' });
          clearStoredAdminFlag();
          router.replace('/auth/login');
          return;
        }

        if (!res.ok) {
          const json = await res.json().catch(() => ({}));
          const errorKey =
            typeof json.error === 'string' ? json.error : 'load_failed';
          setProfileError({ key: errorKey });
          return;
        }

        const json = await res.json();
        setProfile(json.profile as User);
        setStoredAdminFlag(Boolean(json?.profile?.isAdmin));
        setGeneralForm({
          displayName: json.profile?.displayName ?? '',
          nickname: json.profile?.nickname ?? '',
          avatarUrl: json.profile?.avatarUrl ?? '',
          bio: json.profile?.bio ?? '',
          ageCategory: json.profile?.ageCategory ?? '',
        });
        setEmailForm({
          email: json.profile?.email ?? '',
          currentPassword: '',
        });
        setProfileError(null);
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') {
          return;
        }
        const message = formatErrorMessage(error);
        console.error(error);
        setProfileError({ key: 'generic', message });
      } finally {
        if (!silent) {
          setLoadingProfile(false);
        }
      }
    },
    [router],
  );

  useEffect(() => {
    const abort = new AbortController();
    void fetchProfile({ signal: abort.signal });
    return () => abort.abort();
  }, [fetchProfile]);

  useEffect(() => {
    const unsubscribe = subscribeProfileRefresh(() => {
      void fetchProfile({ silent: true });
    });
    return unsubscribe;
  }, [fetchProfile]);

  const stats = useMemo(() => {
    if (!profile) return null;
    return {
      gamesPlayed: profile.gamesPlayed,
      gamesWon: profile.gamesWon,
      roundsPlayed: profile.roundsPlayed,
      honestyPoints: profile.honestyPoints,
      fairnessPoints: profile.fairnessPoints,
      responsibilityPoints: profile.responsibilityPoints,
      reputation: profile.reputation,
      level: profile.level,
      experiencePoints: profile.experiencePoints,
    };
  }, [profile]);

  const handleGeneralSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setGeneralStatus(null);
    setGeneralLoading(true);

    const token =
      typeof window !== 'undefined'
        ? localStorage.getItem('accessToken')
        : null;
    if (!token) {
      setGeneralStatus(t('profile.messages.authRequired'));
      setGeneralLoading(false);
      return;
    }

    const payload: Record<string, unknown> = {
      displayName: generalForm.displayName,
      nickname: generalForm.nickname || null,
      avatarUrl: generalForm.avatarUrl || null,
      bio: generalForm.bio || null,
      ageCategory: generalForm.ageCategory || null,
    };

    try {
      const res = await fetch(`${backendUrl}/api/profile`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        const errorKey =
          typeof json.error === 'string' ? json.error : 'saveFailed';
        setGeneralStatus(
          t(`profile.errors.${errorKey}`, {
            defaultValue: t('profile.errors.saveFailed'),
          }),
        );
        return;
      }

      const json = await res.json();
      setProfile(json.profile as User);
      setStoredAdminFlag(Boolean(json.profile?.isAdmin));
      setGeneralForm({
        displayName: json.profile.displayName ?? '',
        nickname: json.profile.nickname ?? '',
        avatarUrl: json.profile.avatarUrl ?? '',
        bio: json.profile.bio ?? '',
        ageCategory: json.profile.ageCategory ?? '',
      });
      setGeneralStatus(t('profile.messages.saved'));
    } catch (error) {
      const message = formatErrorMessage(error);
      console.error(error);
      setGeneralStatus(
        t('profile.errors.generic', {
          defaultValue: `Error: ${message}`,
          message,
        }),
      );
    } finally {
      setGeneralLoading(false);
    }
  };

  const handleEmailSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setEmailStatus(null);
    setEmailLoading(true);

    const token =
      typeof window !== 'undefined'
        ? localStorage.getItem('accessToken')
        : null;
    if (!token) {
      setEmailStatus(t('profile.messages.authRequired'));
      setEmailLoading(false);
      return;
    }

    try {
      const res = await fetch(`${backendUrl}/api/profile/email`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(emailForm),
      });

      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        const errorKey =
          typeof json.error === 'string' ? json.error : 'saveFailed';
        setEmailStatus(
          t(`profile.errors.${errorKey}`, {
            defaultValue: t('profile.errors.saveFailed'),
          }),
        );
        return;
      }

      const json = await res.json();
      setProfile(json.profile as User);
      setStoredAdminFlag(Boolean(json.profile?.isAdmin));
      setEmailForm({ email: json.profile.email, currentPassword: '' });
      setGeneralForm((prev) => ({
        ...prev,
        displayName: json.profile.displayName ?? prev.displayName,
      }));
      setEmailStatus(t('profile.messages.emailUpdated'));
    } catch (error) {
      const message = formatErrorMessage(error);
      console.error(error);
      setEmailStatus(
        t('profile.errors.generic', {
          defaultValue: `Error: ${message}`,
          message,
        }),
      );
    } finally {
      setEmailLoading(false);
    }
  };

  const handlePasswordSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPasswordStatus(null);

    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setPasswordStatus(t('profile.errors.passwordMismatch'));
      return;
    }

    const token =
      typeof window !== 'undefined'
        ? localStorage.getItem('accessToken')
        : null;
    if (!token) {
      setPasswordStatus(t('profile.messages.authRequired'));
      return;
    }

    setPasswordLoading(true);

    try {
      const res = await fetch(`${backendUrl}/api/profile/password`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          currentPassword: passwordForm.currentPassword,
          newPassword: passwordForm.newPassword,
        }),
      });

      if (res.status === 204) {
        setPasswordForm(defaultPasswordState);
        setPasswordStatus(t('profile.messages.passwordUpdated'));
        return;
      }

      const json = await res.json().catch(() => ({}));
      const errorKey =
        typeof json.error === 'string' ? json.error : 'saveFailed';
      setPasswordStatus(
        t(`profile.errors.${errorKey}`, {
          defaultValue: t('profile.errors.saveFailed'),
        }),
      );
    } catch (error) {
      const message = formatErrorMessage(error);
      console.error(error);
      setPasswordStatus(
        t('profile.errors.generic', {
          defaultValue: `Error: ${message}`,
          message,
        }),
      );
    } finally {
      setPasswordLoading(false);
    }
  };

  if (loadingProfile) {
    return (
      <main className="flex min-h-screen items-center justify-center">
        <p>{t('profile.loading')}</p>
      </main>
    );
  }

  if (profileError) {
    const message = t(`profile.errors.${profileError.key}`, {
      defaultValue: profileError.message ?? t('profile.errors.load_failed'),
      message: profileError.message,
    });
    return (
      <main className="flex min-h-screen items-center justify-center">
        <p className="text-red-400">{message}</p>
      </main>
    );
  }

  if (!profile) {
    return null;
  }

  return (
    <main className="space-y-10" data-testid="profile-screen">
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-semibold">{t('profile.title')}</h1>
        <p className="text-slate-300">{t('profile.subtitle')}</p>
      </header>

      <section className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <form
          className="rounded-lg border border-white/10 bg-slate-900 p-6"
          onSubmit={handleGeneralSubmit}
        >
          <h2 className="text-xl font-semibold mb-4">
            {t('profile.general.title')}
          </h2>
          <div className="grid gap-4">
            <label className="flex flex-col gap-2">
              <span>{t('profile.general.displayName')}</span>
              <input
                className="rounded-md border border-white/10 bg-slate-800 p-2"
                value={generalForm.displayName}
                onChange={(event) =>
                  setGeneralForm((prev) => ({
                    ...prev,
                    displayName: event.target.value,
                  }))
                }
                required
              />
            </label>
            <label className="flex flex-col gap-2">
              <span>{t('profile.general.nickname')}</span>
              <input
                className="rounded-md border border-white/10 bg-slate-800 p-2"
                value={generalForm.nickname}
                onChange={(event) =>
                  setGeneralForm((prev) => ({
                    ...prev,
                    nickname: event.target.value,
                  }))
                }
                placeholder={t('profile.general.nicknamePlaceholder') ?? ''}
              />
            </label>
            <label className="flex flex-col gap-2">
              <span>{t('profile.general.avatarUrl')}</span>
              <input
                className="rounded-md border border-white/10 bg-slate-800 p-2"
                value={generalForm.avatarUrl}
                onChange={(event) =>
                  setGeneralForm((prev) => ({
                    ...prev,
                    avatarUrl: event.target.value,
                  }))
                }
                placeholder={t('profile.general.avatarPlaceholder')}
              />
            </label>
            <label className="flex flex-col gap-2">
              <span>{t('profile.general.ageCategory')}</span>
              <select
                className="rounded-md border border-white/10 bg-slate-800 p-2"
                value={generalForm.ageCategory}
                onChange={(event) =>
                  setGeneralForm((prev) => ({
                    ...prev,
                    ageCategory: event.target.value,
                  }))
                }
              >
                <option value="">{t('profile.general.ageUnset')}</option>
                {AGE_OPTIONS.map((option) => (
                  <option key={option} value={option}>
                    {t(`profile.ageLabels.${option}`)}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-2">
              <span>{t('profile.general.bio')}</span>
              <textarea
                className="h-28 rounded-md border border-white/10 bg-slate-800 p-2"
                value={generalForm.bio}
                onChange={(event) =>
                  setGeneralForm((prev) => ({
                    ...prev,
                    bio: event.target.value,
                  }))
                }
                maxLength={600}
              />
            </label>
          </div>
          <div className="mt-6 flex items-center gap-3">
            <button
              className="rounded-md bg-primary px-4 py-2 font-semibold"
              type="submit"
              disabled={generalLoading}
            >
              {generalLoading
                ? t('profile.general.saving')
                : t('profile.general.save')}
            </button>
            {generalStatus ? (
              <span className="text-sm text-slate-300">{generalStatus}</span>
            ) : null}
          </div>
        </form>

        <aside className="space-y-6">
          <div className="rounded-lg border border-white/10 bg-slate-900 p-6">
            <h2 className="text-lg font-semibold mb-4">
              {t('profile.stats.title')}
            </h2>
            {profile.avatarUrl ? (
              <Image
                src={profile.avatarUrl}
                alt={profile.displayName}
                width={96}
                height={96}
                className="mb-4 h-24 w-24 rounded-full object-cover"
              />
            ) : null}
            <ul className="space-y-2 text-sm text-slate-200">
              <li>
                <strong>{t('profile.stats.level')}:</strong> {stats?.level}
              </li>
              <li>
                <strong>{t('profile.stats.gamesPlayed')}:</strong>{' '}
                {stats?.gamesPlayed}
              </li>
              <li>
                <strong>{t('profile.stats.gamesWon')}:</strong>{' '}
                {stats?.gamesWon}
              </li>
              <li>
                <strong>{t('profile.stats.roundsPlayed')}:</strong>{' '}
                {stats?.roundsPlayed}
              </li>
              <li>
                <strong>{t('profile.stats.honestyPoints')}:</strong>{' '}
                {stats?.honestyPoints}
              </li>
              <li>
                <strong>{t('profile.stats.fairnessPoints')}:</strong>{' '}
                {stats?.fairnessPoints}
              </li>
              <li>
                <strong>{t('profile.stats.responsibilityPoints')}:</strong>{' '}
                {stats?.responsibilityPoints}
              </li>
              <li>
                <strong>{t('profile.stats.reputation')}:</strong>{' '}
                {stats?.reputation}
              </li>
              <li>
                <strong>{t('profile.stats.experience')}:</strong>{' '}
                {stats?.experiencePoints}
              </li>
            </ul>
          </div>
        </aside>
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <form
          className="rounded-lg border border-white/10 bg-slate-900 p-6"
          onSubmit={handleEmailSubmit}
        >
          <h2 className="text-xl font-semibold mb-4">
            {t('profile.email.title')}
          </h2>
          <label className="flex flex-col gap-2">
            <span>{t('profile.email.address')}</span>
            <input
              className="rounded-md border border-white/10 bg-slate-800 p-2"
              type="email"
              value={emailForm.email}
              onChange={(event) =>
                setEmailForm((prev) => ({ ...prev, email: event.target.value }))
              }
              required
            />
          </label>
          <label className="mt-3 flex flex-col gap-2">
            <span>{t('profile.email.currentPassword')}</span>
            <input
              className="rounded-md border border-white/10 bg-slate-800 p-2"
              type="password"
              value={emailForm.currentPassword}
              onChange={(event) =>
                setEmailForm((prev) => ({
                  ...prev,
                  currentPassword: event.target.value,
                }))
              }
              required
            />
          </label>
          <div className="mt-4 flex items-center gap-3">
            <button
              className="rounded-md bg-secondary px-4 py-2 font-semibold"
              type="submit"
              disabled={emailLoading}
            >
              {emailLoading
                ? t('profile.email.saving')
                : t('profile.email.save')}
            </button>
            {emailStatus ? (
              <span className="text-sm text-slate-300">{emailStatus}</span>
            ) : null}
          </div>
        </form>

        <form
          className="rounded-lg border border-white/10 bg-slate-900 p-6"
          onSubmit={handlePasswordSubmit}
        >
          <h2 className="text-xl font-semibold mb-4">
            {t('profile.password.title')}
          </h2>
          <label className="flex flex-col gap-2">
            <span>{t('profile.password.current')}</span>
            <input
              className="rounded-md border border-white/10 bg-slate-800 p-2"
              type="password"
              value={passwordForm.currentPassword}
              onChange={(event) =>
                setPasswordForm((prev) => ({
                  ...prev,
                  currentPassword: event.target.value,
                }))
              }
              required
            />
          </label>
          <label className="mt-3 flex flex-col gap-2">
            <span>{t('profile.password.new')}</span>
            <input
              className="rounded-md border border-white/10 bg-slate-800 p-2"
              type="password"
              value={passwordForm.newPassword}
              onChange={(event) =>
                setPasswordForm((prev) => ({
                  ...prev,
                  newPassword: event.target.value,
                }))
              }
              required
            />
          </label>
          <label className="mt-3 flex flex-col gap-2">
            <span>{t('profile.password.confirm')}</span>
            <input
              className="rounded-md border border-white/10 bg-slate-800 p-2"
              type="password"
              value={passwordForm.confirmPassword}
              onChange={(event) =>
                setPasswordForm((prev) => ({
                  ...prev,
                  confirmPassword: event.target.value,
                }))
              }
              required
            />
          </label>
          <div className="mt-4 flex items-center gap-3">
            <button
              className="rounded-md bg-accent px-4 py-2 font-semibold"
              type="submit"
              disabled={passwordLoading}
            >
              {passwordLoading
                ? t('profile.password.saving')
                : t('profile.password.save')}
            </button>
            {passwordStatus ? (
              <span className="text-sm text-slate-300">{passwordStatus}</span>
            ) : null}
          </div>
        </form>
      </section>
    </main>
  );
}

export async function getStaticProps({
  locale,
  defaultLocale,
}: GetStaticPropsContext) {
  const resolvedLocale = locale ?? defaultLocale ?? 'ru';
  return {
    props: {
      ...(await serverSideTranslations(resolvedLocale, ['common'])),
    },
  };
}
