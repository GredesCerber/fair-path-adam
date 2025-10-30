import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'next-i18next';
import type {
  GameState,
  PlayerState,
  Room,
  RoomTimelineEvent,
  RoundState,
  RoundVoteValue
} from '@fairpath/shared';
import { Button, Card } from '@fairpath/ui';
import { TimelinePanel } from './TimelinePanel';

type SubmitStatus = {
  isPending: boolean;
  error: string | null;
};

interface GameViewProps {
  room: Room;
  round: RoundState | null;
  game: GameState | null;
  players: PlayerState[];
  spectators: PlayerState[];
  self: PlayerState | null;
  timeline: RoomTimelineEvent[];
  timelineLoading: boolean;
  answerStatus: SubmitStatus;
  voteStatus: SubmitStatus & { answeringId?: string | null };
  onSubmitAnswer: (text: string) => Promise<void>;
  onSubmitVote: (answerId: string, value: RoundVoteValue) => Promise<void>;
  isHost: boolean;
  onEndRoom?: () => void;
  endStatus?: SubmitStatus;
  onDeleteRoom?: () => void;
  deletePending?: boolean;
  deleteDisabled?: boolean;
}

interface TimerSnapshot {
  startedAt: string;
  endsAt: string;
  remainingMs?: number;
}

const phaseTimerKey: Record<string, keyof Omit<NonNullable<RoundState['timers']>, 'version'>> = {
  COLLECTING: 'collect',
  SHOWCASE: 'showcase',
  VOTING: 'vote',
  BREAK: 'break'
};

function formatRemaining(ms: number, t: (key: string, options?: Record<string, unknown>) => string): string {
  if (ms <= 0) {
    return t('gameView.timerElapsed');
  }

  const totalSeconds = Math.ceil(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60)
    .toString()
    .padStart(2, '0');
  const seconds = (totalSeconds % 60)
    .toString()
    .padStart(2, '0');
  return `${minutes}:${seconds}`;
}

function useActiveTimer(round: RoundState | null): TimerSnapshot | null {
  const timer = useMemo(() => {
    if (!round) {
      return null;
    }

    const key = phaseTimerKey[round.phase];
    if (!key || !round.timers) {
      return null;
    }

    const snapshot = round.timers[key];
    if (!snapshot || typeof snapshot === 'number') {
      return null;
    }

    return snapshot;
  }, [round]);

  const [remaining, setRemaining] = useState(() => {
    if (!timer) {
      return 0;
    }
    return Math.max(0, new Date(timer.endsAt).getTime() - Date.now());
  });

  useEffect(() => {
    if (!timer) {
      setRemaining(0);
      return;
    }

    const update = () => {
      setRemaining(Math.max(0, new Date(timer.endsAt).getTime() - Date.now()));
    };

    update();
    const id = window.setInterval(update, 1000);
    return () => window.clearInterval(id);
  }, [timer]);

  if (!timer) {
    return null;
  }

  return {
    startedAt: timer.startedAt,
    endsAt: timer.endsAt,
    remainingMs: remaining
  };
}

function resolvePhaseLabel(round: RoundState | null, t: (key: string, options?: Record<string, unknown>) => string) {
  const phase = round?.phase ?? 'SETUP';
  return t(`gameView.phases.${phase}`, { defaultValue: phase });
}

function resolveRoomStatusLabel(room: Room, t: (key: string, options?: Record<string, unknown>) => string) {
  return t(`gameView.roomStatus.${room.status}`, { defaultValue: room.status });
}

function resolveAnswerLabel(
  round: RoundState | null,
  index: number,
  playerId: string,
  selfId: string | null,
  t: (key: string, options?: Record<string, unknown>) => string
) {
  if (!round) {
    return t('gameView.answers.anonymous', { index: index + 1 });
  }

  const participant = round.participants.find((item) => item.playerId === playerId);
  const shouldReveal =
    round.phase === 'SCORING' ||
    round.phase === 'COMPLETE' ||
    round.settings.revealAuthorsOnShowcase;

  if (participant && shouldReveal) {
    return participant.displayName;
  }

  if (participant && participant.playerId === selfId) {
    return t('gameView.answers.you');
  }

  return t('gameView.answers.anonymous', { index: index + 1 });
}

const voteOptions: Array<{ value: RoundVoteValue; intent: 'primary' | 'secondary' | 'ghost'; color: string }> = [
  { value: 'APPROVE', intent: 'primary', color: 'text-emerald-400' },
  { value: 'NEUTRAL', intent: 'secondary', color: 'text-slate-400' },
  { value: 'REJECT', intent: 'ghost', color: 'text-rose-400' }
];

export const GameView = ({
  room,
  round,
  game,
  players,
  spectators,
  self,
  timeline,
  timelineLoading,
  answerStatus,
  voteStatus,
  onSubmitAnswer,
  onSubmitVote,
  isHost,
  onEndRoom,
  endStatus,
  onDeleteRoom,
  deletePending,
  deleteDisabled
}: GameViewProps) => {
  const { t } = useTranslation('common');

  const phaseLabel = resolvePhaseLabel(round, t);
  const statusLabel = resolveRoomStatusLabel(room, t);
  const timerSnapshot = useActiveTimer(round);
  const hostEndPending = Boolean(endStatus?.isPending);

  const [answerDraft, setAnswerDraft] = useState('');
  const existingAnswer = useMemo(() => {
    if (!round || !self) {
      return null;
    }
    return round.answers.find((answer) => answer.authorId === self.id) ?? null;
  }, [round, self]);

  useEffect(() => {
    if (!existingAnswer) {
      setAnswerDraft('');
      return;
    }
    setAnswerDraft(existingAnswer.text);
  }, [existingAnswer?.text]);

  const canSubmitAnswer = Boolean(
    round &&
      round.phase === 'COLLECTING' &&
      self &&
      !answerStatus.isPending &&
      answerDraft.trim().length > 0
  );

  const currentVote = useMemo(() => {
    if (!round || !self) {
      return null;
    }
    return round.votes.find((vote) => vote.voterId === self.id) ?? null;
  }, [round, self]);

  const hasSubmittedVote = Boolean(currentVote);

  const handleAnswerSubmit = async () => {
    if (!canSubmitAnswer) {
      return;
    }
    await onSubmitAnswer(answerDraft.trim());
  };

  const handleVote = async (answerId: string, value: RoundVoteValue) => {
    if (!round || round.phase !== 'VOTING' || !self || voteStatus.isPending) {
      return;
    }
    const existing = round.votes.find((vote) => vote.voterId === self.id && vote.answerId === answerId);
    if (existing && existing.value === value) {
      return;
    }
    await onSubmitVote(answerId, value);
  };

  const roundPhase = round?.phase ?? 'SETUP';
  const answers = round?.answers ?? [];
  const showVoting = roundPhase === 'VOTING' && self != null;
  const voteTargetIds = round?.answers.filter((answer) => answer.authorId !== self?.id).map((answer) => answer.id) ?? [];
  const roundPhaseLabel = t(`gameView.phaseDescriptions.${roundPhase}`, { defaultValue: roundPhase });

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-3 text-slate-100 md:flex-row md:items-start md:justify-between">
        <div className="space-y-2">
          <h1 className="text-2xl font-semibold">{room.name ?? t('gameView.defaultRoomTitle')}</h1>
          <div className="flex flex-wrap items-center gap-3 text-sm text-slate-300">
            <span>
              {t('gameView.roomCode', { code: room.code })}
            </span>
            <span className="hidden text-slate-600 md:inline">•</span>
            <span>{t('gameView.statusLabel', { status: statusLabel })}</span>
            {round ? (
              <span className="hidden text-slate-600 md:inline">•</span>
            ) : null}
            {round ? (
              <span>{t('gameView.phaseLabel', { phase: phaseLabel })}</span>
            ) : null}
          </div>
        </div>

        {isHost && (onEndRoom || onDeleteRoom) ? (
          <div className="flex flex-col items-stretch gap-2 md:items-end">
            <div className="flex flex-wrap justify-end gap-2">
              {onEndRoom ? (
                <Button
                  variant="secondary"
                  className="text-xs"
                  disabled={hostEndPending}
                  onClick={() => onEndRoom()}
                >
                  {hostEndPending ? t('rooms.actions.ending') : t('rooms.actions.end')}
                </Button>
              ) : null}
              {onDeleteRoom ? (
                <Button
                  variant="ghost"
                  className="border border-rose-600 text-xs text-rose-300 hover:bg-rose-500/10"
                  disabled={Boolean(deletePending) || Boolean(deleteDisabled)}
                  onClick={onDeleteRoom}
                >
                  {deletePending ? t('rooms.actions.deleting') : t('rooms.actions.delete')}
                </Button>
              ) : null}
            </div>
          </div>
        ) : null}
      </header>

      <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
        <div className="space-y-6">
          <Card className="space-y-4">
            <div className="flex flex-col gap-2">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm uppercase tracking-wide text-slate-400">{t('gameView.phaseHeading')}</p>
                  <h2 className="text-lg font-semibold text-slate-100">{phaseLabel}</h2>
                </div>
                {timerSnapshot ? (
                  <div className="rounded-md border border-slate-700 bg-slate-900/80 px-3 py-2 text-right text-xs">
                    <p className="text-slate-400">{t('gameView.timerTitle')}</p>
                    <p className="font-semibold text-emerald-400">
                      {formatRemaining(timerSnapshot.remainingMs ?? 0, t)}
                    </p>
                  </div>
                ) : (
                  <div className="rounded-md border border-slate-800 bg-slate-900/70 px-3 py-2 text-xs text-slate-500">
                    {t('gameView.timerInactive')}
                  </div>
                )}
              </div>
              <p className="text-sm text-slate-300">{roundPhaseLabel}</p>
            </div>

            <section className="space-y-3">
              <div className="space-y-2">
                <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-400">
                  {t('gameView.scenario.title')}
                </h3>
                {round?.scenario ? (
                  <div className="space-y-2 text-sm text-slate-200">
                    <p className="text-base font-medium text-slate-100">{round.scenario.title}</p>
                    <p className="text-slate-300">{round.scenario.prompt}</p>
                    <div className="flex flex-wrap gap-2 text-xs text-slate-400">
                      <span className="rounded bg-slate-800/60 px-2 py-1 uppercase tracking-wide">
                        {t('gameView.scenario.category', { category: round.scenario.category })}
                      </span>
                      <span className="rounded bg-slate-800/60 px-2 py-1 uppercase tracking-wide">
                        {t('gameView.scenario.difficulty', { difficulty: round.scenario.difficulty })}
                      </span>
                    </div>
                  </div>
                ) : (
                  <p className="text-sm text-slate-500">{t('gameView.scenario.empty')}</p>
                )}
              </div>

              {roundPhase === 'COLLECTING' && self ? (
                <div className="space-y-2">
                  <h4 className="text-sm font-semibold text-slate-200">
                    {existingAnswer ? t('gameView.answer.updateTitle') : t('gameView.answer.title')}
                  </h4>
                  <textarea
                    value={answerDraft}
                    onChange={(event) => setAnswerDraft(event.target.value)}
                    placeholder={t('gameView.answer.placeholder')}
                    className="min-h-[120px] w-full rounded-md border border-slate-700 bg-slate-900/80 p-3 text-sm text-slate-50 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                  />
                  {answerStatus.error ? (
                    <p className="text-sm text-rose-400">{answerStatus.error}</p>
                  ) : null}
                  <div className="flex items-center gap-3">
                    <Button disabled={!canSubmitAnswer} onClick={handleAnswerSubmit}>
                      {existingAnswer ? t('gameView.answer.updateButton') : t('gameView.answer.submitButton')}
                    </Button>
                    {existingAnswer ? (
                      <span className="text-xs text-emerald-300">{t('gameView.answer.saved')}</span>
                    ) : null}
                  </div>
                </div>
              ) : null}
            </section>
          </Card>

          <Card className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-400">
                {t('gameView.answers.title')}
              </h3>
              {showVoting ? (
                <span className="text-xs text-slate-400">
                  {hasSubmittedVote ? t('gameView.voting.submitted') : t('gameView.voting.pending')}
                </span>
              ) : null}
            </div>

            {answers.length === 0 ? (
              <p className="text-sm text-slate-500">{t('gameView.answers.empty')}</p>
            ) : (
              <ul className="space-y-3">
                {answers.map((answer, index) => {
                  const authorLabel = resolveAnswerLabel(round, index, answer.authorId, self?.id ?? null, t);
                  const isSelfAnswer = answer.authorId === self?.id;
                  const isVoteTarget = voteTargetIds.includes(answer.id);
                  const activeVote = currentVote && currentVote.answerId === answer.id ? currentVote.value ?? 'NEUTRAL' : null;

                  return (
                    <li
                      key={answer.id}
                      className="rounded-md border border-slate-800 bg-slate-900/70 p-4 text-sm text-slate-200"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-slate-100">{authorLabel}</span>
                          {isSelfAnswer ? (
                            <span className="rounded bg-emerald-500/10 px-2 py-1 text-xs font-medium uppercase text-emerald-300">
                              {t('gameView.answers.youBadge')}
                            </span>
                          ) : null}
                          {answer.autoGenerated ? (
                            <span className="rounded bg-amber-500/10 px-2 py-1 text-xs font-medium uppercase text-amber-300">
                              {t('gameView.answers.autoBadge')}
                            </span>
                          ) : null}
                        </div>
                        <span className="text-xs text-slate-500">
                          {new Date(answer.updatedAt ?? answer.createdAt).toLocaleTimeString(undefined, {
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </span>
                      </div>
                      <p className="mt-2 whitespace-pre-line text-slate-200">{answer.text}</p>

                      {showVoting && isVoteTarget ? (
                        <div className="mt-3 flex flex-wrap gap-2">
                          {voteOptions.map((option) => (
                            <Button
                              key={option.value}
                              variant={option.intent}
                              disabled={voteStatus.isPending}
                              className={`text-xs ${
                                activeVote === option.value ? option.color : 'text-slate-200'
                              }`}
                              onClick={() => void handleVote(answer.id, option.value)}
                            >
                              {t(`gameView.voting.actions.${option.value.toLowerCase()}`)}
                            </Button>
                          ))}
                          {voteStatus.error && voteStatus.answeringId === answer.id ? (
                            <p className="text-xs text-rose-400">{voteStatus.error}</p>
                          ) : null}
                        </div>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>

          <TimelinePanel events={timeline} loading={timelineLoading} />
        </div>

        <aside className="space-y-6">
          <Card className="space-y-3">
            <header className="flex items-center justify-between">
              <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-400">
                {t('gameView.players.title')}
              </h3>
              <span className="text-xs text-slate-500">{players.length}</span>
            </header>
            <ul className="space-y-2 text-sm text-slate-200">
              {players.map((player) => (
                <li
                  key={player.id}
                  className="flex items-center justify-between rounded-md border border-slate-800 bg-slate-900/70 px-3 py-2"
                >
                  <div className="flex flex-col">
                    <span className="font-medium text-slate-100">{player.displayName}</span>
                    <span className="text-xs text-slate-500">
                      {t(`gameView.players.status.${player.status.toLowerCase()}`, {
                        defaultValue: player.status
                      })}
                    </span>
                  </div>
                  <div className="text-right text-xs text-slate-400">
                    <div>{t('gameView.scoreboard.honesty', { value: player.honestyPoints })}</div>
                    <div>
                      {t('gameView.scoreboard.responsibility', {
                        value: player.responsibilityPoints ?? 0
                      })}
                    </div>
                    <div>{t('gameView.scoreboard.reputation', { value: player.reputationPoints })}</div>
                  </div>
                </li>
              ))}
            </ul>
          </Card>

          <Card className="space-y-3">
            <header className="flex items-center justify-between">
              <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-400">
                {t('gameView.players.spectators')}
              </h3>
              <span className="text-xs text-slate-500">{spectators.length}</span>
            </header>
            {spectators.length === 0 ? (
              <p className="text-sm text-slate-500">{t('gameView.players.noSpectators')}</p>
            ) : (
              <ul className="space-y-2 text-sm text-slate-200">
                {spectators.map((spectator) => (
                  <li
                    key={spectator.id}
                    className="flex items-center justify-between rounded-md border border-slate-800 bg-slate-900/70 px-3 py-2"
                  >
                    <span className="font-medium text-slate-100">{spectator.displayName}</span>
                    <span className="text-xs text-slate-500">@{spectator.nickname ?? spectator.id.slice(0, 5)}</span>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          {game ? (
            <Card className="space-y-3">
              <header>
                <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-400">
                  {t('gameView.turn.title')}
                </h3>
              </header>
              <div className="space-y-2 text-sm text-slate-200">
                <p>
                  {t('gameView.turn.current', {
                    player:
                      players.find((player) => player.id === game.turn.order[game.turn.index])?.displayName ??
                      game.turn.order[game.turn.index]
                  })}
                </p>
                <p>
                  {t('gameView.turn.round', {
                    round: game.turn.round + 1
                  })}
                </p>
              </div>
            </Card>
          ) : null}
        </aside>
      </div>
    </div>
  );
};

export default GameView;
