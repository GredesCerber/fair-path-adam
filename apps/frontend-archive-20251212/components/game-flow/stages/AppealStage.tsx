import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent, type ReactNode } from 'react';
import type {
  GameRoundAnswer,
  GameVirtueCard,
  PlayerState,
  RoundAppeal,
  RoundAppealStatus,
  RoundAppealVoteChoice,
} from '@fairpath/shared';
import { Button, Card } from '@fairpath/ui';

import type {
  ActionStatus,
  AppealAdvanceInput,
  AppealCommentInput,
  AppealResolveInput,
  AppealVoteInput,
  AppealVoteStatus,
  TranslateFn,
} from '../types';
import { formatCountdown } from '../utils';
import {
  APPEAL_STAGE_ORDER,
  VOTE_CHOICES,
  VIRTUE_COLORS,
  GAME_STAGES,
} from '../appeals/constants';
import { DiscussionFeed } from '../appeals/DiscussionFeed';
import MobileChatOverlay from './MobileChatOverlay';
import { HostConsole } from '../appeals/HostConsole';
import { AppealQueueTable } from '../appeals/AppealQueueTable';
import { AppealHistoryTable } from '../appeals/AppealHistoryTable';

/**
 * Clamp slider value to [0, max], defaulting to max/2 if invalid.
 */
const clampSliderValueWithMax = (value: string | number | null | undefined, max: number): number => {
  const cap = Number.isFinite(max) && max > 0 ? max : 1;
  if (typeof value === 'number' && Number.isFinite(value)) {
    return Math.max(0, Math.min(cap, value));
  }
  if (typeof value === 'string') {
    const parsed = Number.parseFloat(value);
    if (Number.isFinite(parsed)) {
      return Math.max(0, Math.min(cap, parsed));
    }
  }
  return Math.round((cap / 2) * 10) / 10;
};

/**
 * Collapsible accordion section for mobile layouts.
 */
function AccordionSection({
  title,
  badge,
  defaultOpen = false,
  children,
}: {
  title: string;
  badge?: ReactNode;
  defaultOpen?: boolean;
  children: ReactNode;
}) {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  return (
    <div className="rounded-xl border border-slate-800/60 bg-slate-900/60 overflow-hidden">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="flex w-full items-center justify-between gap-2 p-4 text-left"
      >
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold text-slate-100">{title}</span>
          {badge}
        </div>
        <svg
          className={`h-5 w-5 text-slate-400 transition-transform ${isOpen ? 'rotate-180' : ''}`}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>
      {isOpen ? <div className="border-t border-slate-800/60 p-4">{children}</div> : null}
    </div>
  );
}

export interface AppealStageProps {
  progressCard: ReactNode;
  appeal: RoundAppeal | null;
  queue: RoundAppeal[];
  history: RoundAppeal[];
  roundNumber: number;
  card: GameVirtueCard | null;
  answer: GameRoundAnswer | null;
  players: PlayerState[];
  selfId: string | null;
  isHost: boolean;
  t: TranslateFn;
  onSubmitAppealComment?: (input: AppealCommentInput) => Promise<boolean>;
  commentStatus: ActionStatus;
  onSubmitAppealVote?: (input: AppealVoteInput) => Promise<boolean>;
  voteStatus: AppealVoteStatus;
  onAdvanceAppealStage?: (input: AppealAdvanceInput) => Promise<boolean>;
  advanceStatus: ActionStatus;
  onResolveAppealSession?: (input: AppealResolveInput) => Promise<boolean>;
  resolveStatus: ActionStatus;
}

export function AppealStage({
  progressCard,
  appeal,
  queue,
  history,
  roundNumber,
  card,
  answer,
  players,
  selfId,
  isHost,
  t,
  onSubmitAppealComment,
  commentStatus,
  onSubmitAppealVote,
  voteStatus,
  onAdvanceAppealStage,
  advanceStatus,
  onResolveAppealSession,
  resolveStatus,
}: AppealStageProps) {
  if (!appeal) {
    return (
      <div className="space-y-4">
        {progressCard}
        <Card className="rounded-xl border border-slate-800/60 bg-slate-950/80 p-4 md:p-6 text-slate-100">
          <h3 className="text-lg md:text-xl font-semibold">
            {t('gameFlow.appealPanel.title')}
          </h3>
          <p className="mt-2 text-sm text-slate-400">
            {t('gameFlow.appealPanel.noActiveAppeal')}
          </p>
          <p className="mt-3 text-xs text-slate-500">
            {isHost
              ? t('gameFlow.appealPanel.pendingHostHint')
              : t('gameFlow.appealPanel.pendingPlayerHint')}
          </p>
        </Card>
        {/* Mobile: collapsible accordions */}
        <div className="space-y-3 lg:hidden">
          <AccordionSection
            title={t('gameFlow.appealQueue.title')}
            badge={queue.length > 0 ? (
              <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-xs text-emerald-300">
                {queue.length}
              </span>
            ) : null}
            defaultOpen
          >
            <AppealQueueListContent
              activeAppeal={null}
              queue={queue}
              players={players}
              t={t}
              showActiveSummary
            />
          </AccordionSection>
          {history.length > 0 ? (
            <AccordionSection title={t('gameFlow.appealHistory.title')}>
              <AppealHistoryListContent history={history} players={players} t={t} />
            </AccordionSection>
          ) : null}
        </div>
        {/* Desktop: tables with sorting */}
        <div className="hidden lg:grid gap-6 lg:grid-cols-2">
          <AppealQueueTable
            activeAppeal={null}
            queue={queue}
            players={players}
            t={t}
          />
          {history.length > 0 ? (
            <AppealHistoryTable history={history} players={players} t={t} />
          ) : (
            <Card className="border border-slate-800/60 bg-slate-950/60 p-4 text-sm text-slate-400">
              {t('gameFlow.appealHistory.title')}
              <p className="mt-2 text-xs text-slate-500">
                {t('gameFlow.appealQueue.empty')}
              </p>
            </Card>
          )}
        </div>
      </div>
    );
  }

  // Desktop layout (lg and up): 12-column grid with Main Canvas (~60%) + Command Rail (~40%)
  return (
    <div className="space-y-4">
      {progressCard}
      
      {/* Desktop Layout (≥1024px) */}
      <div className="hidden lg:block">
        <AppealDesktopLayout
          appeal={appeal}
          roundNumber={roundNumber}
          card={card}
          answer={answer}
          players={players}
          selfId={selfId}
          isHost={isHost}
          t={t}
          queue={queue}
          history={history}
          onSubmitAppealComment={onSubmitAppealComment}
          commentStatus={commentStatus}
          onSubmitAppealVote={onSubmitAppealVote}
          voteStatus={voteStatus}
          onAdvanceAppealStage={onAdvanceAppealStage}
          advanceStatus={advanceStatus}
          onResolveAppealSession={onResolveAppealSession}
          resolveStatus={resolveStatus}
        />
      </div>
      
      {/* Mobile/Tablet Layout (<1024px) */}
      <div className="lg:hidden">
        <AppealPanel
          appeal={appeal}
          roundNumber={roundNumber}
          card={card}
          answer={answer}
          players={players}
          selfId={selfId}
          isHost={isHost}
          t={t}
          queue={queue}
          history={history}
          onSubmitAppealComment={onSubmitAppealComment}
          commentStatus={commentStatus}
          onSubmitAppealVote={onSubmitAppealVote}
          voteStatus={voteStatus}
          onAdvanceAppealStage={onAdvanceAppealStage}
          advanceStatus={advanceStatus}
          onResolveAppealSession={onResolveAppealSession}
          resolveStatus={resolveStatus}
        />
      </div>
    </div>
  );
}

/**
 * Desktop layout for appeal stage (≥1024px).
 * Three-zone modular layout:
 * - Top Bar (sticky): breadcrumbs, timer, initiator, status chips
 * - Main Canvas (~60%): virtue card, disputed answers, discussion feed, voting
 * - Command Rail (~40%): scoreboard, queue, history, host console
 */
function AppealDesktopLayout({
  appeal,
  roundNumber,
  card,
  answer,
  players,
  selfId,
  isHost,
  t,
  queue,
  history,
  onSubmitAppealComment,
  commentStatus,
  onSubmitAppealVote,
  voteStatus,
  onAdvanceAppealStage,
  advanceStatus,
  onResolveAppealSession,
  resolveStatus,
}: AppealPanelProps) {
  const deadlineIso = useMemo(() => {
    if (appeal.stage === 'DISCUSSION') return appeal.discussionEndsAt ?? null;
    if (appeal.stage === 'VOTING') return appeal.votingEndsAt ?? null;
    return null;
  }, [appeal.discussionEndsAt, appeal.stage, appeal.votingEndsAt]);

  const [remainingMs, setRemainingMs] = useState(() => {
    if (!deadlineIso) return 0;
    const endsAt = new Date(deadlineIso).getTime();
    return Number.isNaN(endsAt) ? 0 : Math.max(0, endsAt - Date.now());
  });

  useEffect(() => {
    if (!deadlineIso) {
      setRemainingMs(0);
      return () => {};
    }
    const update = () => {
      const endsAt = new Date(deadlineIso).getTime();
      if (Number.isNaN(endsAt)) {
        setRemainingMs(0);
        return;
      }
      setRemainingMs(Math.max(0, endsAt - Date.now()));
    };
    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, [deadlineIso]);

  const timerLabel = useMemo(() => {
    if (!deadlineIso) return null;
    if (remainingMs <= 0) return t('gameFlow.appealPanel.timerExpired');
    return formatCountdown(Math.ceil(remainingMs / 1000));
  }, [deadlineIso, remainingMs, t]);

  const resolvePlayerName = useCallback(
    (playerId: string | null | undefined, fallback?: string | null) => {
      if (!playerId) return fallback ?? t('gameFlow.appealPanel.unknownPlayer');
      const match =
        players.find((p) => p.id === playerId) ??
        players.find((p) => p.userId === playerId);
      return match?.displayName ?? match?.nickname ?? fallback ?? playerId;
    },
    [players, t],
  );

  const appellantName = useMemo(
    () => resolvePlayerName(appeal.playerId),
    [appeal.playerId, resolvePlayerName],
  );

  const currentStageIndex = APPEAL_STAGE_ORDER.indexOf(appeal.stage);
  const stageLabel = t(`gameFlow.appealPanel.stage.${appeal.stage}`);
  const statusLabel = t(`gameFlow.appealPanel.status.${appeal.status}`);
  const reasonText = appeal.reason?.trim().length
    ? appeal.reason.trim()
    : t('gameFlow.appealPanel.reasonEmpty');

  const scoreBadges = useMemo(() => {
    const badges: string[] = [];
    if (typeof appeal.submittedScore === 'number' && Number.isFinite(appeal.submittedScore)) {
      badges.push(t('gameFlow.appealPanel.submittedScore', { value: appeal.submittedScore.toFixed(2) }));
    }
    if (typeof appeal.proposedScore === 'number' && Number.isFinite(appeal.proposedScore)) {
      badges.push(t('gameFlow.appealPanel.proposedScore', { value: appeal.proposedScore.toFixed(2) }));
    }
    if (typeof appeal.resolvedScore === 'number' && Number.isFinite(appeal.resolvedScore)) {
      badges.push(t('gameFlow.appealPanel.resolvedScore', { value: appeal.resolvedScore.toFixed(2) }));
    }
    return badges;
  }, [appeal.proposedScore, appeal.resolvedScore, appeal.submittedScore, t]);

  const stageTimeline = useMemo(() => {
    return APPEAL_STAGE_ORDER.map((stage, index) => ({
      key: stage,
      label: t(`gameFlow.appealPanel.stage.${stage}`),
      isActive: index === currentStageIndex,
      isComplete: index < currentStageIndex,
    }));
  }, [currentStageIndex, t]);

  const myVote = useMemo(() => {
    if (!selfId) return null;
    return appeal.votes.find((vote) => vote.voterId === selfId) ?? null;
  }, [appeal.votes, selfId]);

  const voteSummary = useMemo(() => {
    if (appeal.voteSummary) {
      return VOTE_CHOICES.map((choice) => ({
        choice,
        count: appeal.voteSummary?.[choice] ?? 0,
      }));
    }
    const counts = new Map<RoundAppealVoteChoice, number>();
    VOTE_CHOICES.forEach((choice) => counts.set(choice, 0));
    appeal.votes.forEach((vote) => {
      counts.set(vote.choice, (counts.get(vote.choice) ?? 0) + 1);
    });
    return VOTE_CHOICES.map((choice) => ({
      choice,
      count: counts.get(choice) ?? 0,
    }));
  }, [appeal.voteSummary, appeal.votes]);

  const isAppellant = appeal.playerId === selfId;
  const canVote = Boolean(onSubmitAppealVote) && !isAppellant && appeal.stage === 'VOTING';
  const disableVoting = !canVote || voteStatus.isPending;

  const handleVote = useCallback(
    async (choice: RoundAppealVoteChoice) => {
      if (!onSubmitAppealVote || !canVote) return;
      await onSubmitAppealVote({
        appealId: appeal.id,
        roundNumber,
        choice,
      });
    },
    [appeal.id, canVote, onSubmitAppealVote, roundNumber],
  );

  return (
    <div className="space-y-6">
      {/* Sticky Top Bar */}
      <div className="sticky top-0 z-20 -mx-4 px-4 py-4 backdrop-blur-md bg-slate-950/90 border-b border-slate-800/60 rounded-t-2xl">
        {/* Breadcrumbs */}
        <div className="flex flex-wrap items-center gap-2 mb-4">
          {GAME_STAGES.map((stage, idx) => {
            const isActive = stage.key === 'appeal';
            const isPast = idx < GAME_STAGES.findIndex((s) => s.key === 'appeal');
            return (
              <span
                key={stage.key}
                className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
                  isActive
                    ? 'bg-phase-appeal/20 text-phase-appeal border border-phase-appeal/40'
                    : isPast
                      ? 'bg-emerald-500/10 text-emerald-300 border border-emerald-500/30'
                      : 'bg-slate-800/50 text-slate-500 border border-slate-700/50'
                }`}
              >
                {t(stage.labelKey)}
              </span>
            );
          })}
        </div>

        {/* Info row */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            {/* Round info */}
            <div>
              <span className="text-xs uppercase tracking-wider text-slate-500">
                {t('gameFlow.appealPanel.title')}
              </span>
              <h2 className="text-xl font-semibold text-white">
                {t('gameView.turn.round', { round: roundNumber })}
              </h2>
            </div>

            {/* Timer */}
            {timerLabel && (
              <div
                className={`flex items-center gap-2 px-4 py-2 rounded-xl border ${
                  remainingMs <= 15000
                    ? 'border-amber-500/40 bg-amber-500/10 text-amber-300'
                    : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                }`}
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <span className="font-semibold text-sm">{timerLabel}</span>
              </div>
            )}
          </div>

          {/* Status chips */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Appellant */}
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-full border border-emerald-400/30 bg-emerald-500/10 text-emerald-200 text-sm">
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                <path d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" />
              </svg>
              <span>{appellantName}</span>
            </div>

            {/* Stage */}
            <span className="px-3 py-1.5 rounded-full border border-phase-appeal/30 bg-phase-appeal/10 text-phase-appeal text-sm font-medium">
              {stageLabel}
            </span>

            {/* Status */}
            <span className="px-3 py-1.5 rounded-full border border-slate-700 bg-slate-800/50 text-slate-300 text-sm">
              {statusLabel}
            </span>
          </div>
        </div>

        {/* Stage timeline dots */}
        <div className="flex items-center gap-1 mt-4">
          {stageTimeline.map((entry, idx) => (
            <div key={entry.key} className="flex items-center">
              <div
                className={`rounded-full transition-all ${
                  entry.isActive
                    ? 'w-3 h-3 bg-phase-appeal animate-pulse'
                    : entry.isComplete
                      ? 'w-2 h-2 bg-emerald-400'
                      : 'w-2 h-2 bg-slate-600'
                }`}
                title={entry.label}
              />
              {idx < stageTimeline.length - 1 && (
                <div
                  className={`w-8 h-0.5 mx-1 ${
                    entry.isComplete ? 'bg-emerald-400/50' : 'bg-slate-700'
                  }`}
                />
              )}
            </div>
          ))}
        </div>
      </div>

      {/* 12-column grid: Main Canvas (7 cols ~58%) + Command Rail (5 cols ~42%) */}
      <div className="grid grid-cols-12 gap-6">
        {/* Main Canvas */}
        <div className="col-span-7 space-y-6">
          {/* Virtue Card + Disputed Answer */}
          <div className="space-y-4">
            {/* Virtue Card */}
            {card ? (
              <Card className="rounded-2xl border border-slate-800/70 bg-slate-950/70 p-5">
                <p className="text-xs uppercase tracking-wide text-emerald-300 mb-2">
                  {t('gameFlow.appealPanel.cardHeading')}
                </p>
                <h4 className="text-lg font-semibold text-emerald-200">{card.title}</h4>
                <p className="mt-3 text-sm text-slate-200 whitespace-pre-wrap">
                  {card.description}
                </p>
                <div className="mt-4 flex flex-wrap gap-2 text-xs">
                  <span className={`px-3 py-1 rounded-full ${VIRTUE_COLORS.honesty.bg} ${VIRTUE_COLORS.honesty.text} border ${VIRTUE_COLORS.honesty.border}`}>
                    {VIRTUE_COLORS.honesty.icon} {card.honesty.toFixed(1)}
                  </span>
                  <span className={`px-3 py-1 rounded-full ${VIRTUE_COLORS.justice.bg} ${VIRTUE_COLORS.justice.text} border ${VIRTUE_COLORS.justice.border}`}>
                    {VIRTUE_COLORS.justice.icon} {card.justice.toFixed(1)}
                  </span>
                  <span className={`px-3 py-1 rounded-full ${VIRTUE_COLORS.responsibility.bg} ${VIRTUE_COLORS.responsibility.text} border ${VIRTUE_COLORS.responsibility.border}`}>
                    {VIRTUE_COLORS.responsibility.icon} {card.responsibility.toFixed(1)}
                  </span>
                </div>
              </Card>
            ) : (
              <Card className="rounded-2xl border border-dashed border-slate-800/60 bg-slate-950/40 p-5 text-sm text-slate-400">
                {t('gameFlow.appealPanel.cardHeading')}
                <p className="mt-2 text-xs text-slate-500">
                  {t('gameFlow.appealPanel.reasonEmpty')}
                </p>
              </Card>
            )}

            {/* Disputed Answer */}
            {answer ? (
              <Card className="rounded-2xl border border-slate-800/70 bg-slate-950/70 p-5">
                <p className="text-xs uppercase tracking-wide text-emerald-300 mb-2">
                  {t('gameFlow.appealPanel.answerHeading')}
                </p>
                <div className="rounded-xl border border-slate-800/70 bg-slate-900/70 p-4">
                  <p className="text-sm text-slate-100 whitespace-pre-wrap">
                    {answer.text}
                  </p>
                </div>
              </Card>
            ) : null}
          </div>

          {/* Reason section */}
          <Card className="rounded-2xl border border-emerald-400/20 bg-slate-950/60 p-5">
            <p className="mb-3 text-xs uppercase tracking-wide text-slate-400">
              {t('gameFlow.appealPanel.reasonLabel')}
            </p>
            <p className="text-sm text-slate-100 whitespace-pre-wrap">{reasonText}</p>
            {scoreBadges.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {scoreBadges.map((badge) => (
                  <span key={badge} className="px-2.5 py-1 rounded-full text-xs bg-slate-800/60 text-slate-300 border border-slate-700/50">
                    {badge}
                  </span>
                ))}
              </div>
            )}
          </Card>

          {/* Discussion Feed */}
          <Card className="rounded-2xl border border-slate-800/70 bg-slate-950/70 overflow-hidden min-h-[400px] flex flex-col">
            <DiscussionFeed
              appeal={appeal}
              players={players}
              selfId={selfId}
              isHost={isHost}
              t={t}
              onSubmitComment={onSubmitAppealComment}
              commentStatus={commentStatus}
              roundNumber={roundNumber}
            />
          </Card>

          {/* Voting Section */}
          {(appeal.stage === 'VOTING' || appeal.votes.length > 0) && (
            <Card className="rounded-2xl border border-slate-800/70 bg-slate-950/70 p-5">
              <div className="flex items-center justify-between mb-4">
                <p className="text-xs uppercase tracking-wide text-emerald-300">
                  {t('gameFlow.appealPanel.votesHeading')}
                </p>
                <span className="text-xs text-slate-500">
                  {t('gameFlow.appealPanel.voteCount', { count: appeal.votes.length })}
                </span>
              </div>

              {appeal.stage === 'VOTING' && (
                <>
                  <p className="text-sm text-slate-400 mb-3">
                    {t('gameFlow.appealPanel.voteDescription')}
                  </p>
                  {isAppellant && (
                    <p className="text-xs text-amber-300 mb-3">
                      {t('gameFlow.appealPanel.voteDisabledAppellant')}
                    </p>
                  )}
                  <div className="grid grid-cols-3 gap-3 mb-4">
                    {VOTE_CHOICES.map((choice) => {
                      const label = t(`gameFlow.appealPanel.voteAction.${choice}`);
                      const isActive = voteStatus.choice === choice || myVote?.choice === choice;
                      return (
                        <Button
                          key={choice}
                          variant={isActive ? 'primary' : 'secondary'}
                          className="h-12 text-sm"
                          onClick={() => void handleVote(choice)}
                          disabled={disableVoting}
                        >
                          {label}
                        </Button>
                      );
                    })}
                  </div>
                  {voteStatus.error && (
                    <p className="text-xs text-rose-400 mb-3">{voteStatus.error}</p>
                  )}
                </>
              )}

              {/* Vote summary */}
              <div className="rounded-xl border border-slate-800/70 bg-slate-900/70 p-4">
                <p className="font-semibold text-slate-200 text-sm mb-3">
                  {t('gameFlow.appealPanel.voteSummaryLabel')}
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {voteSummary.map((entry) => (
                    <div
                      key={entry.choice}
                      className="flex flex-col items-center p-3 rounded-lg bg-slate-800/40"
                    >
                      <span className="text-xs text-slate-400 mb-1">
                        {t(`gameFlow.appealPanel.voteAction.${entry.choice}`)}
                      </span>
                      <span className="text-2xl font-semibold text-slate-100">
                        {entry.count}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </Card>
          )}

          {/* Resolution notes */}
          {appeal.stage === 'RESOLVED' && appeal.resolutionNotes && (
            <Card className="rounded-2xl border border-emerald-500/20 bg-emerald-500/10 p-5">
              <p className="font-semibold text-emerald-100 mb-2">
                {t('gameFlow.appealPanel.resolutionNotesHeading')}
              </p>
              <p className="text-sm text-emerald-100/90 whitespace-pre-wrap">
                {appeal.resolutionNotes}
              </p>
            </Card>
          )}
        </div>

        {/* Command Rail */}
        <div className="col-span-5 space-y-6">
          {/* Sticky container for command rail */}
          <div className="sticky top-32 space-y-6">
            {/* Host Console */}
            {isHost && (
              <HostConsole
                appeal={appeal}
                card={card}
                roundNumber={roundNumber}
                t={t}
                onAdvanceAppealStage={onAdvanceAppealStage}
                advanceStatus={advanceStatus}
                onResolveAppealSession={onResolveAppealSession}
                resolveStatus={resolveStatus}
              />
            )}

            {/* Appeal Queue */}
            <AppealQueueTable
              activeAppeal={appeal}
              queue={queue}
              players={players}
              t={t}
            />

            {/* Appeal History */}
            {history.length > 0 && (
              <AppealHistoryTable
                history={history}
                players={players}
                t={t}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export interface AppealPanelProps {
  appeal: RoundAppeal;
  roundNumber: number;
  card: GameVirtueCard | null;
  answer: GameRoundAnswer | null;
  players: PlayerState[];
  selfId: string | null;
  isHost: boolean;
  t: TranslateFn;
  queue: RoundAppeal[];
  history: RoundAppeal[];
  onSubmitAppealComment?: (input: AppealCommentInput) => Promise<boolean>;
  commentStatus: ActionStatus;
  onSubmitAppealVote?: (input: AppealVoteInput) => Promise<boolean>;
  voteStatus: AppealVoteStatus;
  onAdvanceAppealStage?: (input: AppealAdvanceInput) => Promise<boolean>;
  advanceStatus: ActionStatus;
  onResolveAppealSession?: (input: AppealResolveInput) => Promise<boolean>;
  resolveStatus: ActionStatus;
}

export function AppealPanel({
  appeal,
  roundNumber,
  card,
  answer,
  players,
  selfId,
  isHost,
  t,
  queue,
  history,
  onSubmitAppealComment,
  commentStatus,
  onSubmitAppealVote,
  voteStatus,
  onAdvanceAppealStage,
  advanceStatus,
  onResolveAppealSession,
  resolveStatus,
}: AppealPanelProps) {
  const deadlineIso = useMemo(() => {
    if (appeal.stage === 'DISCUSSION') {
      return appeal.discussionEndsAt ?? null;
    }
    if (appeal.stage === 'VOTING') {
      return appeal.votingEndsAt ?? null;
    }
    return null;
  }, [appeal.discussionEndsAt, appeal.stage, appeal.votingEndsAt]);

  const [remainingMs, setRemainingMs] = useState(() => {
    if (!deadlineIso) {
      return 0;
    }
    const endsAt = new Date(deadlineIso).getTime();
    return Number.isNaN(endsAt) ? 0 : Math.max(0, endsAt - Date.now());
  });

  useEffect(() => {
    if (!deadlineIso) {
      setRemainingMs(0);
      return () => {};
    }

    const update = () => {
      const endsAt = new Date(deadlineIso).getTime();
      if (Number.isNaN(endsAt)) {
        setRemainingMs(0);
        return;
      }
      setRemainingMs(Math.max(0, endsAt - Date.now()));
    };

    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, [deadlineIso]);

  const timerLabel = useMemo(() => {
    if (!deadlineIso) {
      return null;
    }
    if (remainingMs <= 0) {
      return t('gameFlow.appealPanel.timerExpired');
    }
    return t('gameFlow.appealPanel.timerLabel', {
      time: formatCountdown(Math.ceil(remainingMs / 1000)),
    });
  }, [deadlineIso, remainingMs, t]);

  const resolvePlayerName = useCallback(
    (playerId: string | null | undefined, fallback?: string | null) => {
      if (!playerId) {
        return fallback ?? t('gameFlow.appealPanel.unknownPlayer');
      }

      const match =
        players.find((player) => player.id === playerId) ??
        players.find((player) => player.userId === playerId);

      if (match) {
        return match.displayName ?? match.nickname ?? match.id;
      }

      return fallback ?? playerId;
    },
    [players, t],
  );

  const appellantName = useMemo(
    () => resolvePlayerName(appeal.playerId),
    [appeal.playerId, resolvePlayerName],
  );

  const orderedMessages = useMemo(
    () =>
      [...appeal.discussion].sort(
        (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
      ),
    [appeal.discussion],
  );

  const latestMessageId =
    orderedMessages.length > 0 ? orderedMessages[orderedMessages.length - 1].id : null;
  const [lastSeenMessageId, setLastSeenMessageId] = useState<string | null>(latestMessageId);
  const [unreadMessages, setUnreadMessages] = useState(0);
  const [isMobileChatOpen, setIsMobileChatOpen] = useState(false);
  const hasDiscussionMessages = orderedMessages.length > 0;
  const showChatTrigger = hasDiscussionMessages || appeal.stage !== 'PENDING';

  const [messageDraft, setMessageDraft] = useState('');
  const [discussionDuration, setDiscussionDuration] = useState('180');
  const [votingDuration, setVotingDuration] = useState('120');
  const [finalHonestyInput, setFinalHonestyInput] = useState(() =>
    typeof appeal.finalHonesty === 'number' && Number.isFinite(appeal.finalHonesty)
      ? appeal.finalHonesty.toString()
      : '',
  );
  const [finalJusticeInput, setFinalJusticeInput] = useState(() =>
    typeof appeal.finalJustice === 'number' && Number.isFinite(appeal.finalJustice)
      ? appeal.finalJustice.toString()
      : '',
  );
  const [finalResponsibilityInput, setFinalResponsibilityInput] = useState(() =>
    typeof appeal.finalResponsibility === 'number' &&
    Number.isFinite(appeal.finalResponsibility)
      ? appeal.finalResponsibility.toString()
      : '',
  );
  const [notes, setNotes] = useState(appeal.resolutionNotes ?? '');

  useEffect(() => {
    setMessageDraft('');
    const toInput = (value?: number | null) =>
      typeof value === 'number' && Number.isFinite(value) ? value.toString() : '';
    setFinalHonestyInput(toInput(appeal.finalHonesty));
    setFinalJusticeInput(toInput(appeal.finalJustice));
    setFinalResponsibilityInput(toInput(appeal.finalResponsibility));
    setNotes(appeal.resolutionNotes ?? '');
  }, [appeal.finalHonesty, appeal.finalJustice, appeal.finalResponsibility, appeal.id, appeal.resolutionNotes]);

  useEffect(() => {
    if (!latestMessageId) {
      setUnreadMessages(0);
      return;
    }
    if (isMobileChatOpen) {
      setUnreadMessages(0);
      setLastSeenMessageId(latestMessageId);
      return;
    }
    if (!lastSeenMessageId) {
      setUnreadMessages(orderedMessages.length);
      return;
    }
    if (latestMessageId !== lastSeenMessageId) {
      const lastSeenIndex = orderedMessages.findIndex((msg) => msg.id === lastSeenMessageId);
      const count =
        lastSeenIndex === -1
          ? orderedMessages.length
          : Math.max(orderedMessages.length - lastSeenIndex - 1, 0);
      setUnreadMessages(count);
    }
  }, [isMobileChatOpen, lastSeenMessageId, latestMessageId, orderedMessages]);

  useEffect(() => {
    if (!isMobileChatOpen || typeof document === 'undefined') {
      return;
    }
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, [isMobileChatOpen]);

  // Get card max values for sliders
  const honestyMax = card?.honesty ?? 1;
  const justiceMax = card?.justice ?? 1;
  const responsibilityMax = card?.responsibility ?? 1;

  const finalHonestySliderValue = clampSliderValueWithMax(finalHonestyInput, honestyMax);
  const finalJusticeSliderValue = clampSliderValueWithMax(finalJusticeInput, justiceMax);
  const finalResponsibilitySliderValue = clampSliderValueWithMax(finalResponsibilityInput, responsibilityMax);

  const stageLabel = t(`gameFlow.appealPanel.stage.${appeal.stage}`);
  const statusLabel = t(`gameFlow.appealPanel.status.${appeal.status}`);
  const reasonText = appeal.reason?.trim().length
    ? appeal.reason.trim()
    : t('gameFlow.appealPanel.reasonEmpty');
  const pendingMessage = appeal.stage === 'PENDING'
    ? isHost
      ? t('gameFlow.appealPanel.pendingHostHint')
      : t('gameFlow.appealPanel.pendingPlayerHint')
    : null;

  const scoreBadges = useMemo(() => {
    const badges: string[] = [];
    if (typeof appeal.submittedScore === 'number' && Number.isFinite(appeal.submittedScore)) {
      badges.push(
        t('gameFlow.appealPanel.submittedScore', {
          value: appeal.submittedScore.toFixed(2),
        }),
      );
    }
    if (typeof appeal.proposedScore === 'number' && Number.isFinite(appeal.proposedScore)) {
      badges.push(
        t('gameFlow.appealPanel.proposedScore', {
          value: appeal.proposedScore.toFixed(2),
        }),
      );
    }
    if (typeof appeal.resolvedScore === 'number' && Number.isFinite(appeal.resolvedScore)) {
      badges.push(
        t('gameFlow.appealPanel.resolvedScore', {
          value: appeal.resolvedScore.toFixed(2),
        }),
      );
    }
    return badges;
  }, [appeal.proposedScore, appeal.resolvedScore, appeal.submittedScore, t]);

  const stageTimeline = useMemo(() => {
    const currentIndex = APPEAL_STAGE_ORDER.indexOf(appeal.stage);
    return APPEAL_STAGE_ORDER.map((stage, index) => ({
      key: stage,
      label: t(`gameFlow.appealPanel.stage.${stage}`),
      isActive: index === currentIndex,
      isComplete: index < currentIndex,
    }));
  }, [appeal.stage, t]);

  const pendingCount = queue.length;

  const myVote = useMemo(() => {
    if (!selfId) {
      return null;
    }
    return appeal.votes.find((vote) => vote.voterId === selfId) ?? null;
  }, [appeal.votes, selfId]);

  const voteSummary = useMemo(() => {
    if (appeal.voteSummary) {
      return VOTE_CHOICES.map((choice) => ({
        choice,
        count: appeal.voteSummary?.[choice] ?? 0,
      }));
    }

    const counts = new Map<RoundAppealVoteChoice, number>();
    VOTE_CHOICES.forEach((choice) => counts.set(choice, 0));
    appeal.votes.forEach((vote) => {
      counts.set(vote.choice, (counts.get(vote.choice) ?? 0) + 1);
    });
    return VOTE_CHOICES.map((choice) => ({
      choice,
      count: counts.get(choice) ?? 0,
    }));
  }, [appeal.voteSummary, appeal.votes]);

  const isAppellant = appeal.playerId === selfId;
  const canVote = Boolean(onSubmitAppealVote) && !isAppellant && appeal.stage === 'VOTING';
  const disableVoting = !canVote || voteStatus.isPending;

  const handleSendMessage = useCallback(async () => {
    if (!onSubmitAppealComment) {
      return;
    }
    const trimmed = messageDraft.trim();
    if (!trimmed) {
      return;
    }
    const success = await onSubmitAppealComment({
      appealId: appeal.id,
      roundNumber,
      message: trimmed,
    });
    if (success) {
      setMessageDraft('');
    }
  }, [appeal.id, messageDraft, onSubmitAppealComment, roundNumber]);

  const handleVote = useCallback(
    async (choice: RoundAppealVoteChoice) => {
      if (!onSubmitAppealVote || !canVote) {
        return;
      }
      await onSubmitAppealVote({
        appealId: appeal.id,
        roundNumber,
        choice,
      });
    },
    [appeal.id, canVote, onSubmitAppealVote, roundNumber],
  );

  const handleAdvance = useCallback(
    async (targetStage: 'DISCUSSION' | 'VOTING') => {
      if (!onAdvanceAppealStage) {
        return;
      }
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
      if (!onResolveAppealSession) {
        return;
      }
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
      finalHonestyInput,
      finalJusticeInput,
      finalResponsibilityInput,
      notes,
      onResolveAppealSession,
      roundNumber,
    ],
  );

  return (
    <section className="space-y-4">
      {/* Sticky Progress Header - mobile optimized */}
      <div className="-mx-4 px-4 py-3 border-b border-slate-800/60 bg-slate-950/90 md:mx-0 md:p-0 md:border-0 md:bg-transparent">
        <Card className="rounded-xl border border-emerald-400/25 bg-gradient-to-br from-slate-950 via-slate-950/80 to-slate-900 p-4 md:p-6 text-slate-100">
          {/* Header with phase, timer, initiator, status */}
          <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
            <div className="space-y-1.5">
              <span className="inline-flex items-center gap-2 text-[10px] md:text-xs uppercase tracking-widest text-emerald-300">
                {t('gameFlow.appealPanel.title')}
              </span>
              <h3 className="text-lg md:text-2xl font-semibold text-white">
                {t('gameFlow.appealPanel.stageLabel', { stage: stageLabel })}
              </h3>
              <p className="text-xs md:text-sm text-slate-300">
                {t('gameFlow.appealPanel.statusLabel', { status: statusLabel })}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 md:flex-col md:items-end md:gap-2 text-xs text-slate-300">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/40 bg-emerald-500/10 px-2.5 py-1 text-[11px] md:text-xs text-emerald-200">
                <svg className="h-3.5 w-3.5" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" />
                </svg>
                {appellantName}
              </span>
              {pendingCount > 0 ? (
                <span className="rounded-full border border-emerald-400/30 bg-slate-900/70 px-2.5 py-1 text-[10px] md:text-[11px] uppercase tracking-wide text-emerald-200">
                  {t('gameFlow.appealQueue.pendingCount', { count: pendingCount })}
                </span>
              ) : null}
              {timerLabel ? (
                <span className="rounded-full border border-amber-400/40 bg-amber-500/10 px-2.5 py-1 text-xs md:text-sm font-semibold text-amber-200">
                  ⏱ {timerLabel}
                </span>
              ) : null}
            </div>
          </div>

          {/* Badges row */}
          {scoreBadges.length > 0 ? (
            <div className="mt-3 flex flex-wrap gap-1.5 text-[11px] md:text-xs text-slate-200">
              {scoreBadges.map((badge) => (
                <span key={badge} className="rounded-full border border-slate-800/60 bg-slate-900/70 px-2.5 py-1">
                  {badge}
                </span>
              ))}
            </div>
          ) : null}

          {/* Stage timeline - horizontal scroll on mobile */}
          <div className="mt-4 -mx-4 px-4 overflow-x-auto md:mx-0 md:px-0 md:overflow-visible">
            <div className="flex gap-2 min-w-max md:grid md:grid-cols-4 md:gap-3 md:min-w-0">
              {stageTimeline.map((entry) => {
                const palette = entry.isActive
                  ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-50'
                  : entry.isComplete
                    ? 'border-emerald-400/20 bg-slate-950/60 text-slate-100'
                    : 'border-slate-800/60 bg-slate-950/40 text-slate-500';
                return (
                  <div 
                    key={entry.key} 
                    className={`flex-shrink-0 w-28 md:w-auto rounded-xl border p-3 md:p-4 text-[11px] md:text-xs ${palette}`}
                  >
                    <p className="font-semibold uppercase tracking-wide truncate">{entry.label}</p>
                    {entry.isActive ? (
                      <p className="mt-1.5 text-[10px] uppercase tracking-wide text-emerald-200">
                        {t('gameFlow.appealPanel.timelineCurrent')}
                      </p>
                    ) : null}
                    {!entry.isActive && entry.isComplete ? (
                      <p className="mt-1.5 text-[10px] uppercase tracking-wide text-slate-400">
                        {t('gameFlow.appealPanel.timelineComplete')}
                      </p>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Reason section */}
          <div className="mt-4 rounded-xl border border-emerald-400/20 bg-slate-950/60 p-3 md:p-4">
            <p className="text-[10px] md:text-xs uppercase tracking-wide text-slate-400">
              {t('gameFlow.appealPanel.reasonLabel')}
            </p>
            <p className="mt-1.5 whitespace-pre-wrap text-sm md:text-base text-slate-100">{reasonText}</p>
            {pendingMessage ? (
              <p className="mt-2 text-[11px] md:text-xs text-amber-300">{pendingMessage}</p>
            ) : null}
          </div>
        </Card>
      </div>

      {/* Main content - single column on mobile, two columns from md */}
      <div className="grid gap-4 md:grid-cols-[1fr_minmax(280px,320px)]">
        {/* Left column: Card, Answer, Discussion, Voting */}
        <div className="space-y-4 min-w-0">
          {/* Card and Answer - stack on mobile, side by side on md */}
          <div className="space-y-4">
            {card ? (
              <Card className="rounded-xl border border-slate-800/70 bg-slate-950/70 p-4">
                <p className="text-[10px] md:text-xs uppercase tracking-wide text-emerald-300">
                  {t('gameFlow.appealPanel.cardHeading')}
                </p>
                <h4 className="mt-2 text-base md:text-lg font-semibold text-emerald-200">{card.title}</h4>
                <p className="mt-2 text-sm text-slate-200 whitespace-pre-wrap">{card.description}</p>
                <div className="mt-3 flex flex-wrap gap-2 text-[11px] text-slate-400">
                  <span className="rounded-full bg-slate-800/50 px-2 py-0.5">
                    🪞 {card.honesty.toFixed(1)}
                  </span>
                  <span className="rounded-full bg-slate-800/50 px-2 py-0.5">
                    ⚖ {card.justice.toFixed(1)}
                  </span>
                  <span className="rounded-full bg-slate-800/50 px-2 py-0.5">
                    🤝 {card.responsibility.toFixed(1)}
                  </span>
                </div>
              </Card>
            ) : (
              <Card className="rounded-xl border border-dashed border-slate-800/60 bg-slate-950/40 p-4 text-sm text-slate-400">
                {t('gameFlow.appealPanel.cardHeading')}
                <p className="mt-2 text-xs text-slate-500">
                  {t('gameFlow.appealPanel.reasonEmpty')}
                </p>
              </Card>
            )}

            {answer ? (
              <Card className="rounded-xl border border-slate-800/70 bg-slate-950/70 p-4">
                <p className="text-[10px] md:text-xs uppercase tracking-wide text-emerald-300">
                  {t('gameFlow.appealPanel.answerHeading')}
                </p>
                <p className="mt-2 rounded-lg border border-slate-800/70 bg-slate-900/70 p-3 text-sm text-slate-100 whitespace-pre-wrap">
                  {answer.text}
                </p>
              </Card>
            ) : null}
          </div>

          {/* Discussion inline for tablet/desktop */}
          <Card className="hidden md:flex md:flex-col rounded-xl border border-slate-800/70 bg-slate-950/70 p-4">
            <p className="text-[10px] md:text-xs uppercase tracking-wide text-emerald-300">
              {t('gameFlow.appealPanel.discussionHeading')}
            </p>
            <div className="mt-3 max-h-60 md:max-h-72 space-y-2 overflow-y-auto pr-1">
              {orderedMessages.length === 0 ? (
                <p className="text-xs text-slate-500 py-4 text-center">
                  {t('gameFlow.appealPanel.noMessages')}
                </p>
              ) : (
                orderedMessages.map((message) => {
                  const author =
                    resolvePlayerName(
                      message.authorId,
                      message.authorDisplayName ?? undefined,
                    ) ?? message.authorId;
                  const timestamp = new Date(message.createdAt);
                  const msgTimeLabel = Number.isNaN(timestamp.getTime())
                    ? ''
                    : timestamp.toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      });
                  return (
                    <div
                      key={message.id}
                      className="rounded-lg border border-slate-800/60 bg-slate-900/70 p-3"
                    >
                      <div className="flex items-center justify-between text-[10px] md:text-[11px] text-slate-500">
                        <span className="font-medium">{author}</span>
                        <span>{msgTimeLabel}</span>
                      </div>
                      <p className="mt-1.5 text-sm text-slate-100 whitespace-pre-wrap">
                        {message.message}
                      </p>
                    </div>
                  );
                })
              )}
            </div>
            {appeal.stage === 'DISCUSSION' && onSubmitAppealComment ? (
              <div className="mt-4 space-y-2">
                <textarea
                  className="w-full rounded-lg border border-slate-700 bg-slate-950/80 p-3 text-sm text-slate-100 placeholder:text-slate-500 focus:border-emerald-400 focus:outline-none focus:ring-1 focus:ring-emerald-400/50 min-h-[80px]"
                  rows={2}
                  value={messageDraft}
                  onChange={(event) => setMessageDraft(event.target.value)}
                  placeholder={t('gameFlow.appealPanel.addMessagePlaceholder')}
                  disabled={commentStatus.isPending}
                />
                <div className="flex items-center justify-between gap-2">
                  {commentStatus.error ? (
                    <span className="text-xs text-rose-400">{commentStatus.error}</span>
                  ) : (
                    <span />
                  )}
                  <Button
                    className="h-11 px-4 min-w-[100px]"
                    onClick={() => {
                      void handleSendMessage();
                    }}
                    disabled={commentStatus.isPending || messageDraft.trim().length === 0}
                  >
                    {commentStatus.isPending
                      ? t('gameFlow.appealPanel.messagePending')
                      : t('gameFlow.appealPanel.sendMessage')}
                  </Button>
                </div>
              </div>
            ) : null}
          </Card>

          {/* Voting section */}
          {(appeal.stage === 'VOTING' || appeal.votes.length > 0) ? (
            <Card className="rounded-xl border border-slate-800/70 bg-slate-950/70 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[10px] md:text-xs uppercase tracking-wide text-emerald-300">
                  {t('gameFlow.appealPanel.votesHeading')}
                </p>
                <span className="text-[10px] md:text-[11px] uppercase tracking-wide text-slate-500">
                  {t('gameFlow.appealPanel.voteCount', { count: appeal.votes.length })}
                </span>
              </div>
              {appeal.stage === 'VOTING' ? (
                <>
                  <p className="mt-2 text-xs text-slate-400">
                    {t('gameFlow.appealPanel.voteDescription')}
                  </p>
                  {isAppellant ? (
                    <p className="mt-2 text-xs text-amber-300">
                      {t('gameFlow.appealPanel.voteDisabledAppellant')}
                    </p>
                  ) : null}
                  <div className="mt-3 grid grid-cols-3 gap-2">
                    {VOTE_CHOICES.map((choice) => {
                      const label = t(`gameFlow.appealPanel.voteAction.${choice}`);
                      const isActive = voteStatus.choice === choice || myVote?.choice === choice;
                      return (
                        <Button
                          key={choice}
                          variant={isActive ? 'primary' : 'secondary'}
                          className="h-11 text-sm"
                          onClick={() => {
                            void handleVote(choice);
                          }}
                          disabled={disableVoting}
                        >
                          {label}
                        </Button>
                      );
                    })}
                  </div>
                  {voteStatus.error ? (
                    <p className="mt-2 text-xs text-rose-400">{voteStatus.error}</p>
                  ) : null}
                </>
              ) : null}
              <div className="mt-3 rounded-lg border border-slate-800/70 bg-slate-900/70 p-3 text-xs text-slate-400">
                <p className="font-semibold text-slate-200">
                  {t('gameFlow.appealPanel.voteSummaryLabel')}
                </p>
                <ul className="mt-2 space-y-1">
                  {voteSummary.map((entry) => (
                    <li key={entry.choice} className="flex items-center justify-between">
                      <span>{t(`gameFlow.appealPanel.voteAction.${entry.choice}`)}</span>
                      <span className="font-semibold text-slate-100">{entry.count}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </Card>
          ) : null}

          {appeal.stage === 'RESOLVED' && appeal.resolutionNotes ? (
            <Card className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-4 text-sm text-emerald-100">
              <p className="font-semibold">
                {t('gameFlow.appealPanel.resolutionNotesHeading')}
              </p>
              <p className="mt-1 whitespace-pre-wrap">{appeal.resolutionNotes}</p>
            </Card>
          ) : null}
        </div>

        {/* Right column: Host console, Queue, History */}
        <div className="space-y-4">
          {/* Desktop: sticky sidebar. Mobile: normal flow */}
          <div className="md:sticky md:top-4 space-y-4">
            {/* Host console */}
            {isHost ? (
              <Card className="rounded-xl border border-emerald-400/30 bg-slate-950/80 p-4 space-y-4 text-slate-100">
                <p className="text-[10px] md:text-xs uppercase tracking-wide text-emerald-300 font-semibold">
                  {t('gameFlow.appealPanel.hostActionsHeading')}
                </p>
                
                {/* Start discussion action */}
                {appeal.stage === 'PENDING' && onAdvanceAppealStage ? (
                  <div className="rounded-lg border border-slate-800/70 bg-slate-950/60 p-3 space-y-3">
                    <p className="text-xs text-slate-400">
                      {t('gameFlow.appealPanel.discussionSetupLabel')}
                    </p>
                    <label className="flex flex-col gap-1.5 text-xs text-slate-300">
                      <span>{t('gameFlow.appealPanel.discussionDurationLabel')}</span>
                      <input
                        type="number"
                        min={60}
                        step={15}
                        className="h-11 rounded-lg border border-slate-700 bg-slate-950/80 px-3 text-sm text-slate-100 focus:border-emerald-400 focus:outline-none"
                        value={discussionDuration}
                        onChange={(event: ChangeEvent<HTMLInputElement>) =>
                          setDiscussionDuration(event.target.value)
                        }
                        disabled={advanceStatus.isPending}
                      />
                    </label>
                    <Button
                      className="w-full h-11"
                      onClick={() => {
                        void handleAdvance('DISCUSSION');
                      }}
                      disabled={advanceStatus.isPending}
                    >
                      {advanceStatus.isPending
                        ? t('gameFlow.appealPanel.advancePending')
                        : t('gameFlow.appealPanel.advanceToDiscussion')}
                    </Button>
                    {advanceStatus.error ? (
                      <p className="text-xs text-rose-400">{advanceStatus.error}</p>
                    ) : null}
                  </div>
                ) : null}

                {/* Start voting action */}
                {appeal.stage === 'DISCUSSION' && onAdvanceAppealStage ? (
                  <div className="rounded-lg border border-slate-800/70 bg-slate-950/60 p-3 space-y-3">
                    <p className="text-xs text-slate-400">
                      {t('gameFlow.appealPanel.votingSetupLabel')}
                    </p>
                    <label className="flex flex-col gap-1.5 text-xs text-slate-300">
                      <span>{t('gameFlow.appealPanel.votingDurationLabel')}</span>
                      <input
                        type="number"
                        min={60}
                        step={15}
                        className="h-11 rounded-lg border border-slate-700 bg-slate-950/80 px-3 text-sm text-slate-100 focus:border-emerald-400 focus:outline-none"
                        value={votingDuration}
                        onChange={(event: ChangeEvent<HTMLInputElement>) =>
                          setVotingDuration(event.target.value)
                        }
                        disabled={advanceStatus.isPending}
                      />
                    </label>
                    <Button
                      className="w-full h-11"
                      onClick={() => {
                        void handleAdvance('VOTING');
                      }}
                      disabled={advanceStatus.isPending}
                    >
                      {advanceStatus.isPending
                        ? t('gameFlow.appealPanel.advancePending')
                        : t('gameFlow.appealPanel.advanceToVoting')}
                    </Button>
                    {advanceStatus.error ? (
                      <p className="text-xs text-rose-400">{advanceStatus.error}</p>
                    ) : null}
                  </div>
                ) : null}

                {/* Resolve appeal - with sliders matching reviewer sliders */}
                {onResolveAppealSession ? (
                  <div className="rounded-lg border border-slate-800/70 bg-slate-950/60 p-3 space-y-4">
                    <p className="text-[10px] md:text-xs uppercase tracking-wide text-emerald-300">
                      {t('gameFlow.appealPanel.resolveHeading')}
                    </p>
                    <div className="space-y-4">
                      {/* Honesty slider */}
                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-xs text-slate-300">
                          <span>{t('gameFlow.appealPanel.resolveInputs.finalHonesty')}</span>
                          <span className="font-semibold text-slate-100">
                            {finalHonestySliderValue.toFixed(1)} / {honestyMax.toFixed(1)}
                          </span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={honestyMax}
                          step={0.1}
                          value={finalHonestySliderValue}
                          onChange={(event: ChangeEvent<HTMLInputElement>) =>
                            setFinalHonestyInput(event.target.value)
                          }
                          disabled={resolveStatus.isPending}
                          className="w-full h-2 rounded-lg appearance-none cursor-pointer bg-slate-700 accent-emerald-500"
                        />
                      </div>
                      {/* Justice slider */}
                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-xs text-slate-300">
                          <span>{t('gameFlow.appealPanel.resolveInputs.finalJustice')}</span>
                          <span className="font-semibold text-slate-100">
                            {finalJusticeSliderValue.toFixed(1)} / {justiceMax.toFixed(1)}
                          </span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={justiceMax}
                          step={0.1}
                          value={finalJusticeSliderValue}
                          onChange={(event: ChangeEvent<HTMLInputElement>) =>
                            setFinalJusticeInput(event.target.value)
                          }
                          disabled={resolveStatus.isPending}
                          className="w-full h-2 rounded-lg appearance-none cursor-pointer bg-slate-700 accent-emerald-500"
                        />
                      </div>
                      {/* Responsibility slider */}
                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-xs text-slate-300">
                          <span>{t('gameFlow.appealPanel.resolveInputs.finalResponsibility')}</span>
                          <span className="font-semibold text-slate-100">
                            {finalResponsibilitySliderValue.toFixed(1)} / {responsibilityMax.toFixed(1)}
                          </span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={responsibilityMax}
                          step={0.1}
                          value={finalResponsibilitySliderValue}
                          onChange={(event: ChangeEvent<HTMLInputElement>) =>
                            setFinalResponsibilityInput(event.target.value)
                          }
                          disabled={resolveStatus.isPending}
                          className="w-full h-2 rounded-lg appearance-none cursor-pointer bg-slate-700 accent-emerald-500"
                        />
                      </div>
                    </div>
                    <label className="flex flex-col gap-1.5 text-xs text-slate-300">
                      <span>{t('gameFlow.appealPanel.notesLabel')}</span>
                      <textarea
                        rows={2}
                        className="rounded-lg border border-slate-700 bg-slate-950/80 p-3 text-sm text-slate-100 placeholder:text-slate-500 focus:border-emerald-400 focus:outline-none min-h-[60px]"
                        value={notes}
                        onChange={(event) => setNotes(event.target.value)}
                        disabled={resolveStatus.isPending}
                      />
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <Button
                        className="h-11"
                        onClick={() => {
                          void handleResolve('RESOLVED');
                        }}
                        disabled={resolveStatus.isPending}
                      >
                        {resolveStatus.isPending
                          ? t('gameFlow.appealPanel.resolvePending')
                          : t('gameFlow.appealPanel.resolveAccept')}
                      </Button>
                      <Button
                        variant="secondary"
                        className="h-11"
                        onClick={() => {
                          void handleResolve('REJECTED');
                        }}
                        disabled={resolveStatus.isPending}
                      >
                        {resolveStatus.isPending
                          ? t('gameFlow.appealPanel.resolvePending')
                          : t('gameFlow.appealPanel.resolveReject')}
                      </Button>
                    </div>
                    {resolveStatus.error ? (
                      <p className="text-xs text-rose-400">
                        {t('gameFlow.appealPanel.formError', {
                          message: resolveStatus.error,
                        })}
                      </p>
                    ) : null}
                  </div>
                ) : null}
              </Card>
            ) : null}

            {/* Queue and History - collapsible on mobile, always visible on desktop */}
            <div className="space-y-3 md:hidden">
              <AccordionSection
                title={t('gameFlow.appealQueue.title')}
                badge={queue.length > 0 ? (
                  <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-xs text-emerald-300">
                    {queue.length}
                  </span>
                ) : null}
                defaultOpen={queue.length > 0}
              >
                <AppealQueueListContent
                  activeAppeal={appeal}
                  queue={queue}
                  players={players}
                  t={t}
                />
              </AccordionSection>
              {history.length > 0 ? (
                <AccordionSection title={t('gameFlow.appealHistory.title')}>
                  <AppealHistoryListContent history={history} players={players} t={t} />
                </AccordionSection>
              ) : null}
            </div>
            <div className="hidden md:block space-y-4">
              <AppealQueueList activeAppeal={appeal} queue={queue} players={players} t={t} />
              {history.length > 0 ? (
                <AppealHistoryList history={history} players={players} t={t} />
              ) : null}
            </div>
          </div>
        </div>
      </div>
      <MobileChatOverlay
        isOpen={isMobileChatOpen}
        unreadCount={unreadMessages}
        onOpen={() => {
          setIsMobileChatOpen(true);
          setUnreadMessages(0);
          if (latestMessageId) {
            setLastSeenMessageId(latestMessageId);
          }
        }}
        onClose={() => {
          setIsMobileChatOpen(false);
          if (latestMessageId) {
            setLastSeenMessageId(latestMessageId);
          }
        }}
        appeal={appeal}
        players={players}
        selfId={selfId}
        isHost={isHost}
        t={t}
        onSubmitAppealComment={onSubmitAppealComment}
        commentStatus={commentStatus}
        roundNumber={roundNumber}
        visible={showChatTrigger}
      />
    </section>
  );
}

export interface AppealQueueListProps {
  activeAppeal: RoundAppeal | null;
  queue: RoundAppeal[];
  players: PlayerState[];
  t: TranslateFn;
  showActiveSummary?: boolean;
}

export function AppealQueueList({
  activeAppeal,
  queue,
  players,
  t,
  showActiveSummary = false,
}: AppealQueueListProps) {
  const resolvePlayerName = (playerId: string | null | undefined) => {
    if (!playerId) {
      return t('gameFlow.appealPanel.unknownPlayer');
    }
    const match =
      players.find((player) => player.id === playerId) ??
      players.find((player) => player.userId === playerId);
    if (match) {
      return match.displayName ?? match.nickname ?? match.id;
    }
    return playerId;
  };

  const pendingCount = queue.length;
  const stageKeyPrefix = 'gameFlow.appealPanel.stage.';

  return (
    <Card className="border border-slate-700/60 bg-slate-900/60 text-slate-200">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-base font-semibold">
          {t('gameFlow.appealQueue.title')}
        </h3>
        {pendingCount > 0 ? (
          <span className="rounded-full border border-emerald-400/30 bg-emerald-500/10 px-3 py-1 text-xs uppercase tracking-wide text-emerald-200">
            {t('gameFlow.appealQueue.pendingCount', { count: pendingCount })}
          </span>
        ) : null}
      </div>
      <div className="mt-3 space-y-2 text-sm">
        {showActiveSummary ? (
          activeAppeal ? (
            <div className="rounded-md border border-emerald-400/30 bg-emerald-500/10 p-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] uppercase tracking-wide text-emerald-200">
                <span>{t('gameFlow.appealQueue.activeLabel')}</span>
                <span>
                  {t(`${stageKeyPrefix}${activeAppeal.stage}`)}
                </span>
              </div>
              <p className="mt-1 text-slate-100">
                {resolvePlayerName(activeAppeal.playerId)}
              </p>
              {activeAppeal.reason ? (
                <p className="mt-1 text-xs text-emerald-100/90">
                  {activeAppeal.reason}
                </p>
              ) : null}
            </div>
          ) : (
            <p className="rounded-md border border-slate-800/70 bg-slate-950/70 p-3 text-xs text-slate-400">
              {t('gameFlow.appealPanel.noActiveAppeal')}
            </p>
          )
        ) : null}

        {pendingCount === 0 ? (
          <p className="rounded-md border border-slate-800/70 bg-slate-950/70 p-3 text-xs text-slate-400">
            {t('gameFlow.appealQueue.empty')}
          </p>
        ) : (
          queue.map((entry, index) => {
            const position = entry.queuePosition ?? index + 1;
            const stageLabel = t(`${stageKeyPrefix}${entry.stage}`);
            return (
              <div
                key={entry.id}
                className="rounded-md border border-slate-800/70 bg-slate-950/70 p-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] uppercase tracking-wide text-slate-400">
                  <span>
                    {t('gameFlow.appealQueue.itemLabel', {
                      position,
                      name: resolvePlayerName(entry.playerId),
                    })}
                  </span>
                  <span>{stageLabel}</span>
                </div>
                {entry.reason ? (
                  <p className="mt-1 text-xs text-slate-400">
                    {entry.reason}
                  </p>
                ) : null}
              </div>
            );
          })
        )}
      </div>
    </Card>
  );
}

export interface AppealHistoryListProps {
  history: RoundAppeal[];
  players: PlayerState[];
  t: TranslateFn;
}

export function AppealHistoryList({ history, players, t }: AppealHistoryListProps) {
  if (history.length === 0) {
    return null;
  }

  const resolvePlayerName = (playerId: string | null | undefined) => {
    if (!playerId) {
      return t('gameFlow.appealPanel.unknownPlayer');
    }
    const match =
      players.find((player) => player.id === playerId) ??
      players.find((player) => player.userId === playerId);
    if (match) {
      return match.displayName ?? match.nickname ?? match.id;
    }
    return playerId;
  };

  return (
    <Card className="border border-slate-700/60 bg-slate-900/60 text-slate-200">
      <h3 className="text-base font-semibold">
        {t('gameFlow.appealHistory.title')}
      </h3>
      <div className="mt-3 space-y-3 text-sm">
        {history.map((item) => {
          const statusLabel = t(`gameFlow.appealPanel.status.${item.status}`);
          const resolvedBy =
            item.resolvedByDisplayName ?? resolvePlayerName(item.resolvedBy);
          const resolvedAt = item.resolvedAt ? new Date(item.resolvedAt) : null;
          const resolvedAtLabel =
            resolvedAt && !Number.isNaN(resolvedAt.getTime())
              ? resolvedAt.toLocaleString()
              : '';
          const metricBadges: string[] = [];
          if (typeof item.finalHonesty === 'number' && Number.isFinite(item.finalHonesty)) {
            metricBadges.push(
              t('gameFlow.appealHistory.finalHonesty', {
                value: item.finalHonesty.toFixed(2),
              }),
            );
          }
          if (typeof item.finalJustice === 'number' && Number.isFinite(item.finalJustice)) {
            metricBadges.push(
              t('gameFlow.appealHistory.finalJustice', {
                value: item.finalJustice.toFixed(2),
              }),
            );
          }
          if (
            typeof item.finalResponsibility === 'number' &&
            Number.isFinite(item.finalResponsibility)
          ) {
            metricBadges.push(
              t('gameFlow.appealHistory.finalResponsibility', {
                value: item.finalResponsibility.toFixed(2),
              }),
            );
          }
          if (typeof item.resolvedScore === 'number' && Number.isFinite(item.resolvedScore)) {
            metricBadges.push(
              t('gameFlow.appealHistory.finalScore', {
                value: item.resolvedScore.toFixed(2),
              }),
            );
          }

          return (
            <div
              key={`${item.id}-${item.status}`}
              className="rounded border border-slate-800/70 bg-slate-950/70 p-3"
            >
              <div className="flex flex-col gap-1 text-xs text-slate-400">
                <span>{statusLabel}</span>
                {resolvedBy ? (
                  <span>
                    {t('gameFlow.appealHistory.resolvedBy', {
                      name: resolvedBy,
                    })}
                  </span>
                ) : null}
                {resolvedAtLabel ? <span>{resolvedAtLabel}</span> : null}
              </div>
              <div className="mt-2 space-y-1 text-xs text-slate-400">
                {item.reason ? (
                  <p>
                    {t('gameFlow.appealHistory.reason', {
                      reason: item.reason,
                    })}
                  </p>
                ) : null}
                {item.resolutionNotes ? (
                  <p>
                    {t('gameFlow.appealHistory.notes', {
                      notes: item.resolutionNotes,
                    })}
                  </p>
                ) : null}
              </div>
              {metricBadges.length > 0 ? (
                <div className="mt-2 flex flex-wrap gap-2 text-[11px] text-slate-200">
                  {metricBadges.map((label) => (
                    <span
                      key={label}
                      className="rounded-full border border-emerald-400/30 bg-emerald-500/10 px-2 py-1"
                    >
                      {label}
                    </span>
                  ))}
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
    </Card>
  );
}

/**
 * Content-only version of AppealQueueList for use inside AccordionSection.
 */
function AppealQueueListContent({
  activeAppeal,
  queue,
  players,
  t,
  showActiveSummary = false,
}: AppealQueueListProps) {
  const resolvePlayerName = (playerId: string | null | undefined) => {
    if (!playerId) {
      return t('gameFlow.appealPanel.unknownPlayer');
    }
    const match =
      players.find((player) => player.id === playerId) ??
      players.find((player) => player.userId === playerId);
    if (match) {
      return match.displayName ?? match.nickname ?? match.id;
    }
    return playerId;
  };

  const pendingCount = queue.length;
  const stageKeyPrefix = 'gameFlow.appealPanel.stage.';

  return (
    <div className="space-y-2 text-sm">
      {showActiveSummary ? (
        activeAppeal ? (
          <div className="rounded-lg border border-emerald-400/30 bg-emerald-500/10 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] uppercase tracking-wide text-emerald-200">
              <span>{t('gameFlow.appealQueue.activeLabel')}</span>
              <span>{t(`${stageKeyPrefix}${activeAppeal.stage}`)}</span>
            </div>
            <p className="mt-1 text-slate-100">
              {resolvePlayerName(activeAppeal.playerId)}
            </p>
            {activeAppeal.reason ? (
              <p className="mt-1 text-xs text-emerald-100/90 line-clamp-2">
                {activeAppeal.reason}
              </p>
            ) : null}
          </div>
        ) : (
          <p className="rounded-lg border border-slate-800/70 bg-slate-950/70 p-3 text-xs text-slate-400">
            {t('gameFlow.appealPanel.noActiveAppeal')}
          </p>
        )
      ) : null}

      {pendingCount === 0 ? (
        <p className="rounded-lg border border-slate-800/70 bg-slate-950/70 p-3 text-xs text-slate-400">
          {t('gameFlow.appealQueue.empty')}
        </p>
      ) : (
        queue.map((entry, index) => {
          const position = entry.queuePosition ?? index + 1;
          const stageLabel = t(`${stageKeyPrefix}${entry.stage}`);
          return (
            <div
              key={entry.id}
              className="rounded-lg border border-slate-800/70 bg-slate-950/70 p-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] uppercase tracking-wide text-slate-400">
                <span>
                  {t('gameFlow.appealQueue.itemLabel', {
                    position,
                    name: resolvePlayerName(entry.playerId),
                  })}
                </span>
                <span>{stageLabel}</span>
              </div>
              {entry.reason ? (
                <p className="mt-1 text-xs text-slate-400 line-clamp-2">
                  {entry.reason}
                </p>
              ) : null}
            </div>
          );
        })
      )}
    </div>
  );
}

/**
 * Content-only version of AppealHistoryList for use inside AccordionSection.
 */
function AppealHistoryListContent({ history, players, t }: AppealHistoryListProps) {
  const resolvePlayerName = (playerId: string | null | undefined) => {
    if (!playerId) {
      return t('gameFlow.appealPanel.unknownPlayer');
    }
    const match =
      players.find((player) => player.id === playerId) ??
      players.find((player) => player.userId === playerId);
    if (match) {
      return match.displayName ?? match.nickname ?? match.id;
    }
    return playerId;
  };

  if (history.length === 0) {
    return (
      <p className="text-xs text-slate-400 text-center py-2">
        {t('gameFlow.appealQueue.empty')}
      </p>
    );
  }

  return (
    <div className="space-y-2 text-sm">
      {history.map((item) => {
        const statusLabel = t(`gameFlow.appealPanel.status.${item.status}`);
        const resolvedBy =
          item.resolvedByDisplayName ?? resolvePlayerName(item.resolvedBy);
        const resolvedAt = item.resolvedAt ? new Date(item.resolvedAt) : null;
        const resolvedAtLabel =
          resolvedAt && !Number.isNaN(resolvedAt.getTime())
            ? resolvedAt.toLocaleString()
            : '';
        const metricBadges: string[] = [];
        if (typeof item.finalHonesty === 'number' && Number.isFinite(item.finalHonesty)) {
          metricBadges.push(
            t('gameFlow.appealHistory.finalHonesty', {
              value: item.finalHonesty.toFixed(2),
            }),
          );
        }
        if (typeof item.finalJustice === 'number' && Number.isFinite(item.finalJustice)) {
          metricBadges.push(
            t('gameFlow.appealHistory.finalJustice', {
              value: item.finalJustice.toFixed(2),
            }),
          );
        }
        if (
          typeof item.finalResponsibility === 'number' &&
          Number.isFinite(item.finalResponsibility)
        ) {
          metricBadges.push(
            t('gameFlow.appealHistory.finalResponsibility', {
              value: item.finalResponsibility.toFixed(2),
            }),
          );
        }
        if (typeof item.resolvedScore === 'number' && Number.isFinite(item.resolvedScore)) {
          metricBadges.push(
            t('gameFlow.appealHistory.finalScore', {
              value: item.resolvedScore.toFixed(2),
            }),
          );
        }

        return (
          <div
            key={`${item.id}-${item.status}`}
            className="rounded-lg border border-slate-800/70 bg-slate-950/70 p-3"
          >
            <div className="flex flex-col gap-1 text-xs text-slate-400">
              <span className="font-medium">{statusLabel}</span>
              {resolvedBy ? (
                <span>
                  {t('gameFlow.appealHistory.resolvedBy', {
                    name: resolvedBy,
                  })}
                </span>
              ) : null}
              {resolvedAtLabel ? <span className="text-[10px]">{resolvedAtLabel}</span> : null}
            </div>
            <div className="mt-2 space-y-1 text-xs text-slate-400">
              {item.reason ? (
                <p className="line-clamp-2">
                  {t('gameFlow.appealHistory.reason', {
                    reason: item.reason,
                  })}
                </p>
              ) : null}
              {item.resolutionNotes ? (
                <p className="line-clamp-2">
                  {t('gameFlow.appealHistory.notes', {
                    notes: item.resolutionNotes,
                  })}
                </p>
              ) : null}
            </div>
            {metricBadges.length > 0 ? (
              <div className="mt-2 flex flex-wrap gap-1.5 text-[10px] text-slate-200">
                {metricBadges.map((label) => (
                  <span
                    key={label}
                    className="rounded-full border border-emerald-400/30 bg-emerald-500/10 px-2 py-0.5"
                  >
                    {label}
                  </span>
                ))}
              </div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
