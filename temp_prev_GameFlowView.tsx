import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'next-i18next';
import type {
  GameFlowPhase,
  GameFlowState,
  GameRoundAnswer,
  GameRoundRating,
  GameRoundSnapshot,
  GameScoreboardEntry,
  GameVirtueCard,
  PlayerState,
  Room,
  RoundAppeal,
  RoundAppealTone,
  RoundAppealStatus,
  RoundAppealVoteChoice,
} from '@fairpath/shared';
import { Button, Card } from '@fairpath/ui';
import { RoomExperience } from './room-v2';
import { isRoomUiV2Enabled } from '../lib/featureFlags';

type ActionStatus = {
  isPending: boolean;
  error: string | null;
};

type SubmitRatingInput = {
  answerId: string;
  justice: number;
  responsibility: number;
};

type SubmitAppealInput = {
  answerId: string;
  ratingId: string;
  roundNumber: number;
  justice: number;
  responsibility: number;
  tone?: RoundAppealTone;
  reason?: string | null;
};

type GameFlowViewProps = {
  room: Room | null;
  state: GameFlowState | null;
  phase: GameFlowPhase;
  deadline: string | null;
  remainingSeconds: number;
  loading: boolean;
  error: string | null;
  self: PlayerState | null;
  players: PlayerState[];
  isHost: boolean;
  onRefresh: () => void;
  onStartRound: () => void;
  startStatus: ActionStatus;
  onEndRound: () => void;
  endStatus: ActionStatus;
  onNextRound: () => void;
  nextStatus: ActionStatus;
  onSubmitAnswer: (text: string) => Promise<void>;
  answerStatus: ActionStatus;
  onSubmitRating: (input: SubmitRatingInput) => Promise<void>;
  ratingStatus: ActionStatus;
  onSubmitAppeal?: (input: SubmitAppealInput) => Promise<boolean>;
  appealStatus?: ActionStatus;
  onSubmitAppealComment?: (input: AppealCommentInput) => Promise<boolean>;
  appealCommentStatus?: ActionStatus;
  onSubmitAppealVote?: (input: AppealVoteInput) => Promise<boolean>;
  appealVoteStatus?: AppealVoteStatus;
  onAdvanceAppealStage?: (input: AppealAdvanceInput) => Promise<boolean>;
  appealAdvanceStatus?: ActionStatus;
  onResolveAppealSession?: (input: AppealResolveInput) => Promise<boolean>;
  appealResolveStatus?: ActionStatus;
};

type TitleMap = Record<string, string>;

type TranslateFn = (key: string, options?: Record<string, unknown>) => string;

type AppealCommentInput = {
  appealId: string;
  roundNumber: number;
  message: string;
};

type AppealVoteInput = {
  appealId: string;
  roundNumber: number;
  choice: RoundAppealVoteChoice;
};

type AppealAdvanceInput = {
  appealId: string;
  roundNumber: number;
  deadlineSeconds?: number;
  targetStage: 'DISCUSSION' | 'VOTING';
};

type AppealResolveInput = {
  appealId: string;
  roundNumber: number;
  status: Exclude<RoundAppealStatus, 'PENDING'>;
  finalJustice?: number;
  finalResponsibility?: number;
  finalScore?: number | null;
  notes?: string | null;
};

type AppealVoteStatus = ActionStatus & {
  choice: RoundAppealVoteChoice | null;
};

function formatCountdown(totalSeconds: number): string {
  const seconds = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(seconds / 60)
    .toString()
    .padStart(2, '0');
  const rest = (seconds % 60).toString().padStart(2, '0');
  return `${minutes}:${rest}`;
}

function resolveCard(
  assignments: GameRoundSnapshot['assignments'] | undefined,
  playerId: string | null,
): GameVirtueCard | null {
  if (!assignments || !playerId) {
    return null;
  }
  const record = assignments.find((item) => item.playerId === playerId);
  return record?.card ?? null;
}

function normalizeLocale(value: string | null | undefined): string {
  return typeof value === 'string' ? value.trim().toLowerCase() : '';
}

function localizeCard(card: GameVirtueCard | null, language: string): GameVirtueCard | null {
  if (!card) {
    return null;
  }

  const translations = Array.isArray(card.translations) ? card.translations : [];
  if (translations.length === 0) {
    return card;
  }

  const target = normalizeLocale(language);
  const directMatch = translations.find((item) => normalizeLocale(item.locale) === target);
  const prefixMatch = target.length >= 2
    ? translations.find((item) => normalizeLocale(item.locale).startsWith(target.slice(0, 2)))
    : undefined;
  const cardLocaleMatch = card.locale
    ? translations.find((item) => normalizeLocale(item.locale) === normalizeLocale(card.locale))
    : undefined;
  const resolved = directMatch ?? prefixMatch ?? cardLocaleMatch ?? translations[0];

  if (!resolved) {
    return card;
  }

  const title = typeof resolved.title === 'string' && resolved.title.trim().length > 0
    ? resolved.title.trim()
    : card.title;
  const description = typeof resolved.description === 'string' && resolved.description.trim().length > 0
    ? resolved.description.trim()
    : card.description;
  const locale = resolved.locale ?? card.locale;

  return {
    ...card,
    title,
    description,
    locale
  };
}

function resolveExistingAnswer(
  round: GameRoundSnapshot | null,
  playerId: string | null,
) {
  if (!round || !playerId) {
    return null;
  }
  return round.answers.find((answer) => answer.playerId === playerId) ?? null;
}

function resolveReviewAssignment(
  round: GameRoundSnapshot | null,
  playerId: string | null,
) {
  if (!round || !playerId) {
    return null;
  }
  return (
    round.reviewAssignments.find(
      (assignment) => assignment.reviewerId === playerId,
    ) ?? null
  );
}

function resolveExistingRating(
  round: GameRoundSnapshot | null,
  reviewerId: string | null,
  answerId: string | null,
): GameRoundRating | null {
  if (!round || !reviewerId || !answerId) {
    return null;
  }
  return (
    round.ratings.find(
      (rating) =>
        rating.reviewerId === reviewerId && rating.answerId === answerId,
    ) ?? null
  );
}

function clampRatingToCard(value: number | null | undefined, max: number): number {
  const cap = Number.isFinite(max) && max > 0 ? max : 1;
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return Number.isFinite(cap) ? Math.round((cap / 2) * 10) / 10 : 0.5;
  }
  return Math.min(cap, Math.max(0, value));
}

function ScoreboardTable({
  scoreboard,
  title,
  labels,
}: {
  scoreboard: GameScoreboardEntry[];
  title: string;
  labels: {
    player: string;
    points: string;
    justice: string;
    responsibility: string;
  };
}) {
  if (!scoreboard || scoreboard.length === 0) {
    return null;
  }
  return (
    <Card className="bg-slate-900/60 border border-slate-700/60 text-slate-200">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-300">
          {title}
        </h3>
      </div>
      <div className="overflow-x-auto">
        <table className="min-w-full text-sm">
          <thead className="text-xs uppercase text-slate-400">
            <tr>
              <th className="px-3 py-2 text-left">{labels.player}</th>
              <th className="px-3 py-2 text-right">{labels.points}</th>
              <th className="px-3 py-2 text-right">{labels.justice}</th>
              <th className="px-3 py-2 text-right">{labels.responsibility}</th>
            </tr>
          </thead>
          <tbody>
            {scoreboard.map((entry) => (
              <tr key={entry.playerId} className="border-t border-slate-800/70">
                <td className="px-3 py-2">
                  <div className="font-medium text-slate-100">
                    {entry.displayName ?? entry.playerId}
                  </div>
                </td>
                <td className="px-3 py-2 text-right font-semibold text-emerald-300">
                  {entry.totalPoints.toFixed(1)}
                </td>
                <td className="px-3 py-2 text-right text-sky-300">
                  {entry.justiceTotal.toFixed(1)}
                </td>
                <td className="px-3 py-2 text-right text-amber-300">
                  {entry.responsibilityTotal.toFixed(1)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

function AppealPanel({
  appeal,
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
}: {
  appeal: RoundAppeal;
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
}) {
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

  const orderedMessages = useMemo(() => {
    return [...appeal.discussion].sort(
      (a, b) =>
        new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
    );
  }, [appeal.discussion]);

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

  const voteChoices: RoundAppealVoteChoice[] = ['INCREASE', 'KEEP', 'DECREASE'];
  const myVote = useMemo(() => {
    if (!selfId) {
      return null;
    }
    return (
      appeal.votes.find((vote) => vote.voterId === selfId) ?? null
    );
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
    appeal.stage !== 'VOTING' ||
    !onSubmitAppealVote ||
    voteStatus.isPending ||
    isAppellant;

  const voteSummary = useMemo(() => {
    const summary: Partial<Record<RoundAppealVoteChoice, number>> =
      appeal.voteSummary ?? {};
    return voteChoices.map((choice) => ({
      choice,
      count: summary[choice] ?? 0,
    }));
  }, [appeal.voteSummary, voteChoices]);

  const [discussionDuration, setDiscussionDuration] = useState('180');
  const [votingDuration, setVotingDuration] = useState('120');
  useEffect(() => {
    setDiscussionDuration('180');
    setVotingDuration('120');
  }, [appeal.id]);

  const [finalJusticeInput, setFinalJusticeInput] = useState('');
  const [finalResponsibilityInput, setFinalResponsibilityInput] = useState('');
  const [finalScoreInput, setFinalScoreInput] = useState(() =>
    appeal.proposedScore != null
      ? String(Number(appeal.proposedScore.toFixed(2)))
      : appeal.submittedScore != null
        ? String(Number(appeal.submittedScore.toFixed(2)))
        : '',
  );
  const [notes, setNotes] = useState(appeal.resolutionNotes ?? '');

  useEffect(() => {
    setFinalJusticeInput('');
    setFinalResponsibilityInput('');
    setFinalScoreInput(
      appeal.proposedScore != null
        ? String(Number(appeal.proposedScore.toFixed(2)))
        : appeal.submittedScore != null
          ? String(Number(appeal.submittedScore.toFixed(2)))
          : '',
    );
    setNotes(appeal.resolutionNotes ?? '');
  }, [appeal.id, appeal.proposedScore, appeal.resolutionNotes, appeal.submittedScore]);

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
        finalJustice: clamp01(parseOptional(finalJusticeInput)),
        finalResponsibility: clamp01(parseOptional(finalResponsibilityInput)),
        finalScore: parseOptional(finalScoreInput),
        notes: notes.trim().length > 0 ? notes.trim() : undefined,
      };
      await onResolveAppealSession(payload);
    },
    [appeal.id, finalJusticeInput, finalResponsibilityInput, finalScoreInput, notes, onResolveAppealSession, parseOptional, roundNumber],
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
          {timerLabel ? (
            <span className="text-sm font-medium text-emerald-300">{timerLabel}</span>
          ) : null}
        </div>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="space-y-4">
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
                <p className="mt-2 text-sm text-slate-200 whitespace-pre-wrap">
                  {card.description}
                </p>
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

        <div className="space-y-4">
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
                  const isActive =
                    voteStatus.choice === choice || myVote?.choice === choice;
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
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
                    <label className="flex flex-col gap-1 text-xs text-slate-300 sm:w-40">
                      <span>{t('gameFlow.appealPanel.discussionDurationLabel')}</span>
                      <input
                        type="number"
                        min={60}
                        step={15}
                        className="rounded-md border border-slate-700 bg-slate-950/80 p-2 text-sm text-slate-100 focus:border-emerald-400 focus:outline-none"
                        value={discussionDuration}
                        onChange={(event) => setDiscussionDuration(event.target.value)}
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
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
                    <label className="flex flex-col gap-1 text-xs text-slate-300 sm:w-40">
                      <span>{t('gameFlow.appealPanel.votingDurationLabel')}</span>
                      <input
                        type="number"
                        min={60}
                        step={15}
                        className="rounded-md border border-slate-700 bg-slate-950/80 p-2 text-sm text-slate-100 focus:border-emerald-400 focus:outline-none"
                        value={votingDuration}
                        onChange={(event) => setVotingDuration(event.target.value)}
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
                  <div className="grid gap-2 sm:grid-cols-3">
                    <label className="flex flex-col gap-1 text-xs text-slate-300">
                      <span>{t('gameFlow.appealPanel.resolveInputs.finalJustice')}</span>
                      <input
                        type="number"
                        min={0}
                        max={1}
                        step={0.05}
                        className="rounded-md border border-slate-700 bg-slate-950/80 p-2 text-sm text-slate-100 focus:border-emerald-400 focus:outline-none"
                        value={finalJusticeInput}
                        onChange={(event) => setFinalJusticeInput(event.target.value)}
                        disabled={resolveStatus.isPending}
                      />
                    </label>
                    <label className="flex flex-col gap-1 text-xs text-slate-300">
                      <span>
                        {t('gameFlow.appealPanel.resolveInputs.finalResponsibility')}
                      </span>
                      <input
                        type="number"
                        min={0}
                        max={1}
                        step={0.05}
                        className="rounded-md border border-slate-700 bg-slate-950/80 p-2 text-sm text-slate-100 focus:border-emerald-400 focus:outline-none"
                        value={finalResponsibilityInput}
                        onChange={(event) =>
                          setFinalResponsibilityInput(event.target.value)}
                        disabled={resolveStatus.isPending}
                      />
                    </label>
                    <label className="flex flex-col gap-1 text-xs text-slate-300">
                      <span>{t('gameFlow.appealPanel.resolveInputs.finalScore')}</span>
                      <input
                        type="number"
                        step={0.1}
                        className="rounded-md border border-slate-700 bg-slate-950/80 p-2 text-sm text-slate-100 focus:border-emerald-400 focus:outline-none"
                        value={finalScoreInput}
                        onChange={(event) => setFinalScoreInput(event.target.value)}
                        disabled={resolveStatus.isPending}
                      />
                    </label>
                  </div>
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

function AppealHistoryList({
  history,
  players,
  t,
}: {
  history: RoundAppeal[];
  players: PlayerState[];
  t: TranslateFn;
}) {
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
          const resolvedAt = item.resolvedAt
            ? new Date(item.resolvedAt)
            : null;
          const resolvedAtLabel =
            resolvedAt && !Number.isNaN(resolvedAt.getTime())
              ? resolvedAt.toLocaleString()
              : '';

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
            </div>
          );
        })}
      </div>
    </Card>
  );
}

export function GameFlowView({
  room,
  state,
  phase,
  deadline,
  remainingSeconds,
  loading,
  error,
  self,
  players,
  isHost,
  onRefresh,
  onStartRound,
  startStatus,
  onEndRound,
  endStatus,
  onNextRound,
  nextStatus,
  onSubmitAnswer,
  answerStatus,
  onSubmitRating,
  ratingStatus,
  onSubmitAppeal,
  appealStatus = { isPending: false, error: null },
  onSubmitAppealComment,
  appealCommentStatus = { isPending: false, error: null },
  onSubmitAppealVote,
  appealVoteStatus = { isPending: false, error: null, choice: null },
  onAdvanceAppealStage,
  appealAdvanceStatus = { isPending: false, error: null },
  onResolveAppealSession,
  appealResolveStatus = { isPending: false, error: null },
}: GameFlowViewProps) {
  const { t, i18n } = useTranslation('common');
  const currentLanguage = i18n.language ?? 'ru';
  const roomUiV2Enabled = isRoomUiV2Enabled();
  const canRenderRoomExperience =
    roomUiV2Enabled && phase === 'idle' && !(state?.currentRound);

  const currentRound = state?.currentRound ?? null;
  const rawAssignments = currentRound?.assignments ?? null;
  const assignments = useMemo(() => rawAssignments ?? [], [rawAssignments]);
  const answersSubmitted = currentRound?.answers.length ?? 0;
  const totalAssignments = assignments.length;
  const currentRoundPhase = currentRound?.phase ?? null;

  const selfId = self?.id ?? null;
  const selfAssignment = useMemo(
    () => resolveCard(assignments, selfId),
    [assignments, selfId],
  );
  const localizedSelfAssignment = useMemo(
    () => localizeCard(selfAssignment, currentLanguage),
    [selfAssignment, currentLanguage],
  );
  const displayedSelfAssignment = useMemo(
    () => localizedSelfAssignment ?? selfAssignment,
    [localizedSelfAssignment, selfAssignment],
  );
  const existingAnswer = useMemo(
    () => resolveExistingAnswer(currentRound, selfId),
    [currentRound, selfId],
  );
  const reviewAssignment = useMemo(
    () => resolveReviewAssignment(currentRound, selfId),
    [currentRound, selfId],
  );
  const reviewCard = useMemo(() => {
    if (!reviewAssignment) {
      return null;
    }
    const assigned = assignments.find((item) => item.card.id === reviewAssignment.cardId);
    return assigned?.card ?? null;
  }, [assignments, reviewAssignment]);
  const localizedReviewCard = useMemo(
    () => localizeCard(reviewCard, currentLanguage),
    [currentLanguage, reviewCard]
  );
  const existingRating = useMemo(
    () =>
      resolveExistingRating(
        currentRound,
        selfId,
        reviewAssignment?.answerId ?? null,
      ),
    [currentRound, reviewAssignment?.answerId, selfId],
  );

  const justiceMax = localizedReviewCard?.justice ?? reviewCard?.justice ?? 1;
  const responsibilityMax = localizedReviewCard?.responsibility ?? reviewCard?.responsibility ?? 1;

  const [answerDraft, setAnswerDraft] = useState('');
  const [justiceValue, setJusticeValue] = useState(() =>
    clampRatingToCard(existingRating?.justice, justiceMax),
  );
  const [responsibilityValue, setResponsibilityValue] = useState(() =>
    clampRatingToCard(existingRating?.responsibility, responsibilityMax),
  );
  const [appealRequested, setAppealRequested] = useState(false);

  useEffect(() => {
    setAnswerDraft(existingAnswer?.text ?? '');
  }, [existingAnswer?.text]);

  useEffect(() => {
    setJusticeValue(clampRatingToCard(existingRating?.justice, justiceMax));
    setResponsibilityValue(clampRatingToCard(existingRating?.responsibility, responsibilityMax));
  }, [existingRating?.justice, existingRating?.responsibility, justiceMax, responsibilityMax]);

  useEffect(() => {
    setAppealRequested(false);
  }, [currentRound?.roundNumber]);

  const existingAnswerId = existingAnswer?.id ?? null;

  const appealRating = useMemo(() => {
    if (!currentRound || !existingAnswerId) {
      return null;
    }
    return currentRound.ratings.find((rating) => rating.answerId === existingAnswerId) ?? null;
  }, [currentRound, existingAnswerId]);

  const titles: TitleMap = useMemo(
    () => ({
      'most-just': t('gameFlow.titleMostJust'),
      'most-responsible': t('gameFlow.titleMostResponsible'),
      'best-answer': t('gameFlow.titleBestAnswer'),
    }),
    [t],
  );

  const scoreboardLabels = useMemo(
    () => ({
      player: t('gameFlow.columns.player'),
      points: t('gameFlow.columns.points'),
      justice: t('gameFlow.columns.justice'),
      responsibility: t('gameFlow.columns.responsibility'),
    }),
    [t],
  );

  const roundScores = currentRound?.scores ?? [];
  const totalRounds = state?.config.totalRounds ?? 0;
  const canStartNextRound = Boolean(
    isHost &&
      phase === 'resultsPhase' &&
      currentRound &&
      currentRound.roundNumber < totalRounds,
  );

  const finalResults = state?.finalResults ?? null;

  const activeAppeal = currentRound?.activeAppeal ?? null;
  const appealHistory = currentRound?.appealHistory ?? [];

  useEffect(() => {
    try {
      console.debug('[GameFlowView][debug]', {
        activeAppeal: activeAppeal ?? null,
        isHost: Boolean(isHost),
        selfId: self?.id ?? null,
      });
    } catch (err) {
      try {
        console.debug('[GameFlowView][debug] failed to log', err);
      } catch (_) {
        /* ignore */
      }
    }
  }, [activeAppeal, isHost, self?.id]);

  const activeAppealAnswer = useMemo(() => {
    if (!currentRound || !activeAppeal) {
      return null;
    }
    return (
      currentRound.answers.find(
        (answer) => answer.id === activeAppeal.answerId,
      ) ?? null
    );
  }, [activeAppeal, currentRound]);

  const rawAppealCard = useMemo(() => {
    if (!activeAppealAnswer) {
      return null;
    }
    const assignment = assignments.find(
      (item) => item.card.id === activeAppealAnswer.cardId,
    );
    return assignment?.card ?? null;
  }, [activeAppealAnswer, assignments]);

  const localizedAppealCard = useMemo(
    () => localizeCard(rawAppealCard, currentLanguage),
    [currentLanguage, rawAppealCard],
  );

  const displayedAppealCard = useMemo(
    () => localizedAppealCard ?? rawAppealCard,
    [localizedAppealCard, rawAppealCard],
  );

  const currentRoundNumber =
    currentRound?.roundNumber ?? state?.currentRound?.roundNumber ?? 0;

  const appealPanelNode = useMemo(() => {
    if (!activeAppeal) {
      return null;
    }
    return (
      <AppealPanel
        appeal={activeAppeal}
        roundNumber={currentRoundNumber}
        card={displayedAppealCard ?? null}
        answer={activeAppealAnswer}
        players={players}
        selfId={selfId}
        isHost={isHost}
        t={t}
        onSubmitAppealComment={onSubmitAppealComment}
        commentStatus={appealCommentStatus}
        onSubmitAppealVote={onSubmitAppealVote}
        voteStatus={appealVoteStatus}
        onAdvanceAppealStage={onAdvanceAppealStage}
        advanceStatus={appealAdvanceStatus}
        onResolveAppealSession={onResolveAppealSession}
        resolveStatus={appealResolveStatus}
      />
    );
  }, [
    activeAppeal,
    activeAppealAnswer,
    appealAdvanceStatus,
    appealCommentStatus,
    appealResolveStatus,
    appealVoteStatus,
    currentRoundNumber,
    displayedAppealCard,
    isHost,
    onAdvanceAppealStage,
    onResolveAppealSession,
    onSubmitAppealComment,
    onSubmitAppealVote,
    players,
    selfId,
    t,
  ]);

  const isAppealPhase = phase === 'appealPhase';

  const stepIndex = useMemo(() => {
    switch (phase) {
      case 'answerPhase':
        return 0;
      case 'reviewPhase':
        return 1;
      case 'resultsPhase':
        return 2;
      case 'appealPhase':
        return 3;
      case 'finalPhase':
        return 4;
      default:
        return -1;
    }
  }, [phase]);

  const steps = useMemo(
    () => [
      { key: 'answer', label: t('gameFlow.steps.answer') },
      { key: 'review', label: t('gameFlow.steps.review') },
      { key: 'results', label: t('gameFlow.steps.results') },
      { key: 'appeal', label: t('gameFlow.steps.appeal') },
      { key: 'final', label: t('gameFlow.steps.final') },
    ],
    [t],
  );

  const timerState = useMemo(() => {
    if (!deadline) {
      return {
        label: t('gameFlow.timerInactive'),
        container: 'border-slate-800/70 bg-slate-900/60',
        value: 'text-slate-400',
      };
    }
    if (remainingSeconds <= 0) {
      return {
        label: t('gameFlow.timerExpired'),
        container: 'border-rose-500/60 bg-rose-500/10',
        value: 'text-rose-200',
      };
    }
    if (remainingSeconds <= 15) {
      return {
        label: formatCountdown(remainingSeconds),
        container: 'border-amber-500/60 bg-amber-500/10',
        value: 'text-amber-200',
      };
    }
    return {
      label: formatCountdown(remainingSeconds),
      container: 'border-emerald-500/60 bg-emerald-500/10',
      value: 'text-emerald-200',
    };
  }, [deadline, remainingSeconds, t]);

  const gridColumnsClass = isAppealPhase
    ? 'grid-cols-1 xl:grid-cols-[2fr_1fr]'
    : 'grid-cols-1 lg:grid-cols-3';
  const primaryColumnClass = isAppealPhase
    ? 'space-y-4'
    : 'space-y-4 lg:col-span-2';

  const appealAllowed = useMemo(() => {
    if (!currentRoundPhase) {
      return false;
    }
    return (
      (currentRoundPhase === 'results' || currentRoundPhase === 'complete') &&
      Boolean(appealRating)
    );
  }, [appealRating, currentRoundPhase]);

  const handleAppealClick = useCallback(() => {
    if (
      !onSubmitAppeal ||
      !existingAnswer ||
      !appealAllowed ||
      !appealRating ||
      !currentRound
    ) {
      return;
    }
    setAppealRequested(true);
    void onSubmitAppeal({
      answerId: existingAnswer.id,
      ratingId: appealRating.id,
      roundNumber: currentRound.roundNumber,
      justice: appealRating.justice,
      responsibility: appealRating.responsibility,
      tone: 'calm',
    })
      .then((ok) => {
        if (!ok) {
          setAppealRequested(false);
        }
      })
      .catch(() => {
        setAppealRequested(false);
      });
  }, [
    appealAllowed,
    appealRating,
    currentRound,
    existingAnswer,
    onSubmitAppeal,
  ]);

  const appealDisabled =
    !onSubmitAppeal ||
    !existingAnswer ||
    !appealRating ||
    appealRequested ||
    appealStatus.isPending;
  const appealButtonDisabled = appealDisabled || !appealAllowed;
  const appealHint = appealRequested
    ? t('gameFlow.appealSubmitted')
    : appealAllowed
      ? t('gameFlow.resultsHint')
      : t('gameFlow.resultsHintUnavailable');

  if (!room) {
    return null;
  }

  // Room UI V2 is still a placeholder; limit it to the waiting state so hosts keep full controls.
  if (canRenderRoomExperience) {
    return (
      <RoomExperience
        room={room}
        state={state}
        phase={phase}
        deadline={deadline}
        remainingSeconds={remainingSeconds}
        players={players}
        self={self}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div>
          <h2 className="text-xl font-semibold text-slate-100">
            {room.name ?? t('gameFlow.title')} · {room.code ?? room.id}
          </h2>
          <p className="text-sm text-slate-400">
            {t('gameFlow.phaseLabel', { phase: t(`gameFlow.phase.${phase}`) })}
          </p>
        </div>
        <div className="flex flex-col items-stretch gap-3 md:items-end">
          <div
            className={`min-w-[160px] rounded-md border px-4 py-3 text-right text-xs shadow-sm ${timerState.container}`}
          >
            <p className="text-[11px] uppercase tracking-wide text-slate-400">
              {t('gameFlow.deadlineLabel')}
            </p>
            <p className={`text-lg font-semibold ${timerState.value}`}>
              {timerState.label}
            </p>
          </div>
          <div className="flex flex-wrap justify-end gap-2">
            <Button variant="secondary" onClick={onRefresh} disabled={loading}>
              {t('gameFlow.refresh')}
            </Button>
            {isHost && phase === 'idle' ? (
              <Button onClick={onStartRound} disabled={startStatus.isPending}>
                {startStatus.isPending
                  ? t('gameFlow.startRoundPending')
                  : t('gameFlow.startRound')}
              </Button>
            ) : null}
            {isHost && (phase === 'answerPhase' || phase === 'reviewPhase') ? (
              <Button
                variant="secondary"
                onClick={onEndRound}
                disabled={endStatus.isPending}
              >
                {endStatus.isPending
                  ? t('gameFlow.endRoundPending')
                  : t('gameFlow.endRound')}
              </Button>
            ) : null}
            {canStartNextRound ? (
              <Button onClick={onNextRound} disabled={nextStatus.isPending}>
                {nextStatus.isPending
                  ? t('gameFlow.nextRoundPending')
                  : t('gameFlow.nextRound')}
              </Button>
            ) : null}
          </div>
        </div>
      </div>

      <div className="rounded-md border border-slate-800/70 bg-slate-950/60 p-3">
        <p className="mb-2 text-xs uppercase tracking-wide text-slate-500">
          {t('gameFlow.sequenceTitle')}
        </p>
        <div className="flex flex-wrap gap-2">
          {steps.map((step, index) => {
            const isActive = index === stepIndex;
            const isComplete = stepIndex > index;
            const baseClasses =
              'flex items-center gap-2 rounded-full px-3 py-1 text-xs font-medium';
            let stateClasses =
              'border border-slate-800 text-slate-400 bg-slate-900/60';
            if (isComplete) {
              stateClasses =
                'border border-emerald-500/40 bg-emerald-500/10 text-emerald-200';
            } else if (isActive) {
              stateClasses =
                'border border-sky-500/40 bg-sky-500/10 text-sky-200';
            }
            return (
              <span key={step.key} className={`${baseClasses} ${stateClasses}`}>
                <span className="h-2 w-2 rounded-full bg-current" />
                {step.label}
              </span>
            );
          })}
        </div>
      </div>

      {error ? (
        <Card className="border border-rose-500/40 bg-rose-500/10 text-rose-100">
          <p>{t('gameFlow.error', { message: error })}</p>
        </Card>
      ) : null}

      {loading && !state ? (
        <Card className="border border-slate-700/60 bg-slate-900/60 text-slate-300">
          <p>{t('gameFlow.loadingState')}</p>
        </Card>
      ) : null}

      {state ? (
        <div className={`grid gap-4 ${gridColumnsClass}`}>
          <div className={primaryColumnClass}>
            {isAppealPhase && appealPanelNode ? appealPanelNode : null}
            {phase === 'idle' ? (
              <Card className="border border-slate-700/60 bg-slate-900/60 text-slate-200">
                <h3 className="text-base font-semibold mb-2">
                  {t('gameFlow.waitingTitle')}
                </h3>
                <p className="text-sm text-slate-400">
                  {isHost
                    ? t('gameFlow.hostHintStart')
                    : t('gameFlow.waitingForHost')}
                </p>
              </Card>
            ) : null}

            {phase === 'answerPhase' ? (
              <Card className="border border-slate-700/60 bg-slate-900/60 text-slate-200">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h3 className="text-base font-semibold mb-1">
                      {t('gameFlow.answerCardTitle')}
                    </h3>
                    {displayedSelfAssignment ? (
                      <>
                        <p className="text-lg font-semibold text-emerald-300">
                          {displayedSelfAssignment.title}
                        </p>
                        <p className="text-sm text-slate-300 mt-2 whitespace-pre-wrap">
                          {displayedSelfAssignment.description}
                        </p>
                        <div className="mt-3 flex gap-3 text-xs text-slate-400">
                          <span>⚖ {displayedSelfAssignment.justice}</span>
                          <span>🤝 {displayedSelfAssignment.responsibility}</span>
                        </div>
                      </>
                    ) : (
                      <p className="text-sm text-slate-400">
                        {t('gameFlow.noAssignment')}
                      </p>
                    )}
                  </div>
                  <div className="text-xs text-slate-500">
                    {t('gameFlow.answerCount', {
                      count: answersSubmitted,
                      total: totalAssignments,
                    })}
                  </div>
                </div>
                <div className="mt-4 space-y-3">
                  <textarea
                    className="w-full rounded border border-slate-700 bg-slate-950/80 p-3 text-sm text-slate-100 focus:border-emerald-400 focus:outline-none"
                    minLength={10}
                    rows={4}
                    value={answerDraft}
                    onChange={(event) => setAnswerDraft(event.target.value)}
                    placeholder={t('gameFlow.answerPlaceholder')}
                    disabled={answerStatus.isPending || Boolean(existingAnswer)}
                  />
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    {answerStatus.error ? (
                      <span className="text-rose-300">
                        {answerStatus.error}
                      </span>
                    ) : (
                      <span />
                    )}
                    <Button
                      onClick={() => {
                        void onSubmitAnswer(answerDraft.trim());
                      }}
                      disabled={
                        answerStatus.isPending ||
                        !selfAssignment ||
                        answerDraft.trim().length < 5 ||
                        Boolean(existingAnswer)
                      }
                    >
                      {existingAnswer
                        ? t('gameFlow.answerSubmitted')
                        : t('gameFlow.answerSubmit')}
                    </Button>
                  </div>
                </div>
              </Card>
            ) : null}

            {phase === 'reviewPhase' ? (
              <Card className="border border-slate-700/60 bg-slate-900/60 text-slate-200">
                <h3 className="text-base font-semibold mb-2">
                  {t('gameFlow.reviewTitle')}
                </h3>
                <p className="text-sm text-slate-400 mb-3">
                  {t('gameFlow.reviewPrompt')}
                </p>
                {reviewAssignment ? (
                  (() => {
                    const targetAnswer = currentRound?.answers.find(
                      (answer) => answer.id === reviewAssignment.answerId,
                    );
                    return targetAnswer ? (
                      <div className="space-y-4">
                        {localizedReviewCard ? (
                          <div className="rounded border border-slate-800/70 bg-slate-950/70 p-3">
                            <p className="text-xs uppercase text-slate-500 mb-1">
                              {t('gameFlow.reviewCardLabel')}
                            </p>
                            <p className="text-sm font-semibold text-emerald-300">{localizedReviewCard.title}</p>
                            <p className="mt-2 text-sm text-slate-300 whitespace-pre-wrap">
                              {localizedReviewCard.description}
                            </p>
                            <div className="mt-3 flex gap-3 text-xs text-slate-400">
                              <span>⚖ {localizedReviewCard.justice}</span>
                              <span>🤝 {localizedReviewCard.responsibility}</span>
                            </div>
                          </div>
                        ) : null}
                        <div>
                          <p className="text-xs uppercase text-slate-500 mb-1">
                            {t('gameFlow.reviewAnswerLabel')}
                          </p>
                          <p className="rounded border border-slate-800/70 bg-slate-950/70 p-3 text-sm text-slate-100 whitespace-pre-wrap">
                            {targetAnswer.text}
                          </p>
                        </div>
                        <div className="grid gap-3 sm:grid-cols-2">
                          <label className="flex flex-col gap-2 text-sm text-slate-200">
                            <span>{t('gameFlow.justiceLabel')}</span>
                            <input
                              type="range"
                              min={0}
                              max={justiceMax}
                              step={0.1}
                              value={justiceValue}
                              onChange={(event) =>
                                setJusticeValue(Number(event.target.value))
                              }
                              disabled={ratingStatus.isPending}
                            />
                            <span className="text-xs text-slate-400">
                              {justiceValue.toFixed(1)} / {justiceMax}
                            </span>
                          </label>
                          <label className="flex flex-col gap-2 text-sm text-slate-200">
                            <span>{t('gameFlow.responsibilityLabel')}</span>
                            <input
                              type="range"
                              min={0}
                              max={responsibilityMax}
                              step={0.1}
                              value={responsibilityValue}
                              onChange={(event) =>
                                setResponsibilityValue(
                                  Number(event.target.value),
                                )
                              }
                              disabled={ratingStatus.isPending}
                            />
                            <span className="text-xs text-slate-400">
                              {responsibilityValue.toFixed(1)} / {responsibilityMax}
                            </span>
                          </label>
                        </div>
                        <div className="flex items-center justify-between text-xs text-slate-500">
                          {ratingStatus.error ? (
                            <span className="text-rose-300">
                              {ratingStatus.error}
                            </span>
                          ) : (
                            <span />
                          )}
                          <Button
                            onClick={() => {
                              void onSubmitRating({
                                answerId: reviewAssignment.answerId,
                                justice: justiceValue,
                                responsibility: responsibilityValue,
                              });
                            }}
                            disabled={ratingStatus.isPending}
                          >
                            {existingRating
                              ? t('gameFlow.ratingSaved')
                              : t('gameFlow.ratingSubmit')}
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <p className="text-sm text-slate-400">
                        {t('gameFlow.reviewPending')}
                      </p>
                    );
                  })()
                ) : (
                  <p className="text-sm text-slate-400">
                    {t('gameFlow.noReviewAssignment')}
                  </p>
                )}
              </Card>
            ) : null}

            {phase === 'resultsPhase' && currentRound ? (
              <Card className="border border-slate-700/60 bg-slate-900/60 text-slate-200">
                <h3 className="text-base font-semibold mb-3">
                  {t('gameFlow.roundScoreboardTitle', {
                    round: currentRound.roundNumber,
                  })}
                </h3>
                <p className="text-sm text-slate-400">
                  {t('gameFlow.resultsDescription')}
                </p>
                {roundScores.length === 0 ? (
                  <p className="text-sm text-slate-400">
                    {t('gameFlow.noRoundScores')}
                  </p>
                ) : (
                  <div className="overflow-x-auto mt-3">
                    <table className="min-w-full text-sm">
                      <thead className="text-xs uppercase text-slate-400">
                        <tr>
                          <th className="px-3 py-2 text-left">
                            {t('gameFlow.columns.player')}
                          </th>
                          <th className="px-3 py-2 text-left">
                            {t('gameFlow.columns.card')}
                          </th>
                          <th className="px-3 py-2 text-right">
                            {t('gameFlow.columns.justice')}
                          </th>
                          <th className="px-3 py-2 text-right">
                            {t('gameFlow.columns.responsibility')}
                          </th>
                          <th className="px-3 py-2 text-right">
                            {t('gameFlow.columns.points')}
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {roundScores.map((score) => {
                          const player = players.find(
                            (item) => item.id === score.playerId,
                          );
                          return (
                            <tr
                              key={score.playerId}
                              className="border-t border-slate-800/70"
                            >
                              <td className="px-3 py-2">
                                <div className="font-medium text-slate-100">
                                  {player?.displayName ??
                                    player?.nickname ??
                                    score.playerId}
                                </div>
                              </td>
                              <td className="px-3 py-2 text-sm text-slate-300">
                                {score.cardId}
                              </td>
                              <td className="px-3 py-2 text-right text-sky-300">
                                {(
                                  score.averageJustice * score.cardJustice
                                ).toFixed(1)}
                              </td>
                              <td className="px-3 py-2 text-right text-amber-300">
                                {(
                                  score.averageResponsibility *
                                  score.cardResponsibility
                                ).toFixed(1)}
                              </td>
                              <td className="px-3 py-2 text-right font-semibold text-emerald-300">
                                {score.totalPoints.toFixed(1)}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}

                {existingAnswer ? (
                  <div className="mt-4 space-y-2">
                    <h4 className="text-sm font-semibold text-slate-200">
                      {t('gameFlow.yourAnswerLabel')}
                    </h4>
                    <p className="rounded border border-slate-800/70 bg-slate-950/70 p-3 text-sm text-slate-100 whitespace-pre-wrap">
                      {existingAnswer.text}
                    </p>
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between text-xs text-slate-500">
                      <span className="text-slate-400">{appealHint}</span>
                      <div className="flex items-center gap-2">
                        {appealStatus.error ? (
                          <span className="text-rose-300">
                            {appealStatus.error}
                          </span>
                        ) : null}
                        <Button
                          variant="secondary"
                          onClick={handleAppealClick}
                          disabled={appealButtonDisabled}
                        >
                          {appealStatus.isPending
                            ? t('gameFlow.appealPending')
                            : t('gameFlow.appealButton')}
                        </Button>
                      </div>
                    </div>
                  </div>
                ) : null}
              </Card>
            ) : null}

            {phase === 'finalPhase' && finalResults ? (
              <Card className="border border-emerald-500/40 bg-emerald-500/10 text-emerald-100">
                <h3 className="text-base font-semibold mb-3">
                  {t('gameFlow.finalResultsTitle')}
                </h3>
                <ScoreboardTable
                  scoreboard={finalResults.scoreboard}
                  title={t('gameFlow.scoreboardTitle')}
                  labels={scoreboardLabels}
                />
                {finalResults.titles.length > 0 ? (
                  <div className="mt-4 space-y-2">
                    <h4 className="text-sm font-semibold text-emerald-200 uppercase tracking-wide">
                      {t('gameFlow.titlesHeading')}
                    </h4>
                    <ul className="space-y-1 text-sm">
                      {finalResults.titles.map((entry, index) => {
                        const label = titles[entry.type] ?? entry.type;
                        const player = players.find(
                          (item) => item.id === entry.playerId,
                        );
                        return (
                          <li
                            key={`${entry.type}-${entry.playerId}-${index}`}
                            className="flex items-center justify-between gap-2"
                          >
                            <span className="text-emerald-100">{label}</span>
                            <span className="font-semibold text-emerald-200">
                              {player?.displayName ??
                                player?.nickname ??
                                entry.playerId}
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ) : null}
              </Card>
            ) : null}
          </div>

          <div className="space-y-4">
            <ScoreboardTable
              scoreboard={state.scoreboard}
              title={t('gameFlow.scoreboardTitle')}
              labels={scoreboardLabels}
            />
            {!isAppealPhase && appealPanelNode ? appealPanelNode : null}
            {appealHistory.length > 0 ? (
              <AppealHistoryList
                history={appealHistory}
                players={players}
                t={t}
              />
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
