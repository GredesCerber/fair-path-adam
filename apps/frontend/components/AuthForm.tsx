import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { useTranslation } from 'next-i18next/pages';
import { api } from '../lib/api';
import { syncSocketAuthToken } from '../lib/socket';
import { useErrorText } from '../lib/useErrorText';
import { AppLayout } from './layout/AppLayout';
import { Alert, Button, Card, Input } from './ui';

const EMAIL_ERRORS = ['invalid_email', 'reserved_email', 'email_in_use'];

export function AuthForm({ mode }: { mode: 'login' | 'register' }) {
  const { t } = useTranslation('common');
  const errorText = useErrorText();
  const router = useRouter();
  const register = mode === 'register';
  const [values, setValues] = useState({ name: '', email: '', password: '', confirm: '' });
  const [error, setError] = useState<string | null>(null);
  const [mismatch, setMismatch] = useState(false);
  const [loading, setLoading] = useState(false);

  const field = (key: keyof typeof values) => ({
    value: values[key],
    required: true,
    onChange: (event: React.ChangeEvent<HTMLInputElement>) =>
      setValues((previous) => ({ ...previous, [key]: event.target.value })),
  });

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    const different = register && values.password !== values.confirm;
    setMismatch(different);
    if (different) return;
    setLoading(true);
    const result = await api<{ accessToken: string }>(`/auth/${mode}`, {
      method: 'POST',
      body: {
        email: values.email,
        password: values.password,
        ...(register ? { displayName: values.name } : {}),
      },
    });
    if (!result.ok) {
      setError(result.error);
      setLoading(false);
      return;
    }
    syncSocketAuthToken(result.data.accessToken);
    await router.push('/rooms');
  };

  const emailError = error && EMAIL_ERRORS.includes(error) ? errorText(error) : null;
  const passwordError = error === 'password_too_short' ? errorText(error) : null;
  const title = t(register ? 'nav.register' : 'nav.login');

  return (
    <AppLayout title={title}>
      <div className="mx-auto max-w-md px-3 py-8">
        <Card>
          <h1 className="text-2xl font-bold">{title}</h1>
          <p className="mb-4 text-sm text-secondary">{t('auth.guestHint')}</p>
          <form onSubmit={submit} className="space-y-4">
            {register && (
              <Input
                label={t('auth.name')}
                autoComplete="nickname"
                maxLength={40}
                {...field('name')}
              />
            )}
            <Input
              label={t('auth.email')}
              type="email"
              autoComplete="email"
              error={emailError}
              {...field('email')}
            />
            <Input
              label={t('auth.password')}
              type="password"
              autoComplete={register ? 'new-password' : 'current-password'}
              minLength={register ? 8 : undefined}
              hint={register ? t('auth.passwordHint') : undefined}
              error={passwordError}
              {...field('password')}
            />
            {register && (
              <Input
                label={t('auth.confirm')}
                type="password"
                autoComplete="new-password"
                error={mismatch ? t('auth.mismatch') : null}
                {...field('confirm')}
              />
            )}
            {error && !emailError && !passwordError && <Alert>{errorText(error)}</Alert>}
            <Button type="submit" fullWidth loading={loading}>
              {title}
            </Button>
          </form>
          <p className="mt-4 text-center text-sm text-secondary">
            {t(register ? 'auth.haveAccount' : 'auth.noAccount')}{' '}
            <Link
              href={register ? '/auth/login' : '/auth/register'}
              className="inline-block py-3 font-semibold text-primary underline"
            >
              {t(register ? 'nav.login' : 'nav.register')}
            </Link>
          </p>
        </Card>
      </div>
    </AppLayout>
  );
}
