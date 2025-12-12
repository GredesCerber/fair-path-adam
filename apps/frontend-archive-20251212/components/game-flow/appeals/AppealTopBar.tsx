import { useMemo, type ReactNode } from 'react';
import type { RoundAppeal, PlayerState } from '@fairpath/shared';

import type { TranslateFn } from '../types';
import { formatCountdown } from '../utils';
import { APPEAL_STAGE_ORDER, GAME_STAGES } from './constants';

export interface AppealTopBarProps {
  appeal: RoundAppeal | null;
  roundNumber: number;
  totalRounds: number;
  players: PlayerState[];
  deadline: string | null;
  remainingSeconds: number;
  currentGameStage: 'appeal';
  t: TranslateFn;
}

/**
 * Sticky top bar for desktop appeal stage.
 * Shows breadcrumbs, timer, initiator, and current status as chips.
 */
export function AppealTopBar({
  appeal,
  roundNumber,
  totalRounds,
  players,
  deadline,
  remainingSeconds,
  t,
}: AppealTopBarProps) {
  const resolvePlayerName = (playerId: string | null | undefined) => {
    if (!playerId) return t('gameFlow.appealPanel.unknownPlayer');
    const match =
      players.find((p) => p.id === playerId) ??
      players.find((p) => p.userId === playerId);
    return match?.displayName ?? match?.nickname ?? playerId;
  };

  const appellantName = appeal ? resolvePlayerName(appeal.playerId) : null;
  const currentStageIndex = appeal
    ? APPEAL_STAGE_ORDER.indexOf(appeal.stage)
    : -1;
  const stageLabel = appeal
    ? t(`gameFlow.appealPanel.stage.${appeal.stage}`)
    : t('gameFlow.appealPanel.noActiveAppeal');
  const statusLabel = appeal
    ? t(`gameFlow.appealPanel.status.${appeal.status}`)
    : null;

  const timerState = useMemo(() => {
    if (!deadline) {
      return {
        label: t('gameFlow.timerInactive'),
        style: 'border-slate-700 bg-slate-800/50 text-slate-400',
      };
    }
    if (remainingSeconds <= 0) {
      return {
        label: t('gameFlow.timerExpired'),
        style: 'border-rose-500/40 bg-rose-500/10 text-rose-300',
      };
    }
    if (remainingSeconds <= 15) {
      return {
        label: formatCountdown(remainingSeconds),
        style: 'border-amber-500/40 bg-amber-500/10 text-amber-300',
      };
    }
    return {
      label: formatCountdown(remainingSeconds),
      style: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300',
    };
  }, [deadline, remainingSeconds, t]);

  return (
    <div className="sticky top-0 z-20 w-full backdrop-blur-md bg-slate-950/90 border-b border-slate-800/60">
      <div className="px-6 py-4">
        {/* Breadcrumbs row */}
        <div className="flex flex-wrap items-center gap-2 mb-3">
          {GAME_STAGES.map((stage, idx) => {
            const isActive = stage.key === 'appeal';
            const isPast = idx < GAME_STAGES.findIndex((s) => s.key === 'appeal');
            const baseStyle =
              'px-3 py-1.5 rounded-full text-xs font-medium transition-colors';
            const activeStyle = isActive
              ? 'bg-phase-appeal/20 text-phase-appeal border border-phase-appeal/40'
              : isPast
                ? 'bg-emerald-500/10 text-emerald-300 border border-emerald-500/30'
                : 'bg-slate-800/50 text-slate-500 border border-slate-700/50';

            return (
              <span key={stage.key} className={`${baseStyle} ${activeStyle}`}>
                {t(stage.labelKey)}
              </span>
            );
          })}
        </div>

        {/* Main info row */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            {/* Round info */}
            <div className="flex flex-col">
              <span className="text-xs uppercase tracking-wider text-slate-500">
                {t('gameFlow.appealPanel.title')}
              </span>
              <span className="text-lg font-semibold text-white">
                {t('gameView.turn.round', { round: roundNumber })}
                {totalRounds > 0 && (
                  <span className="text-slate-400 font-normal"> / {totalRounds}</span>
                )}
              </span>
            </div>

            {/* Timer chip */}
            <div
              className={`flex items-center gap-2 px-4 py-2 rounded-xl border ${timerState.style}`}
            >
              <svg
                className="w-4 h-4"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
              <span className="font-semibold text-sm">{timerState.label}</span>
            </div>
          </div>

          {/* Status chips */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Appellant chip */}
            {appellantName && (
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-full border border-emerald-400/30 bg-emerald-500/10 text-emerald-200 text-sm">
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" />
                </svg>
                <span>{appellantName}</span>
              </div>
            )}

            {/* Stage chip */}
            <div className="px-3 py-1.5 rounded-full border border-phase-appeal/30 bg-phase-appeal/10 text-phase-appeal text-sm font-medium">
              {stageLabel}
            </div>

            {/* Status chip */}
            {statusLabel && (
              <div className="px-3 py-1.5 rounded-full border border-slate-700 bg-slate-800/50 text-slate-300 text-sm">
                {statusLabel}
              </div>
            )}
          </div>
        </div>

        {/* Stage timeline (mini) */}
        {appeal && (
          <div className="flex items-center gap-1 mt-3">
            {APPEAL_STAGE_ORDER.map((stage, idx) => {
              const isCurrent = idx === currentStageIndex;
              const isComplete = idx < currentStageIndex;
              const dotStyle = isCurrent
                ? 'w-3 h-3 rounded-full bg-phase-appeal animate-pulse'
                : isComplete
                  ? 'w-2 h-2 rounded-full bg-emerald-400'
                  : 'w-2 h-2 rounded-full bg-slate-600';
              const lineStyle =
                idx < APPEAL_STAGE_ORDER.length - 1
                  ? isComplete
                    ? 'flex-1 h-0.5 bg-emerald-400/50 mx-1'
                    : 'flex-1 h-0.5 bg-slate-700 mx-1'
                  : '';

              return (
                <div key={stage} className="flex items-center">
                  <div className={dotStyle} title={t(`gameFlow.appealPanel.stage.${stage}`)} />
                  {lineStyle && <div className={lineStyle} />}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
