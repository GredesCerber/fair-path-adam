import {
  useEffect,
  useMemo,
  useState,
  type ChangeEvent,
  type FormEvent,
} from 'react';
import { Button, Modal } from '@fairpath/ui';
import clsx from 'clsx';
import { useTranslation } from 'next-i18next';
import type { RoomPrivacy } from '@fairpath/shared/types/entities';

export type RoomSettingsValues = {
  name: string;
  minPlayers: number;
  maxPlayers: number;
  roundLimit: number;
  collectTimerSec: number;
  turnTimerSec: number;
  reviewTimerSec: number;
  readyTimerSec: number;
  privacy: RoomPrivacy;
  allowSpectators: boolean;
  autoAdvance: boolean;
  botEnabled: boolean;
};

interface RoomSettingsModalProps {
  open: boolean;
  initialValues: RoomSettingsValues;
  saving?: boolean;
  error?: string | null;
  onSubmit: (values: RoomSettingsValues) => void | Promise<void>;
  onClose: () => void;
}

type FormState = {
  name: string;
  minPlayers: string;
  maxPlayers: string;
  roundLimit: string;
  collectTimerSec: string;
  turnTimerSec: string;
  reviewTimerSec: string;
  readyTimerSec: string;
  privacy: RoomPrivacy;
  allowSpectators: boolean;
  autoAdvance: boolean;
  botEnabled: boolean;
};

export const RoomSettingsModal = ({
  open,
  initialValues,
  saving = false,
  error,
  onSubmit,
  onClose,
}: RoomSettingsModalProps) => {
  const { t } = useTranslation('common');
  const [form, setForm] = useState<FormState>(() =>
    mapInitialToForm(initialValues),
  );
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setForm(mapInitialToForm(initialValues));
      setValidationError(null);
    }
  }, [open, initialValues]);

  const disableInputs = saving;

  const handleNumberChange =
    (field: keyof FormState) => (event: ChangeEvent<HTMLInputElement>) => {
      const value = event.target.value;

      setForm((prev) => {
        const next = { ...prev, [field]: value } as FormState;

        if (field === 'turnTimerSec') {
          next.collectTimerSec = value;
        } else if (field === 'collectTimerSec') {
          next.turnTimerSec = value;
        }

        return next;
      });
    };

  const handleTextChange = (event: ChangeEvent<HTMLInputElement>) => {
    setForm((prev) => ({ ...prev, name: event.target.value }));
  };

  const handlePrivacyChange = (event: ChangeEvent<HTMLSelectElement>) => {
    const nextPrivacy = event.target.value === 'PRIVATE' ? 'PRIVATE' : 'PUBLIC';
    setForm((prev) => ({ ...prev, privacy: nextPrivacy }));
  };

  const handleCheckboxChange =
    (field: keyof FormState) => (event: ChangeEvent<HTMLInputElement>) => {
      setForm((prev) => ({ ...prev, [field]: event.target.checked }));
    };

  const derivedValues = useMemo<RoomSettingsValues | null>(() => {
    const parsed = parseForm(form);
    if (!parsed) {
      return null;
    }
    return parsed;
  }, [form]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!derivedValues) {
      setValidationError(t('rooms.settingsForm.validation.requiredFields'));
      return;
    }

    const errorMessage = validateValues(
      derivedValues,
      t('rooms.settingsForm.validation.invalidLimits'),
    );
    if (errorMessage) {
      setValidationError(errorMessage);
      return;
    }

    setValidationError(null);
    await Promise.resolve(onSubmit(derivedValues));
  };

  const handleCancel = () => {
    if (saving) {
      return;
    }
    onClose();
  };

  return (
    <Modal open={open}>
      <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/80 p-2 sm:p-4">
        <form
          onSubmit={handleSubmit}
          className="w-full max-w-[min(960px,calc(100vw-16px))] space-y-6 rounded-lg border border-white/10 bg-slate-900/95 p-5 shadow-2xl sm:p-6"
        >
          <header className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs uppercase tracking-wide text-slate-500">
                {t('rooms.settingsForm.titleHint')}
              </p>
              <h2 className="text-2xl font-semibold text-slate-100">
                {t('rooms.settingsForm.title')}
              </h2>
            </div>
            <button
              type="button"
              onClick={handleCancel}
              className="rounded-md bg-slate-800 px-3 py-1 text-xs font-semibold text-slate-200 hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-60"
              disabled={saving}
            >
              {t('rooms.actions.close')}
            </button>
          </header>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <label className="flex flex-col gap-2 text-sm">
              <span className="text-xs uppercase tracking-wide text-slate-500">
                {t('rooms.settingsForm.name')}
              </span>
              <input
                type="text"
                value={form.name}
                onChange={handleTextChange}
                maxLength={64}
                disabled={disableInputs}
                className="w-full rounded-md border border-slate-800 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus:border-emerald-500 focus:outline-none"
              />
            </label>

            <label className="flex flex-col gap-2 text-sm">
              <span className="text-xs uppercase tracking-wide text-slate-500">
                {t('rooms.settingsForm.privacy.label')}
              </span>
              <select
                value={form.privacy}
                onChange={handlePrivacyChange}
                disabled={disableInputs}
                className="w-full rounded-md border border-slate-800 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus:border-indigo-500 focus:outline-none"
              >
                <option value="PUBLIC">
                  {t('rooms.settingsForm.privacy.public')}
                </option>
                <option value="PRIVATE">
                  {t('rooms.settingsForm.privacy.private')}
                </option>
              </select>
            </label>

            <NumberField
              label={t('rooms.settingsForm.minPlayers')}
              value={form.minPlayers}
              onChange={handleNumberChange('minPlayers')}
              min={1}
              disabled={disableInputs}
            />

            <NumberField
              label={t('rooms.settingsForm.maxPlayers')}
              value={form.maxPlayers}
              onChange={handleNumberChange('maxPlayers')}
              min={1}
              disabled={disableInputs}
            />

            <NumberField
              label={t('rooms.settingsForm.roundLimit')}
              value={form.roundLimit}
              onChange={handleNumberChange('roundLimit')}
              min={1}
              disabled={disableInputs}
            />

            <NumberField
              label={t('rooms.settingsForm.collectTimerSec')}
              value={form.collectTimerSec}
              onChange={handleNumberChange('collectTimerSec')}
              min={15}
              step={15}
              disabled={disableInputs}
            />

            <NumberField
              label={t('rooms.settingsForm.turnTimerSec')}
              value={form.turnTimerSec}
              onChange={handleNumberChange('turnTimerSec')}
              min={15}
              step={15}
              disabled={disableInputs}
            />

            <NumberField
              label={t('rooms.settingsForm.reviewTimerSec')}
              value={form.reviewTimerSec}
              onChange={handleNumberChange('reviewTimerSec')}
              min={30}
              step={15}
              disabled={disableInputs}
            />

            <NumberField
              label={t('rooms.settingsForm.readyTimerSec')}
              value={form.readyTimerSec}
              onChange={handleNumberChange('readyTimerSec')}
              min={10}
              step={5}
              disabled={disableInputs}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <ToggleField
              label={t('rooms.settingsForm.allowSpectators')}
              checked={form.allowSpectators}
              onChange={handleCheckboxChange('allowSpectators')}
              disabled={disableInputs}
            />
            <ToggleField
              label={t('rooms.settingsForm.autoAdvance')}
              checked={form.autoAdvance}
              onChange={handleCheckboxChange('autoAdvance')}
              disabled={disableInputs}
            />
            <ToggleField
              label={t('rooms.settingsForm.botEnabled')}
              checked={form.botEnabled}
              onChange={handleCheckboxChange('botEnabled')}
              disabled={disableInputs}
            />
          </div>

          <footer className="space-y-3">
            {validationError ? (
              <p className="text-sm text-amber-300" role="alert">
                {validationError}
              </p>
            ) : null}
            {error ? (
              <p className="text-sm text-rose-300" role="alert">
                {error}
              </p>
            ) : null}
            <div className="flex flex-wrap justify-end gap-3">
              <Button
                type="button"
                variant="ghost"
                onClick={handleCancel}
                disabled={saving}
                className="border border-white/10 bg-transparent text-sm text-slate-200 hover:bg-white/10"
              >
                {t('rooms.actions.cancel')}
              </Button>
              <Button
                type="submit"
                disabled={saving}
                className="bg-emerald-600 text-sm hover:bg-emerald-500"
              >
                {saving ? t('rooms.actions.saving') : t('rooms.actions.save')}
              </Button>
            </div>
          </footer>
        </form>
      </div>
    </Modal>
  );
};

type NumberFieldProps = {
  label: string;
  value: string;
  onChange: (event: ChangeEvent<HTMLInputElement>) => void;
  min?: number;
  step?: number;
  disabled?: boolean;
};

const NumberField = ({
  label,
  value,
  onChange,
  min,
  step,
  disabled,
}: NumberFieldProps) => (
  <label className="flex flex-col gap-2 text-sm">
    <span className="text-xs uppercase tracking-wide text-slate-500">
      {label}
    </span>
    <input
      type="number"
      value={value}
      onChange={onChange}
      min={min}
      step={step}
      disabled={disabled}
      className="w-full rounded-md border border-slate-800 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus:border-emerald-500 focus:outline-none"
    />
  </label>
);

type ToggleFieldProps = {
  label: string;
  checked: boolean;
  onChange: (event: ChangeEvent<HTMLInputElement>) => void;
  disabled?: boolean;
};

const ToggleField = ({
  label,
  checked,
  onChange,
  disabled,
}: ToggleFieldProps) => (
  <label className="flex items-center justify-between gap-3 rounded-md border border-slate-800 bg-slate-950 px-4 py-3 text-sm text-slate-200">
    <span>{label}</span>
    <input
      type="checkbox"
      checked={checked}
      onChange={onChange}
      disabled={disabled}
      className={clsx(
        'h-5 w-5 cursor-pointer rounded border border-slate-700 bg-slate-900 accent-emerald-500',
        disabled && 'cursor-not-allowed opacity-60',
      )}
    />
  </label>
);

function mapInitialToForm(values: RoomSettingsValues): FormState {
  return {
    name: values.name ?? '',
    minPlayers: values.minPlayers.toString(),
    maxPlayers: values.maxPlayers.toString(),
    roundLimit: values.roundLimit.toString(),
    collectTimerSec: values.collectTimerSec.toString(),
    turnTimerSec: values.turnTimerSec.toString(),
    reviewTimerSec: values.reviewTimerSec.toString(),
    readyTimerSec: values.readyTimerSec.toString(),
    privacy: values.privacy,
    allowSpectators: values.allowSpectators,
    autoAdvance: values.autoAdvance,
    botEnabled: values.botEnabled,
  };
}

function parseForm(form: FormState): RoomSettingsValues | null {
  const parsed = {
    name: form.name.trim(),
    minPlayers: Number(form.minPlayers),
    maxPlayers: Number(form.maxPlayers),
    roundLimit: Number(form.roundLimit),
    collectTimerSec: Number(form.collectTimerSec),
    turnTimerSec: Number(form.turnTimerSec),
    reviewTimerSec: Number(form.reviewTimerSec),
    readyTimerSec: Number(form.readyTimerSec),
    privacy: form.privacy,
    allowSpectators: form.allowSpectators,
    autoAdvance: form.autoAdvance,
    botEnabled: form.botEnabled,
  } satisfies RoomSettingsValues;

  const numericFields = [
    parsed.minPlayers,
    parsed.maxPlayers,
    parsed.roundLimit,
    parsed.collectTimerSec,
    parsed.turnTimerSec,
    parsed.reviewTimerSec,
    parsed.readyTimerSec,
  ];

  if (numericFields.some((value) => Number.isNaN(value) || value <= 0)) {
    return null;
  }

  return parsed;
}

function validateValues(
  values: RoomSettingsValues,
  limitsMessage: string,
): string | null {
  if (values.minPlayers > values.maxPlayers) {
    return limitsMessage;
  }

  return null;
}

export default RoomSettingsModal;
