import { FormEvent, useState } from 'react';
import { useTranslation } from 'next-i18next';
import { serverSideTranslations } from 'next-i18next/serverSideTranslations';
import { syncSocketAuthToken, syncSocketUserId } from '../../lib/socket';
import { setStoredAdminFlag } from '../../lib/admin';

export default function Login() {
  const { t } = useTranslation('common');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const backend =
        process.env.NEXT_PUBLIC_BACKEND_URL ?? 'http://localhost:4200';
      const res = await fetch(`${backend}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      if (res.status === 200) {
        const data = await res.json();
        try {
          if (typeof window !== 'undefined') {
            syncSocketAuthToken(data?.accessToken ?? null);
            if (data?.user?.id) {
              syncSocketUserId(data.user.id);
            }
            setStoredAdminFlag(Boolean(data?.user?.isAdmin));
          }
        } catch {}
        // redirect to home
        window.location.href = '/';
        return;
      }

      if (res.status === 401) {
        setError(
          t('auth.errors.invalid_credentials', {
            defaultValue: 'Invalid credentials',
          }),
        );
      } else {
        const json = await res.json().catch(() => ({}));
        const code = typeof json.error === 'string' ? json.error : undefined;
        if (code) {
          setError(t(`auth.errors.${code}`, { defaultValue: code }));
        } else {
          setError(t('auth.errors.unknown', { defaultValue: 'Unknown error' }));
        }
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      console.error(err);
      setError(
        t('auth.errors.generic', {
          defaultValue: `Error: ${message}`,
          message,
        }),
      );
    } finally {
      setLoading(false);
    }
  };

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col justify-center gap-6 p-8">
      <h1 className="text-3xl font-semibold">{t('auth.login.title')}</h1>
      <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
        <label className="flex flex-col gap-2">
          <span>{t('auth.email')}</span>
          <input
            className="rounded-md border border-white/20 bg-slate-800 p-3"
            name="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </label>
        <label className="flex flex-col gap-2">
          <span>{t('auth.password')}</span>
          <input
            className="rounded-md border border-white/20 bg-slate-800 p-3"
            name="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </label>
        <button
          className="rounded-md bg-primary px-4 py-2 font-semibold"
          data-testid="login-submit"
          type="submit"
          disabled={loading}
        >
          {loading
            ? t('auth.login.loading', { defaultValue: 'Loading…' })
            : t('auth.login.submit')}
        </button>
      </form>
      {error ? <p className="text-red-400">{error}</p> : null}
    </main>
  );
}

export async function getStaticProps({ locale = 'ru' }) {
  return {
    props: {
      ...(await serverSideTranslations(locale, ['common'])),
    },
  };
}
