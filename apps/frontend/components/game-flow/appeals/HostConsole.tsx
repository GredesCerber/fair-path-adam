import { useState, useCallback, useMemo, type ChangeEvent } from 'react';
import type { RoundAppeal, RoundAppealStatus, GameVirtueCard } from '@fairpath/shared';
import { Button } from '@fairpath/ui';

import type { TranslateFn, ActionStatus, AppealAdvanceInput, AppealResolveInput } from '../types';
import { VIRTUE_COLORS, DEFAULT_DURATIONS } from './constants';
import { VirtueSlider, clampSliderValue } from './VirtueSlider';

export interface HostConsoleProps {
  appeal: RoundAppeal;
  card: GameVirtueCard | null;
  roundNumber: number;
  t: TranslateFn;
  onAdvanceAppealStage?: (input: AppealAdvanceInput) => Promise<boolean>;
  advanceStatus: ActionStatus;
  onResolveAppealSession?: (input: AppealResolveInput) => Promise<boolean>;
  resolveStatus: ActionStatus;
  /** Compact mode for mobile layouts */
  compact?: boolean;
}

/**
 * Host console for appeal stage.
 * Contains three virtue sliders + textarea + CTA buttons grouped by stage.
 */
export function HostConsole({
  appeal,
  card,
  roundNumber,
  t,
  onAdvanceAppealStage,
  advanceStatus,
  onResolveAppealSession,
  resolveStatus,
  compact = false,
}: HostConsoleProps) {
  const honestyMax = card?.honesty ?? 1;
  const justiceMax = card?.justice ?? 1;
  const responsibilityMax = card?.responsibility ?? 1;

  const [discussionDuration, setDiscussionDuration] = useState(
    DEFAULT_DURATIONS.discussion.toString(),
  );
  const [votingDuration, setVotingDuration] = useState(
    DEFAULT_DURATIONS.voting.toString(),
  );

  const [finalHonestyInput, setFinalHonestyInput] = useState(() =>
    typeof appeal.finalHonesty === 'number' && Number.isFinite(appeal.finalHonesty)
      ? appeal.finalHonesty.toString()
      : (honestyMax / 2).toFixed(1),
  );
  const [finalJusticeInput, setFinalJusticeInput] = useState(() =>
    typeof appeal.finalJustice === 'number' && Number.isFinite(appeal.finalJustice)
      ? appeal.finalJustice.toString()
      : (justiceMax / 2).toFixed(1),
  );
  const [finalResponsibilityInput, setFinalResponsibilityInput] = useState(() =>
    typeof appeal.finalResponsibility === 'number' && Number.isFinite(appeal.finalResponsibility)
      ? appeal.finalResponsibility.toString()
      : (responsibilityMax / 2).toFixed(1),
  );
  const [notes, setNotes] = useState(appeal.resolutionNotes ?? '');
  const [validationError, setValidationError] = useState<string | null>(null);

  const honestyValue = clampSliderValue(finalHonestyInput, honestyMax);
  const justiceValue = clampSliderValue(finalJusticeInput, justiceMax);
  const responsibilityValue = clampSliderValue(finalResponsibilityInput, responsibilityMax);

  // Validate that all values are set before allowing resolve
  const canResolve = useMemo(() => {
    const hasHonesty = honestyValue >= 0;
    const hasJustice = justiceValue >= 0;
    const hasResponsibility = responsibilityValue >= 0;
    return hasHonesty && hasJustice && hasResponsibility;
  }, [honestyValue, justiceValue, responsibilityValue]);

  const handleAdvance = useCallback(
    async (targetStage: 'DISCUSSION' | 'VOTING') => {
      if (!onAdvanceAppealStage) return;
      const source = targetStage === 'DISCUSSION' ? discussionDuration : votingDuration;
      const parsed = Number.parseInt(source, 10);
      const payload: AppealAdvanceInput = {
        appealId: appeal.id,
        roundNumber,
        targetStage,
      };
      if (Number.isFinite(parsed) && parsed > 0) {
        payload.deadlineSeconds = parsed;
      }
      await onAdvanceAppealStage(payload);
    },
    [appeal.id, discussionDuration, onAdvanceAppealStage, roundNumber, votingDuration],
  );

  const handleResolve = useCallback(
    async (status: Exclude<RoundAppealStatus, 'PENDING'>) => {
      if (!onResolveAppealSession) return;
      
      // Validate before resolve
      if (!canResolve) {
        setValidationError(t('gameFlow.appealDesktop.validationError'));
        return;
      }
      setValidationError(null);
      
      const parseMetric = (value: string) => {
        const parsed = Number.parseFloat(value);
        return Number.isFinite(parsed) ? parsed : undefined;
      };
      await onResolveAppealSession({
        appealId: appeal.id,
        roundNumber,
        status,
        finalHonesty: parseMetric(finalHonestyInput),
        finalJustice: parseMetric(finalJusticeInput),
        finalResponsibility: parseMetric(finalResponsibilityInput),
        notes: notes.trim() || undefined,
      });
    },
    [
      appeal.id,
      canResolve,
      finalHonestyInput,
      finalJusticeInput,
      finalResponsibilityInput,
      notes,
      onResolveAppealSession,
      roundNumber,
      t,
    ],
  );

  const containerClass = compact
    ? 'rounded-xl border border-emerald-500/20 bg-slate-950/80 overflow-hidden'
    : 'rounded-2xl border border-emerald-500/20 bg-slate-950/80 overflow-hidden';

  return (
    <div className={containerClass}>
      {/* Header */}
      <div className={`px-4 py-3 border-b border-emerald-500/10 bg-emerald-500/5 ${compact ? 'py-2.5' : ''}`}>
        <div className="flex items-center gap-2">
          <svg
            className={`${compact ? 'w-4 h-4' : 'w-5 h-5'} text-emerald-400`}
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"
            />
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
            />
          </svg>
          <span className={`${compact ? 'text-xs' : 'text-sm'} font-semibold text-emerald-300`}>
            {t('gameFlow.appealPanel.hostActionsHeading')}
          </span>
        </div>
      </div>

      <div className={`${compact ? 'p-3 space-y-3' : 'p-4 space-y-4'}`}>
        {/* Stage Actions */}
        {appeal.stage === 'PENDING' && onAdvanceAppealStage && (
          <div className={`space-y-3 ${compact ? 'p-3' : 'p-4'} rounded-xl border border-slate-800/60 bg-slate-900/50`}>
            <div className="flex items-center gap-2">
              <svg className="w-4 h-4 text-phase-appeal flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                <path d="M2 5a2 2 0 012-2h7a2 2 0 012 2v4a2 2 0 01-2 2H9l-3 3v-3H4a2 2 0 01-2-2V5z" />
                <path d="M15 7v2a4 4 0 01-4 4H9.828l-1.766 1.767c.28.149.599.233.938.233h2l3 3v-3h2a2 2 0 002-2V9a2 2 0 00-2-2h-1z" />
              </svg>
              <span className="text-xs font-medium text-slate-300">
                {t('gameFlow.appealDesktop.startDiscussionTitle')}
              </span>
            </div>
            <p className="text-xs text-slate-500">
              {t('gameFlow.appealPanel.discussionSetupLabel')}
            </p>
            <label className="flex flex-col gap-1.5 text-xs text-slate-400">
              <span>{t('gameFlow.appealPanel.discussionDurationLabel')}</span>
              <input
                type="number"
                min={30}
                step={15}
                className="h-11 rounded-lg border border-slate-700 bg-slate-900/80 px-3 text-sm text-slate-100 focus:border-emerald-500 focus:outline-none"
                value={discussionDuration}
                onChange={(e: ChangeEvent<HTMLInputElement>) => setDiscussionDuration(e.target.value)}
                disabled={advanceStatus.isPending}
              />
            </label>
            <Button
              className="w-full h-11"
              onClick={() => void handleAdvance('DISCUSSION')}
              disabled={advanceStatus.isPending}
            >
              <svg className="w-4 h-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
              </svg>
              {advanceStatus.isPending
                ? t('gameFlow.appealPanel.advancePending')
                : t('gameFlow.appealPanel.advanceToDiscussion')}
            </Button>
            {advanceStatus.error && (
              <p className="text-xs text-rose-400">{advanceStatus.error}</p>
            )}
          </div>
        )}

        {appeal.stage === 'DISCUSSION' && onAdvanceAppealStage && (
          <div className={`space-y-3 ${compact ? 'p-3' : 'p-4'} rounded-xl border border-slate-800/60 bg-slate-900/50`}>
            <div className="flex items-center gap-2">
              <svg className="w-4 h-4 text-sky-400 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                <path d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" />
              </svg>
              <span className="text-xs font-medium text-slate-300">
                {t('gameFlow.appealDesktop.startVotingTitle')}
              </span>
            </div>
            <p className="text-xs text-slate-500">
              {t('gameFlow.appealPanel.votingSetupLabel')}
            </p>
            <label className="flex flex-col gap-1.5 text-xs text-slate-400">
              <span>{t('gameFlow.appealPanel.votingDurationLabel')}</span>
              <input
                type="number"
                min={30}
                step={15}
                className="h-11 rounded-lg border border-slate-700 bg-slate-900/80 px-3 text-sm text-slate-100 focus:border-emerald-500 focus:outline-none"
                value={votingDuration}
                onChange={(e: ChangeEvent<HTMLInputElement>) => setVotingDuration(e.target.value)}
                disabled={advanceStatus.isPending}
              />
            </label>
            <Button
              className="w-full h-11"
              onClick={() => void handleAdvance('VOTING')}
              disabled={advanceStatus.isPending}
            >
              <svg className="w-4 h-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
              </svg>
              {advanceStatus.isPending
                ? t('gameFlow.appealPanel.advancePending')
                : t('gameFlow.appealPanel.advanceToVoting')}
            </Button>
            {advanceStatus.error && (
              <p className="text-xs text-rose-400">{advanceStatus.error}</p>
            )}
          </div>
        )}

        {/* Resolution section with virtue sliders */}
        {onResolveAppealSession && (
          <div className={`space-y-4 ${compact ? 'p-3' : 'p-4'} rounded-xl border border-slate-800/60 bg-slate-900/50`}>
            <div className="flex items-center gap-2">
              <svg className="w-4 h-4 text-emerald-400" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
              <span className="text-xs font-medium text-slate-300">
                {t('gameFlow.appealPanel.resolveHeading')}
              </span>
            </div>

            {/* Virtue sliders */}
            <div className="space-y-4">
              {/* Honesty slider */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className={`flex items-center gap-1.5 ${VIRTUE_COLORS.honesty.text}`}>
                    <span>{VIRTUE_COLORS.honesty.icon}</span>
                    <span>{t('gameFlow.appealPanel.resolveInputs.finalHonesty')}</span>
                  </span>
                  <span className="font-semibold text-slate-100">
                    {honestyValue.toFixed(1)} / {honestyMax.toFixed(1)}
                  </span>
                </div>
                <div className="relative">
                  <input
                    type="range"
                    min={0}
                    max={honestyMax}
                    step={0.1}
                    value={honestyValue}
                    onChange={(e: ChangeEvent<HTMLInputElement>) => setFinalHonestyInput(e.target.value)}
                    disabled={resolveStatus.isPending}
                    className={`w-full h-2 rounded-lg appearance-none cursor-pointer bg-slate-700 ${VIRTUE_COLORS.honesty.accent}`}
                  />
                </div>
              </div>

              {/* Justice slider */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className={`flex items-center gap-1.5 ${VIRTUE_COLORS.justice.text}`}>
                    <span>{VIRTUE_COLORS.justice.icon}</span>
                    <span>{t('gameFlow.appealPanel.resolveInputs.finalJustice')}</span>
                  </span>
                  <span className="font-semibold text-slate-100">
                    {justiceValue.toFixed(1)} / {justiceMax.toFixed(1)}
                  </span>
                </div>
                <div className="relative">
                  <input
                    type="range"
                    min={0}
                    max={justiceMax}
                    step={0.1}
                    value={justiceValue}
                    onChange={(e: ChangeEvent<HTMLInputElement>) => setFinalJusticeInput(e.target.value)}
                    disabled={resolveStatus.isPending}
                    className={`w-full h-2 rounded-lg appearance-none cursor-pointer bg-slate-700 ${VIRTUE_COLORS.justice.accent}`}
                  />
                </div>
              </div>

              {/* Responsibility slider */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className={`flex items-center gap-1.5 ${VIRTUE_COLORS.responsibility.text}`}>
                    <span>{VIRTUE_COLORS.responsibility.icon}</span>
                    <span>{t('gameFlow.appealPanel.resolveInputs.finalResponsibility')}</span>
                  </span>
                  <span className="font-semibold text-slate-100">
                    {responsibilityValue.toFixed(1)} / {responsibilityMax.toFixed(1)}
                  </span>
                </div>
                <div className="relative">
                  <input
                    type="range"
                    min={0}
                    max={responsibilityMax}
                    step={0.1}
                    value={responsibilityValue}
                    onChange={(e: ChangeEvent<HTMLInputElement>) => setFinalResponsibilityInput(e.target.value)}
                    disabled={resolveStatus.isPending}
                    className={`w-full h-2 rounded-lg appearance-none cursor-pointer bg-slate-700 ${VIRTUE_COLORS.responsibility.accent}`}
                  />
                </div>
              </div>
            </div>

            {/* Notes textarea */}
            <label className="flex flex-col gap-1.5 text-xs text-slate-400">
              <span>{t('gameFlow.appealPanel.notesLabel')}</span>
              <textarea
                rows={3}
                className="rounded-xl border border-slate-700 bg-slate-900/80 p-3 text-sm text-slate-100 placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none resize-none"
                placeholder={t('gameFlow.appealDesktop.notesPlaceholder')}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                disabled={resolveStatus.isPending}
              />
            </label>

            {/* Action buttons */}
            <div className="grid grid-cols-2 gap-3">
              <Button
                className="h-11 bg-emerald-600 hover:bg-emerald-700"
                onClick={() => void handleResolve('RESOLVED')}
                disabled={resolveStatus.isPending || !canResolve}
              >
                <svg className="w-4 h-4 mr-1.5" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                </svg>
                {resolveStatus.isPending
                  ? t('gameFlow.appealPanel.resolvePending')
                  : t('gameFlow.appealPanel.resolveAccept')}
              </Button>
              <Button
                variant="secondary"
                className="h-11"
                onClick={() => void handleResolve('REJECTED')}
                disabled={resolveStatus.isPending}
              >
                <svg className="w-4 h-4 mr-1.5" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                </svg>
                {resolveStatus.isPending
                  ? t('gameFlow.appealPanel.resolvePending')
                  : t('gameFlow.appealPanel.resolveReject')}
              </Button>
            </div>

            {validationError && (
              <p className="text-xs text-amber-400">
                {validationError}
              </p>
            )}

            {resolveStatus.error && (
              <p className="text-xs text-rose-400">
                {t('gameFlow.appealPanel.formError', { message: resolveStatus.error })}
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
