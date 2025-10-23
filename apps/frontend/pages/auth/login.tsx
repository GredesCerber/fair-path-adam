import { FormEvent, useState } from 'react';
import { useTranslation } from 'next-i18next';
import { serverSideTranslations } from 'next-i18next/serverSideTranslations';

export default function Login() {
  const { t } = useTranslation('common');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    // @todo: Wire up to backend auth endpoint.
    console.info('login attempt', { email, password });
  };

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
        <button className="rounded-md bg-primary px-4 py-2 font-semibold" data-testid="login-submit" type="submit">
          {t('auth.login.submit')}
        </button>
      </form>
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
