import { useCallback, useEffect, useMemo, useState, type ChangeEvent } from 'react';
import type { ReactNode } from 'react';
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

const VOTE_CHOICES: ReadonlyArray<RoundAppealVoteChoice> = [
  'INCREASE',
  'KEEP',
  'DECREASE',
];

const clampSliderValue = (value: string): number => {
  const parsed = Number.parseFloat(value);
  if (!Number.isFinite(parsed)) {
    return 0;
  }
  return Math.max(0, Math.min(1, parsed));
};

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
  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-4 2xl:grid 2xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] 2xl:items-start 2xl:gap-6">
        <div className="space-y-4">
          {progressCard}
          {appeal ? (
            <AppealPanel
              appeal={appeal}
              roundNumber={roundNumber}
              card={card}
              answer={answer}
              players={players}
              selfId={selfId}
              isHost={isHost}
              t={t}
              pendingCount={queue.length}
              onSubmitAppealComment={onSubmitAppealComment}
              commentStatus={commentStatus}
              onSubmitAppealVote={onSubmitAppealVote}
              voteStatus={voteStatus}
              onAdvanceAppealStage={onAdvanceAppealStage}
              advanceStatus={advanceStatus}
              onResolveAppealSession={onResolveAppealSession}
              resolveStatus={resolveStatus}
            />
          ) : null}
        </div>
        <div className="space-y-4 2xl:sticky 2xl:top-4">
          <AppealQueueList
            activeAppeal={appeal}
            queue={queue}
            players={players}
            t={t}
            showActiveSummary={!appeal}
          />
          {history.length > 0 ? (
            <AppealHistoryList history={history} players={players} t={t} />
          ) : null}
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
  pendingCount: number;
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
  pendingCount,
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

  const stageLabel = t(`gameFlow.appealPanel.stage.${appeal.stage}`);
  const statusLabel = t(`gameFlow.appealPanel.status.${appeal.status}`);
  const toneLabel = t(`gameFlow.appealPanel.tones.${appeal.tone}`);
  const stageOrder = useMemo(
    () =>
      [
        { key: 'PENDING', label: t('gameFlow.appealPanel.stage.PENDING') },
        { key: 'DISCUSSION', label: t('gameFlow.appealPanel.stage.DISCUSSION') },
        { key: 'VOTING', label: t('gameFlow.appealPanel.stage.VOTING') },
        { key: 'RESOLVED', label: t('gameFlow.appealPanel.stage.RESOLVED') },
      ] as const,
    [t],
  );
  const stageIndex = useMemo(() => {
    const index = stageOrder.findIndex((entry) => entry.key === appeal.stage);
    return index >= 0 ? index : 0;
  }, [appeal.stage, stageOrder]);
  const stageTimeline = useMemo(
    () =>
      stageOrder.map((entry, index) => ({
        ...entry,
        isActive: index === stageIndex,
        isComplete: index < stageIndex,
      })),
    [stageIndex, stageOrder],
  );
  const reasonText = appeal.reason?.trim().length
    ? appeal.reason
    : t('gameFlow.appealPanel.reasonEmpty');
  const pendingMessage = useMemo(
    () =>
      isHost
        ? t('gameFlow.appealPanel.pendingHostHint')
        : t('gameFlow.appealPanel.pendingPlayerHint'),
    [isHost, t],
  );

  const [messageDraft, setMessageDraft] = useState('');
  useEffect(() => {
    setMessageDraft('');
  }, [appeal.id]);

  const handleSendMessage = useCallback(async () => {
    const trimmed = messageDraft.trim();
    if (!onSubmitAppealComment || trimmed.length === 0) {
      return;
    }
    const ok = await onSubmitAppealComment({
      appealId: appeal.id,
      roundNumber,
      message: trimmed,
    });
    if (ok) {
      setMessageDraft('');
    }
  }, [appeal.id, messageDraft, onSubmitAppealComment, roundNumber]);

  const voteChoices = VOTE_CHOICES;
  const myVote = useMemo(() => {
    if (!selfId) {
      return null;
    }
    return appeal.votes.find((vote) => vote.voterId === selfId) ?? null;
  }, [appeal.votes, selfId]);

  const handleVote = useCallback(
    async (choice: RoundAppealVoteChoice) => {
      if (!onSubmitAppealVote) {
        return;
      }
      await onSubmitAppealVote({
        appealId: appeal.id,
        roundNumber,
        choice,
      });
    },
    [appeal.id, onSubmitAppealVote, roundNumber],
  );

  const isAppellant = selfId != null && appeal.playerId === selfId;
  const disableVoting =
    appeal.stage !== 'VOTING' || !onSubmitAppealVote || voteStatus.isPending || isAppellant;

  const voteSummary = useMemo(() => {
    const summary: Partial<Record<RoundAppealVoteChoice, number>> = appeal.voteSummary ?? {};
    return voteChoices.map((choice) => ({
      choice,
      count: summary[choice] ?? 0,
    }));
  }, [appeal.voteSummary, voteChoices]);

  const formatNumberInput = (value: number | null | undefined) =>
    typeof value === 'number' && Number.isFinite(value) ? value.toFixed(2) : '';

  const [discussionDuration, setDiscussionDuration] = useState('180');
  const [votingDuration, setVotingDuration] = useState('120');
  useEffect(() => {
    setDiscussionDuration('180');
    setVotingDuration('120');
  }, [appeal.id]);

  const [finalHonestyInput, setFinalHonestyInput] = useState(() =>
    formatNumberInput(appeal.finalHonesty),
  );
  const [finalJusticeInput, setFinalJusticeInput] = useState(() =>
    formatNumberInput(appeal.finalJustice),
  );
  const [finalResponsibilityInput, setFinalResponsibilityInput] = useState(() =>
    formatNumberInput(appeal.finalResponsibility),
  );
  const [finalScoreInput, setFinalScoreInput] = useState(() =>
    formatNumberInput(
      appeal.resolvedScore ?? appeal.proposedScore ?? appeal.submittedScore ?? null,
    ),
  );
  const [notes, setNotes] = useState(appeal.resolutionNotes ?? '');

  useEffect(() => {
    setFinalHonestyInput(formatNumberInput(appeal.finalHonesty));
    setFinalJusticeInput(formatNumberInput(appeal.finalJustice));
    setFinalResponsibilityInput(formatNumberInput(appeal.finalResponsibility));
    setFinalScoreInput(
      formatNumberInput(
        appeal.resolvedScore ?? appeal.proposedScore ?? appeal.submittedScore ?? null,
      ),
    );
    setNotes(appeal.resolutionNotes ?? '');
  }, [
    appeal.finalHonesty,
    appeal.finalJustice,
    appeal.finalResponsibility,
    appeal.id,
    appeal.proposedScore,
    appeal.resolutionNotes,
    appeal.resolvedScore,
    appeal.submittedScore,
  ]);

  const parseOptional = useCallback((value: string) => {
    const trimmed = value.trim().replace(',', '.');
    if (!trimmed) {
      return undefined;
    }
    const num = Number.parseFloat(trimmed);
    if (Number.isNaN(num)) {
      return undefined;
    }
    return num;
  }, []);

  const clamp01 = (value: number | undefined) => {
    if (value === undefined) {
      return undefined;
    }
    if (!Number.isFinite(value)) {
      return undefined;
    }
    return Math.max(0, Math.min(1, value));
  };

  const finalHonestySliderValue = clampSliderValue(finalHonestyInput);
  const finalJusticeSliderValue = clampSliderValue(finalJusticeInput);
  const finalResponsibilitySliderValue = clampSliderValue(finalResponsibilityInput);

  const resolveDuration = useCallback(
    (target: 'DISCUSSION' | 'VOTING') => {
      const raw = target === 'DISCUSSION' ? discussionDuration : votingDuration;
      const parsed = Number.parseInt(raw.trim(), 10);
      return Number.isFinite(parsed) && parsed > 0 ? parsed : undefined;
    },
    [discussionDuration, votingDuration],
  );

  const handleAdvance = useCallback(
    async (targetStage: 'DISCUSSION' | 'VOTING') => {
      if (!onAdvanceAppealStage) {
        return;
      }
      const deadlineSeconds = resolveDuration(targetStage);
      await onAdvanceAppealStage({
        appealId: appeal.id,
        roundNumber,
        targetStage,
        deadlineSeconds,
      });
    },
    [appeal.id, onAdvanceAppealStage, resolveDuration, roundNumber],
  );

  const handleResolve = useCallback(
    async (status: Exclude<RoundAppealStatus, 'PENDING'>) => {
      if (!onResolveAppealSession) {
        return;
      }
      const payload: AppealResolveInput = {
        appealId: appeal.id,
        roundNumber,
        status,
        finalHonesty: clamp01(parseOptional(finalHonestyInput)),
        finalJustice: clamp01(parseOptional(finalJusticeInput)),
        finalResponsibility: clamp01(parseOptional(finalResponsibilityInput)),
        finalScore: parseOptional(finalScoreInput),
        notes: notes.trim().length > 0 ? notes.trim() : undefined,
      };
      await onResolveAppealSession(payload);
    },
    [
      appeal.id,
      finalHonestyInput,
      finalJusticeInput,
      finalResponsibilityInput,
      finalScoreInput,
      notes,
      onResolveAppealSession,
      parseOptional,
      roundNumber,
    ],
  );

  return (
    <Card className="border border-emerald-400/30 bg-slate-950/80 text-slate-50 shadow-lg shadow-emerald-500/10">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <span className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.28em] text-emerald-300">
            {t('gameFlow.appealPanel.title')}
          </span>
          <h3 className="text-xl font-semibold text-white">
            {t('gameFlow.appealPanel.stageLabel', { stage: stageLabel })}
          </h3>
          <p className="text-sm text-slate-400">
            {t('gameFlow.appealPanel.statusLabel', { status: statusLabel })}
          </p>
        </div>
        <div className="flex flex-col items-end gap-2 text-right text-xs text-slate-300">
          <span className="inline-flex items-center gap-2 rounded-full border border-emerald-400/40 bg-emerald-500/10 px-3 py-1 text-emerald-200">
            {t('gameFlow.appealPanel.appellant', { name: appellantName })}
          </span>
          {pendingCount > 0 ? (
            <span className="rounded-full border border-emerald-400/30 bg-slate-900/70 px-3 py-1 text-[11px] uppercase tracking-wide text-emerald-200">
              {t('gameFlow.appealQueue.pendingCount', { count: pendingCount })}
            </span>
          ) : null}
          {timerLabel ? (
            <span className="text-sm font-medium text-emerald-300">{timerLabel}</span>
          ) : null}
        </div>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-4">
          <div className="space-y-3 rounded-lg border border-emerald-400/20 bg-slate-900/70 p-4">
            <div className="text-xs uppercase tracking-wide text-emerald-300">
              {t('gameFlow.appealPanel.timelineHeading')}
            </div>
            <div className="flex flex-col gap-2 sm:flex-row sm:gap-3">
              {stageTimeline.map((entry) => {
                const stateClass = entry.isActive
                  ? 'border-emerald-300/80 bg-emerald-500/20 text-emerald-50 shadow-inner shadow-emerald-500/30'
                  : entry.isComplete
                    ? 'border-emerald-400/40 bg-slate-900/80 text-slate-100'
                    : 'border-slate-800/70 bg-slate-950/60 text-slate-400';
                return (
                  <div
                    key={entry.key}
                    className={`flex-1 rounded-md border p-3 text-xs sm:text-sm transition-colors ${stateClass}`}
                  >
                    <div className="font-semibold uppercase tracking-wide">
                      {entry.label}
                    </div>
                    {entry.isActive ? (
                      <p className="mt-2 text-[11px] uppercase tracking-wider text-emerald-200">
                        {t('gameFlow.appealPanel.timelineCurrent')}
                      </p>
                    ) : null}
                    {!entry.isActive && entry.isComplete ? (
                      <p className="mt-2 text-[11px] uppercase tracking-wider text-slate-400">
                        {t('gameFlow.appealPanel.timelineComplete')}
                      </p>
                    ) : null}
                  </div>
                );
              })}
            </div>
            {appeal.stage === 'PENDING' ? (
              <p className="text-sm text-amber-200">{pendingMessage}</p>
            ) : null}
          </div>

          <div className="rounded-lg border border-slate-800/70 bg-slate-950/60 p-4 text-sm text-slate-200">
            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-300">
              <span className="rounded-full bg-slate-900/80 px-3 py-1">
                {t('gameFlow.appealPanel.toneLabel', { tone: toneLabel })}
              </span>
              {appeal.submittedScore != null ? (
                <span className="rounded-full bg-slate-900/80 px-3 py-1">
                  {t('gameFlow.appealPanel.submittedScore', {
                    value: appeal.submittedScore.toFixed(2),
                  })}
                </span>
              ) : null}
              {appeal.proposedScore != null ? (
                <span className="rounded-full bg-slate-900/80 px-3 py-1">
                  {t('gameFlow.appealPanel.proposedScore', {
                    value: appeal.proposedScore.toFixed(2),
                  })}
                </span>
              ) : null}
              {appeal.resolvedScore != null ? (
                <span className="rounded-full bg-slate-900/80 px-3 py-1">
                  {t('gameFlow.appealPanel.resolvedScore', {
                    value: appeal.resolvedScore.toFixed(2),
                  })}
                </span>
              ) : null}
            </div>
            <div className="mt-3 space-y-1">
              <p className="text-xs uppercase tracking-wide text-slate-400">
                {t('gameFlow.appealPanel.reasonLabel')}
              </p>
              <p className="whitespace-pre-wrap text-base text-slate-100">{reasonText}</p>
            </div>
          </div>

          {card ? (
            <div className="space-y-2 rounded-lg border border-slate-800/70 bg-slate-950/60 p-4">
              <p className="text-xs uppercase tracking-wide text-emerald-300">
                {t('gameFlow.appealPanel.cardHeading')}
              </p>
              <div className="rounded-md border border-emerald-400/30 bg-slate-900/70 p-3">
                <p className="text-sm font-semibold text-emerald-200">{card.title}</p>
                <p className="mt-2 text-sm text-slate-200 whitespace-pre-wrap">{card.description}</p>
              </div>
            </div>
          ) : null}

          {answer ? (
            <div className="space-y-2 rounded-lg border border-slate-800/70 bg-slate-950/60 p-4">
              <p className="text-xs uppercase tracking-wide text-emerald-300">
                {t('gameFlow.appealPanel.answerHeading')}
              </p>
              <p className="rounded-md border border-emerald-400/30 bg-slate-900/70 p-3 text-sm text-slate-100 whitespace-pre-wrap">
                {answer.text}
              </p>
            </div>
          ) : null}
        </div>

        <div className="min-w-0 space-y-4">
          <div className="space-y-3 rounded-lg border border-slate-800/70 bg-slate-950/60 p-4">
            <p className="text-xs uppercase tracking-wide text-emerald-300">
              {t('gameFlow.appealPanel.discussionHeading')}
            </p>
            <div className="max-h-60 space-y-2 overflow-y-auto pr-1">
              {orderedMessages.length === 0 ? (
                <p className="text-xs text-slate-500">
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
                  const timeLabel = Number.isNaN(timestamp.getTime())
                    ? ''
                    : timestamp.toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      });
                  return (
                    <div
                      key={message.id}
                      className="rounded-md border border-slate-800/70 bg-slate-900/70 p-3"
                    >
                      <div className="flex items-center justify-between text-[11px] text-slate-500">
                        <span>{author}</span>
                        <span>{timeLabel}</span>
                      </div>
                      <p className="mt-2 text-sm text-slate-100 whitespace-pre-wrap">
                        {message.message}
                      </p>
                    </div>
                  );
                })
              )}
            </div>
            {appeal.stage === 'DISCUSSION' && onSubmitAppealComment ? (
              <div className="space-y-2">
                <textarea
                  className="w-full rounded-md border border-slate-700 bg-slate-950/80 p-2 text-sm text-slate-100 focus:border-emerald-400 focus:outline-none"
                  rows={3}
                  value={messageDraft}
                  onChange={(event) => setMessageDraft(event.target.value)}
                  placeholder={t('gameFlow.appealPanel.addMessagePlaceholder')}
                  disabled={commentStatus.isPending}
                />
                <div className="flex items-center justify-between text-xs text-slate-500">
                  {commentStatus.error ? (
                    <span className="text-rose-300">{commentStatus.error}</span>
                  ) : (
                    <span />
                  )}
                  <Button
                    onClick={handleSendMessage}
                    disabled={commentStatus.isPending || messageDraft.trim().length === 0}
                  >
                    {commentStatus.isPending
                      ? t('gameFlow.appealPanel.messagePending')
                      : t('gameFlow.appealPanel.sendMessage')}
                  </Button>
                </div>
              </div>
            ) : null}
          </div>

          {appeal.stage === 'VOTING' ? (
            <div className="space-y-3 rounded-lg border border-slate-800/70 bg-slate-950/60 p-4">
              <p className="text-xs uppercase tracking-wide text-emerald-300">
                {t('gameFlow.appealPanel.votesHeading')}
              </p>
              <p className="text-xs text-slate-400">
                {t('gameFlow.appealPanel.voteDescription')}
              </p>
              {isAppellant ? (
                <p className="text-xs text-amber-300">
                  {t('gameFlow.appealPanel.voteDisabledAppellant')}
                </p>
              ) : null}
              <div className="grid gap-2 sm:grid-cols-3">
                {voteChoices.map((choice) => {
                  const label = t(`gameFlow.appealPanel.voteAction.${choice}`);
                  const isActive = voteStatus.choice === choice || myVote?.choice === choice;
                  return (
                    <Button
                      key={choice}
                      variant={isActive ? 'primary' : 'secondary'}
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
                <p className="text-xs text-rose-300">{voteStatus.error}</p>
              ) : null}
              <div className="rounded-md border border-slate-800/70 bg-slate-900/70 p-3 text-xs text-slate-400">
                <p className="font-semibold text-slate-300">
                  {t('gameFlow.appealPanel.voteSummaryLabel')}
                </p>
                <ul className="mt-2 space-y-1">
                  {voteSummary.map((entry) => (
                    <li key={entry.choice} className="flex items-center justify-between">
                      <span>{t(`gameFlow.appealPanel.voteAction.${entry.choice}`)}</span>
                      <span className="font-semibold text-slate-200">{entry.count}</span>
                    </li>
                  ))}
                </ul>
                <p className="mt-2 text-[11px] text-slate-500">
                  {t('gameFlow.appealPanel.voteCount', {
                    count: appeal.votes.length,
                  })}
                </p>
              </div>
            </div>
          ) : null}

          {isHost && appeal.stage !== 'RESOLVED' ? (
            <div className="space-y-4 rounded-lg border border-emerald-400/20 bg-slate-900/70 p-4">
              <p className="text-xs uppercase tracking-wide text-emerald-300">
                {t('gameFlow.appealPanel.hostActionsHeading')}
              </p>
              {appeal.stage === 'PENDING' && onAdvanceAppealStage ? (
                <div className="space-y-2">
                  <p className="text-xs text-slate-400">
                    {t('gameFlow.appealPanel.discussionSetupLabel')}
                  </p>
                  <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-end">
                    <label className="flex flex-col gap-1 text-xs text-slate-300 sm:w-40">
                      <span>{t('gameFlow.appealPanel.discussionDurationLabel')}</span>
                      <input
                        type="number"
                        min={60}
                        step={15}
                        className="rounded-md border border-slate-700 bg-slate-950/80 p-2 text-sm text-slate-100 focus:border-emerald-400 focus:outline-none"
                        value={discussionDuration}
                        onChange={(event: ChangeEvent<HTMLInputElement>) =>
                          setDiscussionDuration(event.target.value)
                        }
                        disabled={advanceStatus.isPending}
                      />
                    </label>
                    <Button
                      onClick={() => {
                        void handleAdvance('DISCUSSION');
                      }}
                      disabled={advanceStatus.isPending}
                    >
                      {advanceStatus.isPending
                        ? t('gameFlow.appealPanel.advancePending')
                        : t('gameFlow.appealPanel.advanceToDiscussion')}
                    </Button>
                  </div>
                  {advanceStatus.error ? (
                    <p className="text-xs text-rose-300">{advanceStatus.error}</p>
                  ) : null}
                </div>
              ) : null}

              {appeal.stage === 'DISCUSSION' && onAdvanceAppealStage ? (
                <div className="space-y-2 border-t border-emerald-400/10 pt-4">
                  <p className="text-xs text-slate-400">
                    {t('gameFlow.appealPanel.votingSetupLabel')}
                  </p>
                  <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-end">
                    <label className="flex flex-col gap-1 text-xs text-slate-300 sm:w-40">
                      <span>{t('gameFlow.appealPanel.votingDurationLabel')}</span>
                      <input
                        type="number"
                        min={60}
                        step={15}
                        className="rounded-md border border-slate-700 bg-slate-950/80 p-2 text-sm text-slate-100 focus:border-emerald-400 focus:outline-none"
                        value={votingDuration}
                        onChange={(event: ChangeEvent<HTMLInputElement>) =>
                          setVotingDuration(event.target.value)
                        }
                        disabled={advanceStatus.isPending}
                      />
                    </label>
                    <Button
                      onClick={() => {
                        void handleAdvance('VOTING');
                      }}
                      disabled={advanceStatus.isPending}
                    >
                      {advanceStatus.isPending
                        ? t('gameFlow.appealPanel.advancePending')
                        : t('gameFlow.appealPanel.advanceToVoting')}
                    </Button>
                  </div>
                  {advanceStatus.error ? (
                    <p className="text-xs text-rose-300">{advanceStatus.error}</p>
                  ) : null}
                </div>
              ) : null}

              {onResolveAppealSession ? (
                <div className="space-y-3 border-t border-emerald-400/10 pt-4">
                  <p className="text-xs uppercase tracking-wide text-emerald-300">
                    {t('gameFlow.appealPanel.resolveHeading')}
                  </p>
                  <div className="grid gap-4 lg:grid-cols-3">
                    <label className="flex flex-col gap-2 text-xs text-slate-300">
                      <span>{t('gameFlow.appealPanel.resolveInputs.finalHonesty')}</span>
                      <input
                        type="range"
                        min={0}
                        max={1}
                        step={0.05}
                        value={finalHonestySliderValue}
                        onChange={(event: ChangeEvent<HTMLInputElement>) =>
                          setFinalHonestyInput(event.target.value)
                        }
                        disabled={resolveStatus.isPending}
                      />
                      <span className="text-[11px] text-slate-400">
                        {finalHonestySliderValue.toFixed(2)} / 1.00
                      </span>
                    </label>
                    <label className="flex flex-col gap-2 text-xs text-slate-300">
                      <span>{t('gameFlow.appealPanel.resolveInputs.finalJustice')}</span>
                      <input
                        type="range"
                        min={0}
                        max={1}
                        step={0.05}
                        value={finalJusticeSliderValue}
                        onChange={(event: ChangeEvent<HTMLInputElement>) =>
                          setFinalJusticeInput(event.target.value)
                        }
                        disabled={resolveStatus.isPending}
                      />
                      <span className="text-[11px] text-slate-400">
                        {finalJusticeSliderValue.toFixed(2)} / 1.00
                      </span>
                    </label>
                    <label className="flex flex-col gap-2 text-xs text-slate-300">
                      <span>
                        {t('gameFlow.appealPanel.resolveInputs.finalResponsibility')}
                      </span>
                      <input
                        type="range"
                        min={0}
                        max={1}
                        step={0.05}
                        value={finalResponsibilitySliderValue}
                        onChange={(event: ChangeEvent<HTMLInputElement>) =>
                          setFinalResponsibilityInput(event.target.value)
                        }
                        disabled={resolveStatus.isPending}
                      />
                      <span className="text-[11px] text-slate-400">
                        {finalResponsibilitySliderValue.toFixed(2)} / 1.00
                      </span>
                    </label>
                  </div>
                  <label className="flex flex-col gap-1 text-xs text-slate-300">
                    <span>{t('gameFlow.appealPanel.resolveInputs.finalScore')}</span>
                    <input
                      type="number"
                      step={0.1}
                      className="rounded-md border border-slate-700 bg-slate-950/80 p-2 text-sm text-slate-100 focus:border-emerald-400 focus:outline-none"
                      value={finalScoreInput}
                      onChange={(event: ChangeEvent<HTMLInputElement>) =>
                        setFinalScoreInput(event.target.value)
                      }
                      disabled={resolveStatus.isPending}
                    />
                  </label>
                  <label className="flex flex-col gap-1 text-xs text-slate-300">
                    <span>{t('gameFlow.appealPanel.notesLabel')}</span>
                    <textarea
                      rows={3}
                      className="rounded-md border border-slate-700 bg-slate-950/80 p-2 text-sm text-slate-100 focus:border-emerald-400 focus:outline-none"
                      value={notes}
                      onChange={(event) => setNotes(event.target.value)}
                      disabled={resolveStatus.isPending}
                    />
                  </label>
                  <div className="flex flex-wrap gap-2">
                    <Button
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
                    <p className="text-xs text-rose-300">
                      {t('gameFlow.appealPanel.formError', {
                        message: resolveStatus.error,
                      })}
                    </p>
                  ) : null}
                </div>
              ) : null}
            </div>
          ) : null}

          {appeal.stage === 'RESOLVED' && appeal.resolutionNotes ? (
            <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/10 p-4 text-sm text-emerald-100">
              <p className="font-semibold">
                {t('gameFlow.appealPanel.resolutionNotesHeading')}
              </p>
              <p className="mt-1 whitespace-pre-wrap">{appeal.resolutionNotes}</p>
            </div>
          ) : null}
        </div>
      </div>
    </Card>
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
