import { FormEvent, useState } from 'react';
import { useTranslation } from 'next-i18next';
import { serverSideTranslations } from 'next-i18next/serverSideTranslations';
import Link from 'next/link';

export default function Register() {
  const { t } = useTranslation('common');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    // @todo: Connect to backend registration endpoint.
    console.info('register attempt', { email, password, name });
  };

  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col justify-center gap-6 p-8">
      <h1 className="text-3xl font-semibold">{t('auth.register.title')}</h1>
      <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
        <label className="flex flex-col gap-2">
          <span>{t('auth.name')}</span>
          <input
            className="rounded-md border border-white/20 bg-slate-800 p-3"
            name="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </label>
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
          data-testid="register-submit"
          type="submit"
        >
          {t('auth.register.submit')}
        </button>
      </form>
      <p className="text-sm text-slate-300">
        {t('auth.alreadyHaveAccount')}{' '}
        <Link className="font-semibold text-secondary" href="/auth/login">
          {t('auth.login.link')}
        </Link>
      </p>
    </main>
  );
}

export async function getStaticProps({ locale = 'ru' }) {
  return {
    props: {
      ...(await serverSideTranslations(locale, ['common']))
    }
  };
}
