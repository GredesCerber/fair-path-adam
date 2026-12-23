import { useState } from 'react';
import { useTranslation } from 'next-i18next/pages';
import { useErrorText } from '../../lib/useErrorText';
import { Button, Card, Input } from '../ui';

export function PasswordForm({
  error,
  onSubmit,
}: {
  error: string | null;
  onSubmit: (password: string) => Promise<unknown>;
}) {
  const { t } = useTranslation('common');
  const errorText = useErrorText();
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);

  return (
    <Card className="mx-auto max-w-md">
      <h1 className="text-2xl font-bold">{t('rooms.password.title')}</h1>
      <p className="mb-4 text-secondary">{t('rooms.password.text')}</p>
      <form
        className="space-y-4"
        onSubmit={async (event) => {
          event.preventDefault();
          if (!password) return;
          setBusy(true);
          await onSubmit(password);
          setBusy(false);
        }}
      >
        <Input
          label={t('rooms.form.password')}
          type="password"
          autoComplete="off"
          autoFocus
          required
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          error={error ? errorText(error) : null}
        />
        <Button type="submit" fullWidth loading={busy}>
          {t('rooms.password.submit')}
        </Button>
      </form>
    </Card>
  );
}
