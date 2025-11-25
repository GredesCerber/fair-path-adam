import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'next-i18next';
import clsx from 'clsx';
import type { RoomPrivacy } from '@fairpath/shared';

const BACKEND_BASE =
  process.env.NEXT_PUBLIC_BACKEND_URL ?? 'http://localhost:4000';

const DEFAULT_CONFIG = {
  minPlayers: 1,
  maxPlayers: 6,
  roundLimit: 6,
  collectTimerSec: 120,
  turnTimerSec: 120,
  reviewTimerSec: 90,
  readyTimerSec: 60,
  privacy: 'PUBLIC' as RoomPrivacy,
  allowSpectators: false,
  autoAdvance: true,
  botEnabled: false,
};

interface RoomCreateFormProps {
  defaultRoomName: string;
  onCreated?: (roomId: string) => void;
  onCancel?: () => void;
  showCancel?: boolean;
  className?: string;
}

export function RoomCreateForm({
  defaultRoomName,
  onCreated,
  onCancel,
  showCancel = true,
  className,
}: RoomCreateFormProps) {
  const { t, i18n } = useTranslation('common');
  const [name, setName] = useState(defaultRoomName);
  const [nameTouched, setNameTouched] = useState(false);
  const [password, setPassword] = useState('');
  const [privacy, setPrivacy] = useState<RoomPrivacy>(DEFAULT_CONFIG.privacy);
  const [minPlayers, setMinPlayers] = useState<string>(
    String(DEFAULT_CONFIG.minPlayers),
  );
  const [maxPlayers, setMaxPlayers] = useState<string>(
    String(DEFAULT_CONFIG.maxPlayers),
  );
  const [roundLimit, setRoundLimit] = useState<string>(
    String(DEFAULT_CONFIG.roundLimit),
  );
  const [collectTimerSec, setCollectTimerSec] = useState<string>(
    String(DEFAULT_CONFIG.collectTimerSec),
  );
  const [turnTimerSec, setTurnTimerSec] = useState<string>(
    String(DEFAULT_CONFIG.turnTimerSec),
  );
  const [reviewTimerSec, setReviewTimerSec] = useState<string>(
    String(DEFAULT_CONFIG.reviewTimerSec),
  );
  const [readyTimerSec, setReadyTimerSec] = useState<string>(
    String(DEFAULT_CONFIG.readyTimerSec),
  );
  const [allowSpectators, setAllowSpectators] = useState<boolean>(
    DEFAULT_CONFIG.allowSpectators,
  );
  const [autoAdvance, setAutoAdvance] = useState<boolean>(
    DEFAULT_CONFIG.autoAdvance,
  );
  const [botEnabled, setBotEnabled] = useState<boolean>(
    DEFAULT_CONFIG.botEnabled,
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    if (!nameTouched) {
      setName(defaultRoomName);
    }
  }, [defaultRoomName, nameTouched]);

  const resolvedName = useMemo(() => {
    const trimmed = name.trim();
    return trimmed.length > 0 ? trimmed : defaultRoomName;
  }, [name, defaultRoomName]);

  const resolveAccessToken = () =>
    typeof window !== 'undefined' ? localStorage.getItem('accessToken') : null;

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setError(null);
    setSuccessMessage(null);
    setValidationError(null);

    try {
      if (typeof window === 'undefined') {
        throw new Error(t('rooms.errors.authUnavailable'));
      }

      const token = resolveAccessToken();
      setLoading(true);

      const configPatch: Record<string, unknown> = {};
      const parsedMinPlayers = parseOptionalNumber(minPlayers);
      const parsedMaxPlayers = parseOptionalNumber(maxPlayers);
      const parsedRoundLimit = parseOptionalNumber(roundLimit);
      const parsedCollectTimerSec = parseOptionalNumber(collectTimerSec);
      const parsedTurnTimerSec = parseOptionalNumber(turnTimerSec);
      const parsedReviewTimerSec = parseOptionalNumber(reviewTimerSec);
      const parsedReadyTimerSec = parseOptionalNumber(readyTimerSec);

      const hasInvalidValue = [
        parsedMinPlayers,
        parsedMaxPlayers,
        parsedRoundLimit,
        parsedCollectTimerSec,
        parsedTurnTimerSec,
        parsedReviewTimerSec,
        parsedReadyTimerSec,
      ].some(
        (value) => value !== undefined && (Number.isNaN(value) || value <= 0),
      );

      if (hasInvalidValue) {
        setLoading(false);
        setValidationError(t('rooms.settingsForm.validation.requiredFields'));
        return;
      }

      if (
        parsedMinPlayers !== undefined &&
        parsedMaxPlayers !== undefined &&
        parsedMinPlayers > parsedMaxPlayers
      ) {
        setLoading(false);
        setValidationError(t('rooms.settingsForm.validation.invalidLimits'));
        return;
      }

      if (parsedMinPlayers !== undefined) {
        configPatch.minPlayers = parsedMinPlayers;
      }
      if (parsedMaxPlayers !== undefined) {
        configPatch.maxPlayers = parsedMaxPlayers;
      }
      if (parsedRoundLimit !== undefined) {
        configPatch.roundLimit = parsedRoundLimit;
      }
      const resolvedCollectTimerSec =
        parsedCollectTimerSec ?? parsedTurnTimerSec;
      if (resolvedCollectTimerSec !== undefined) {
        configPatch.collectTimerSec = resolvedCollectTimerSec;
        configPatch.turnTimerSec = resolvedCollectTimerSec;
      }
      if (parsedReviewTimerSec !== undefined) {
        configPatch.reviewTimerSec = parsedReviewTimerSec;
      }
      if (parsedReadyTimerSec !== undefined) {
        configPatch.readyTimerSec = parsedReadyTimerSec;
      }
      configPatch.allowSpectators = allowSpectators;
      configPatch.autoAdvance = autoAdvance;
      if (password) {
        configPatch.password = password;
        configPatch.privacy = 'PRIVATE';
      } else {
        configPatch.privacy = privacy;
      }
      configPatch.botEnabled = botEnabled;
      configPatch.locale = i18n.language || 'ru';

      const payload: Record<string, unknown> = { name: resolvedName };
      if (Object.keys(configPatch).length > 0) {
        payload.config = configPatch;
      }

      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }

      const res = await fetch(`${BACKEND_BASE}/api/rooms`, {
        method: 'POST',
        headers,
        body: JSON.stringify(payload),
      });

      if (res.status === 201) {
        const { room } = await res.json();
        if (room?.id) {
          if (onCreated) {
            onCreated(room.id);
          } else if (typeof window !== 'undefined') {
            window.location.href = `/game/${room.id}`;
          }
          setSuccessMessage(t('rooms.createPage.success'));
          return;
        }
      }

      const json = await res.json().catch(() => ({}));
      if (res.status === 401) {
        setError(t('rooms.errors.unauthorized'));
      } else {
        setError(json.error || t('rooms.errors.createFailed'));
      }
    } catch (err) {
      setError(t('rooms.errors.generic', { message: String(err) }));
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    setName(defaultRoomName);
    setNameTouched(false);
    setPassword('');
    setPrivacy(DEFAULT_CONFIG.privacy);
    setMinPlayers(String(DEFAULT_CONFIG.minPlayers));
    setMaxPlayers(String(DEFAULT_CONFIG.maxPlayers));
    setRoundLimit(String(DEFAULT_CONFIG.roundLimit));
    setCollectTimerSec(String(DEFAULT_CONFIG.collectTimerSec));
    setTurnTimerSec(String(DEFAULT_CONFIG.turnTimerSec));
    setReviewTimerSec(String(DEFAULT_CONFIG.reviewTimerSec));
    setReadyTimerSec(String(DEFAULT_CONFIG.readyTimerSec));
    setAllowSpectators(DEFAULT_CONFIG.allowSpectators);
    setAutoAdvance(DEFAULT_CONFIG.autoAdvance);
    setBotEnabled(DEFAULT_CONFIG.botEnabled);
    setValidationError(null);
    setError(null);
    setSuccessMessage(null);
    onCancel?.();
  };

  const handleCollectTimerChange = (value: string) => {
    setCollectTimerSec(value);
    setTurnTimerSec(value);
  };

  const handleTurnTimerChange = (value: string) => {
    setTurnTimerSec(value);
    setCollectTimerSec(value);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className={clsx(
        'rounded-lg border border-white/10 bg-slate-900 p-4 shadow-sm',
        className,
      )}
      autoComplete="off"
    >
      <h3 className="mb-1 text-lg font-semibold">{t('rooms.createRoom')}</h3>
      <p className="mb-6 text-sm text-slate-400">
        {t('rooms.createPage.helper')}
      </p>

      {/* Section 1: Basic Information */}
      <section className="space-y-4 rounded-lg border border-slate-700/50 bg-slate-800/30 p-4">
        <div>
          <h4 className="text-sm font-semibold text-emerald-300">
            {t('rooms.createPage.sections.basicInfo')}
          </h4>
          <p className="mt-1 text-xs text-slate-400">
            {t('rooms.createPage.sections.basicInfoHint')}
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <label className="flex flex-col gap-2">
            <span className="text-sm font-medium text-slate-200">
              {t('rooms.name')}
            </span>
            <input
              value={name}
              onChange={(e) => {
                if (!nameTouched) {
                  setNameTouched(true);
                }
                setName(e.target.value);
              }}
              placeholder={defaultRoomName}
              autoComplete="off"
              name="room-name"
              className="rounded-md border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white outline-none focus:border-primary"
            />
          </label>

          <label className="flex flex-col gap-2">
            <span className="text-sm font-medium text-slate-200">
              {t('rooms.settingsForm.privacy.label')}
            </span>
            <select
              value={privacy}
              onChange={(event) =>
                setPrivacy(
                  event.target.value === 'PRIVATE' ? 'PRIVATE' : 'PUBLIC',
                )
              }
              className="rounded-md border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white outline-none focus:border-primary"
            >
              <option value="PUBLIC">
                {t('rooms.settingsForm.privacy.public')}
              </option>
              <option value="PRIVATE">
                {t('rooms.settingsForm.privacy.private')}
              </option>
            </select>
          </label>

          <label className="flex flex-col gap-2 md:col-span-2">
            <span className="text-sm font-medium text-slate-200">
              {t('rooms.form.passwordOptional')}
            </span>
            <input
              type="password"
              value={password}
              onChange={(event) => {
                const nextPassword = event.target.value;
                setPassword(nextPassword);
                if (nextPassword && privacy !== 'PRIVATE') {
                  setPrivacy('PRIVATE');
                } else if (!nextPassword && privacy === 'PRIVATE') {
                  setPrivacy(DEFAULT_CONFIG.privacy);
                }
              }}
              autoComplete="off"
              inputMode="text"
              name="room-access-passcode"
              data-lpignore="true"
              data-1p-ignore="true"
              spellCheck={false}
              autoCapitalize="off"
              className="rounded-md border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white outline-none focus:border-primary"
            />
            <span className="text-xs text-slate-500">
              {t('rooms.createPage.passwordHint')}
            </span>
          </label>
        </div>
      </section>

      {/* Section 2: Player Settings */}
      <section className="mt-4 space-y-4 rounded-lg border border-slate-700/50 bg-slate-800/30 p-4">
        <div>
          <h4 className="text-sm font-semibold text-blue-300">
            {t('rooms.createPage.sections.playerSettings')}
          </h4>
          <p className="mt-1 text-xs text-slate-400">
            {t('rooms.createPage.sections.playerSettingsHint')}
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <NumberInput
            label={t('rooms.settingsForm.minPlayers')}
            value={minPlayers}
            min={1}
            onChange={setMinPlayers}
          />
          <NumberInput
            label={t('rooms.settingsForm.maxPlayers')}
            value={maxPlayers}
            min={1}
            onChange={setMaxPlayers}
          />
          <div className="flex items-center md:col-span-1">
            <ToggleRow
              label={t('rooms.settingsForm.allowSpectators')}
              checked={allowSpectators}
              onChange={setAllowSpectators}
            />
          </div>
        </div>
      </section>

      {/* Section 3: Game Rules */}
      <section className="mt-4 space-y-4 rounded-lg border border-slate-700/50 bg-slate-800/30 p-4">
        <div>
          <h4 className="text-sm font-semibold text-amber-300">
            {t('rooms.createPage.sections.gameRules')}
          </h4>
          <p className="mt-1 text-xs text-slate-400">
            {t('rooms.createPage.sections.gameRulesHint')}
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <NumberInput
            label={t('rooms.settingsForm.roundLimit')}
            value={roundLimit}
            min={1}
            onChange={setRoundLimit}
            hint={t('rooms.createPage.hints.roundLimit')}
          />
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          <ToggleRow
            label={t('rooms.settingsForm.autoAdvance')}
            description={t('rooms.createPage.hints.autoAdvance')}
            checked={autoAdvance}
            onChange={setAutoAdvance}
          />
          <ToggleRow
            label={t('rooms.form.botEnabled')}
            description={t('rooms.form.botEnabledHint')}
            checked={botEnabled}
            onChange={setBotEnabled}
          />
        </div>
      </section>

      {/* Section 4: Timer Settings */}
      <section className="mt-4 space-y-4 rounded-lg border border-slate-700/50 bg-slate-800/30 p-4">
        <div>
          <h4 className="text-sm font-semibold text-purple-300">
            {t('rooms.createPage.sections.timerSettings')}
          </h4>
          <p className="mt-1 text-xs text-slate-400">
            {t('rooms.createPage.sections.timerSettingsHint')}
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <NumberInput
            label={t('rooms.settingsForm.collectTimerSec')}
            value={collectTimerSec}
            min={15}
            step={15}
            onChange={handleCollectTimerChange}
            hint={t('rooms.createPage.hints.collectTimer')}
          />
          <NumberInput
            label={t('rooms.settingsForm.reviewTimerSec')}
            value={reviewTimerSec}
            min={30}
            step={15}
            onChange={setReviewTimerSec}
            hint={t('rooms.createPage.hints.reviewTimer')}
          />
          <NumberInput
            label={t('rooms.settingsForm.readyTimerSec')}
            value={readyTimerSec}
            min={10}
            step={5}
            onChange={setReadyTimerSec}
            hint={t('rooms.createPage.hints.readyTimer')}
          />
        </div>
      </section>

      {validationError ? (
        <p className="mt-4 text-sm text-amber-300" role="alert">
          {validationError}
        </p>
      ) : null}
      {error ? (
        <p className="mt-2 text-sm text-red-400" role="alert">
          {error}
        </p>
      ) : null}
      {successMessage ? (
        <p className="mt-2 text-sm text-emerald-400">{successMessage}</p>
      ) : null}

      <div className="mt-6 flex flex-wrap gap-2">
        <button
          className="rounded-md bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
          type="submit"
          disabled={loading}
        >
          {loading ? t('rooms.actions.creating') : t('rooms.actions.create')}
        </button>
        {showCancel ? (
          <button
            type="button"
            className="rounded-md border border-slate-600 px-4 py-2 text-sm"
            onClick={handleCancel}
          >
            {t('rooms.actions.cancel')}
          </button>
        ) : null}
      </div>
    </form>
  );
}

const parseOptionalNumber = (value: string): number | undefined => {
  if (value.trim() === '') {
    return undefined;
  }
  const parsed = Number(value);
  return parsed;
};

interface NumberInputProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  min?: number;
  step?: number;
  hint?: string;
}

const NumberInput = ({
  label,
  value,
  onChange,
  min,
  step,
  hint,
}: NumberInputProps) => (
  <label className="flex flex-col gap-2">
    <span className="text-xs uppercase tracking-wide text-slate-500">
      {label}
    </span>
    <input
      type="number"
      value={value}
      min={min}
      step={step}
      onChange={(event) => onChange(event.target.value)}
      className="rounded-md border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white outline-none focus:border-primary"
    />
    {hint && <span className="text-xs text-slate-500">{hint}</span>}
  </label>
);

interface ToggleRowProps {
  label: string;
  description?: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}

const ToggleRow = ({
  label,
  description,
  checked,
  onChange,
}: ToggleRowProps) => (
  <label className="flex items-center justify-between gap-3 rounded-md border border-slate-700 bg-slate-900 px-4 py-3 text-sm text-slate-100">
    <span className="flex flex-col">
      <span className="font-medium">{label}</span>
      {description ? (
        <span className="text-xs text-slate-400">{description}</span>
      ) : null}
    </span>
    <input
      type="checkbox"
      checked={checked}
      onChange={(event) => onChange(event.target.checked)}
      className="h-5 w-5 cursor-pointer rounded border border-slate-600 bg-slate-900 accent-emerald-500"
    />
  </label>
);

export default RoomCreateForm;
