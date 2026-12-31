import { useState } from 'react';
import { useTranslation } from 'next-i18next/pages';
import type { RoomStatePayload } from '@fairpath/shared';
import type { ActionResult, RoomConfig } from '../../lib/useRoomState';
import { Avatar, Badge, Button, Card, Input } from '../ui';

const FIELDS = [
  { key: 'roundLimit', label: 'rooms.form.rounds', min: 1, max: 20, fallback: 5 },
  { key: 'maxPlayers', label: 'rooms.form.maxPlayers', min: 2, max: 16, fallback: 8 },
  { key: 'turnTimerSec', label: 'rooms.form.answerTime', min: 30, max: 300, fallback: 120 },
  { key: 'reviewTimerSec', label: 'rooms.form.reviewTime', min: 30, max: 180, fallback: 90 },
] as const;

export function Lobby({
  room,
  isHost,
  onStart,
  onSave,
}: {
  room: RoomStatePayload['room'];
  isHost: boolean;
  onStart: () => Promise<ActionResult>;
  onSave: (config: Partial<RoomConfig>) => Promise<ActionResult>;
}) {
  const { t } = useTranslation('common');
  const [draft, setDraft] = useState<Record<string, string> | null>(null);
  const [copied, setCopied] = useState(false);
  const players = (room.players ?? []).filter((player) => player.status !== 'LEFT');
  const config = (room.config ?? {}) as unknown as Partial<Record<string, number>>;
  const value = (field: (typeof FIELDS)[number]) => config[field.key] ?? field.fallback;

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <Card className="lg:col-span-2">
        <h2 className="mb-3 text-lg font-semibold">
          {t('rooms.players')}:{' '}
          {t('rooms.seats', { count: players.length, max: room.config?.maxPlayers ?? 8 })}
        </h2>
        <ul className="space-y-2">
          {players.map((player) => {
            const name = player.displayName || t('game.player');
            return (
              <li key={player.id} className="flex items-center gap-3 rounded-lg bg-muted p-3">
                <Avatar name={name} />
                <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2 gap-y-1">
                <span className="mr-auto break-all font-medium">{name}</span>
                {player.userId === room.hostId && <Badge tone="info">{t('rooms.host')}</Badge>}
                {player.role === 'BOT' ? (
                  <Badge>{t('common.bot')}</Badge>
                ) : (
                  <Badge tone={player.status === 'ACTIVE' ? 'success' : 'warning'}>
                    {t(player.status === 'ACTIVE' ? 'rooms.online' : 'rooms.offline')}
                  </Badge>
                )}
                </div>
              </li>
            );
          })}
        </ul>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <p className="text-secondary">{t('rooms.invite')}</p>
          <Button
            variant="secondary"
            onClick={() => {
              // Without the language prefix: the friend gets their own language.
              const link = `${window.location.origin}/game/${room.id}`;
              void navigator.clipboard?.writeText(link).then(() => setCopied(true));
            }}
          >
            {t(copied ? 'rooms.linkCopied' : 'rooms.copyLink')}
          </Button>
        </div>
      </Card>

      <div className="space-y-4">
        <Card>
          {isHost ? (
            <>
              <Button
                fullWidth
                size="lg"
                disabled={players.length < 2}
                onClick={() => void onStart()}
              >
                {t('rooms.start')}
              </Button>
              {players.length < 2 && (
                <p className="mt-2 text-center text-sm text-secondary">{t('rooms.needPlayers')}</p>
              )}
            </>
          ) : (
            <p role="status" className="text-center text-secondary">
              {t('rooms.waitingHost')}
            </p>
          )}
        </Card>

        <Card>
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="text-lg font-semibold">{t('rooms.settings')}</h2>
            {isHost && !draft && (
              <Button
                variant="ghost"
                onClick={() =>
                  setDraft(
                    Object.fromEntries(FIELDS.map((field) => [field.key, String(value(field))])),
                  )
                }
              >
                {t('rooms.edit')}
              </Button>
            )}
          </div>
          {isHost && draft ? (
            <form
              className="space-y-3"
              onSubmit={(event) => {
                event.preventDefault();
                const patch = Object.fromEntries(
                  FIELDS.map((field) => [field.key, Number(draft[field.key])]),
                );
                void onSave(patch).then((result) => result.ok && setDraft(null));
              }}
            >
              {FIELDS.map((field) => (
                <Input
                  key={field.key}
                  label={t(field.label)}
                  type="number"
                  inputMode="numeric"
                  required
                  min={field.min}
                  max={field.max}
                  value={draft[field.key]}
                  onChange={(event) => setDraft({ ...draft, [field.key]: event.target.value })}
                />
              ))}
              <div className="flex gap-2">
                <Button type="submit" fullWidth>
                  {t('common.save')}
                </Button>
                <Button variant="secondary" onClick={() => setDraft(null)}>
                  {t('common.cancel')}
                </Button>
              </div>
            </form>
          ) : (
            <dl className="space-y-2 text-sm">
              {FIELDS.map((field) => (
                <div key={field.key} className="flex justify-between gap-3">
                  <dt className="text-secondary">{t(field.label)}</dt>
                  <dd className="font-semibold">{value(field)}</dd>
                </div>
              ))}
              {room.isPrivate && <Badge>{t('rooms.private')}</Badge>}
            </dl>
          )}
        </Card>
      </div>
    </div>
  );
}
