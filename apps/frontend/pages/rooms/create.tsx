import { useState } from 'react';
import { useTranslation } from 'next-i18next/pages';
import { useRouter } from 'next/router';
import { AppLayout } from '../../components/layout/AppLayout';
import { Alert, Button, Card, Input, Slider } from '../../components/ui';
import { getSocket, connectSocket } from '../../lib/socket';
import { translationProps } from '../../lib/pageProps';
import { useErrorText } from '../../lib/useErrorText';

type Ack = { ok: boolean; data?: { room: { id: string } }; error?: { code?: string } };

export default function CreateRoomPage() {
  const { t } = useTranslation('common');
  const errorText = useErrorText();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [missing, setMissing] = useState<{ name?: boolean; password?: boolean }>({});

  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [isPrivate, setIsPrivate] = useState(false);
  const [roundLimit, setRoundLimit] = useState(5);
  const [maxPlayers, setMaxPlayers] = useState(6);
  const [botEnabled, setBotEnabled] = useState(false);

  const create = () =>
    new Promise<Ack>((resolve) => {
      const socket = getSocket();
      const timeout = setTimeout(() => {
        // Or the next connection would still create this room.
        socket.off('connect', send);
        resolve({ ok: false, error: { code: 'network' } });
      }, 10_000);
      function send() {
        socket.emit(
          'room:create',
          {
            name: name.trim(),
            config: {
              privacy: isPrivate ? 'PRIVATE' : 'PUBLIC',
              password: isPrivate ? password.trim() : undefined,
              roundLimit,
              maxPlayers,
              botEnabled,
              locale: router.locale,
            },
          },
          (ack: Ack) => {
            clearTimeout(timeout);
            resolve(ack);
          },
        );
      }
      connectSocket();
      if (socket.connected) send();
      else socket.once('connect', send);
    });

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const problems = { name: !name.trim(), password: isPrivate && !password.trim() };
    setMissing(problems);
    if (problems.name || problems.password) return;
    setLoading(true);
    setError(null);
    const ack = await create();
    if (ack.ok && ack.data) {
      await router.push(`/game/${ack.data.room.id}`);
      return;
    }
    setError(ack.error?.code ?? 'create_failed');
    setLoading(false);
  };

  const check = 'flex min-h-[44px] cursor-pointer items-center gap-3';

  return (
    <AppLayout title={t('nav.create')}>
      <div className="mx-auto max-w-xl px-3 py-6 sm:px-6">
        <Card>
          <h1 className="mb-4 text-2xl font-bold">{t('nav.create')}</h1>
          <form onSubmit={submit} noValidate className="space-y-4">
            <Input
              label={t('rooms.form.name')}
              value={name}
              onChange={(event) => setName(event.target.value)}
              required
              maxLength={50}
              placeholder={t('rooms.form.namePlaceholder')}
              error={missing.name && !name.trim() ? t('rooms.form.nameRequired') : null}
            />
            <label className={check}>
              <input
                type="checkbox"
                checked={isPrivate}
                onChange={(event) => setIsPrivate(event.target.checked)}
                className="h-5 w-5 accent-primary"
              />
              <span className="font-medium">{t('rooms.form.private')}</span>
            </label>
            {isPrivate && (
              <Input
                label={t('rooms.form.password')}
                type="password"
                autoComplete="off"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
                error={
                  missing.password && !password.trim() ? t('rooms.form.passwordRequired') : null
                }
              />
            )}
            <Slider
              label={t('rooms.form.rounds')}
              min={1}
              max={10}
              value={roundLimit}
              onChange={setRoundLimit}
            />
            <Slider
              label={t('rooms.form.maxPlayers')}
              min={2}
              max={8}
              value={maxPlayers}
              onChange={setMaxPlayers}
            />
            <label className={`${check} rounded-lg bg-muted p-3`}>
              <input
                type="checkbox"
                checked={botEnabled}
                onChange={(event) => setBotEnabled(event.target.checked)}
                className="h-5 w-5 shrink-0 accent-primary"
              />
              <span>
                <span className="block font-medium">{t('rooms.form.bot')}</span>
                <span className="block text-sm text-secondary">{t('rooms.form.botHint')}</span>
              </span>
            </label>
            {error && <Alert>{errorText(error)}</Alert>}
            <div className="flex flex-col-reverse gap-3 sm:flex-row">
              <Button variant="ghost" fullWidth onClick={() => router.back()}>
                {t('common.cancel')}
              </Button>
              <Button type="submit" fullWidth loading={loading}>
                {t('rooms.form.submit')}
              </Button>
            </div>
          </form>
        </Card>
      </div>
    </AppLayout>
  );
}

export const getStaticProps = translationProps;
