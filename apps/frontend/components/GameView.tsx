import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'next-i18next';
import type {
  GameState,
  PlayerState,
  Room,
  RoomTimelineEvent,
  RoundAssignmentsPayload,
  RoundAssignmentDetails,
  RoundAppeal,
  RoundState,
  RoundVoteAllocations,
  RoundVoteValue,
} from '@fairpath/shared';
import { Button, Card } from '@fairpath/ui';
import { TimelinePanel } from './TimelinePanel';

type SubmitStatus = {
  isPending: boolean;
  error: string | null;
};

type AppealStatus = SubmitStatus & {
  answerId?: string | null;
  appealId?: string | null;
};

interface GameViewProps {
  room: Room;
  round: RoundState | null;
  assignments: RoundAssignmentsPayload | null;
  game: GameState | null;
  players: PlayerState[];
  spectators: PlayerState[];
  self: PlayerState | null;
  timeline: RoomTimelineEvent[];
  timelineLoading: boolean;
  answerStatus: SubmitStatus;
  voteStatus: SubmitStatus & { answeringId?: string | null };
  appealStatus?: AppealStatus;
  onSubmitAnswer: (text: string) => Promise<void>;
  onSubmitVote: (
    answerId: string,
    value: RoundVoteValue,
    weight: number,
    allocations: RoundVoteAllocations,
  ) => Promise<boolean>;
  onSubmitAppeal?: (
    answerId: string,
    reason?: string | null,
  ) => Promise<boolean>;
  onResolveAppeal?: (
    appealId: string,
    status: Exclude<RoundAppeal['status'], 'PENDING'>,
    answerId: string,
    notes?: string | null,
  ) => Promise<boolean>;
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

const phaseTimerKey: Record<
  string,
  keyof Omit<NonNullable<RoundState['timers']>, 'version'>
> = {
  COLLECTING: 'collect',
  REVIEW: 'review',
  BREAK: 'break',
};

function formatRemaining(
  ms: number,
  t: (key: string, options?: Record<string, unknown>) => string,
): string {
  if (ms <= 0) {
    return t('gameView.timerElapsed');
  }

  const totalSeconds = Math.ceil(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60)
    .toString()
    .padStart(2, '0');
  const seconds = (totalSeconds % 60).toString().padStart(2, '0');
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
    remainingMs: remaining,
  };
}

function resolvePhaseLabel(
  round: RoundState | null,
  t: (key: string, options?: Record<string, unknown>) => string,
) {
  const phase = round?.phase ?? 'SETUP';
  return t(`gameView.phases.${phase}`, { defaultValue: phase });
}

function resolveRoomStatusLabel(
  room: Room,
  t: (key: string, options?: Record<string, unknown>) => string,
) {
  return t(`gameView.roomStatus.${room.status}`, { defaultValue: room.status });
}

function resolveAnswerLabel(
  round: RoundState | null,
  index: number,
  playerId: string,
  selfId: string | null,
  t: (key: string, options?: Record<string, unknown>) => string,
) {
  if (!round) {
    return t('gameView.answers.anonymous', { index: index + 1 });
  }

  const participant = round.participants.find(
    (item) => item.playerId === playerId,
  );
  const shouldReveal =
    round.phase === 'SCORING' ||
    round.phase === 'COMPLETE' ||
    round.settings.revealAuthorsOnReview;

  if (participant && shouldReveal) {
    return participant.displayName;
  }

  if (participant && participant.playerId === selfId) {
    return t('gameView.answers.you');
  }

  return t('gameView.answers.anonymous', { index: index + 1 });
}

const REVIEW_PHASES: RoundState['phase'][] = ['REVIEW', 'SCORING', 'COMPLETE'];

const APPEAL_STATUS_STYLES: Record<RoundAppeal['status'], string> = {
  PENDING: 'text-sky-300',
  RESOLVED: 'text-emerald-300',
  REJECTED: 'text-rose-300',
};

const APPEAL_BADGE_BG: Record<RoundAppeal['status'], string> = {
  PENDING: 'bg-sky-500/10 border-sky-500/40',
  RESOLVED: 'bg-emerald-500/10 border-emerald-500/30',
  REJECTED: 'bg-rose-500/10 border-rose-500/30',
};

export const GameView = ({
  room,
  round,
  assignments,
  game,
  players,
  spectators,
  self,
  timeline,
  timelineLoading,
  answerStatus,
  voteStatus,
  appealStatus,
  onSubmitAnswer,
  onSubmitVote,
  onSubmitAppeal,
  onResolveAppeal,
  isHost,
  onEndRoom,
  endStatus,
  onDeleteRoom,
  deletePending,
  deleteDisabled,
}: GameViewProps) => {
<<<<<<< HEAD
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
	}, [existingAnswer]);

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
	const roundPhase = round?.phase ?? 'SETUP';
	const resolvedAppealStatus: AppealStatus = appealStatus ?? {
		isPending: false,
		error: null,
		answerId: null,
		appealId: null
	};
	const roundAppeals = round?.appeals ?? null;
	const appealsByAnswer = useMemo(() => {
		const appeals = roundAppeals ?? [];
		const mapping = new Map<string, RoundAppeal[]>();
		for (const appeal of appeals) {
			const list = mapping.get(appeal.answerId) ?? [];
			list.push(appeal);
			mapping.set(appeal.answerId, list);
		}
		return mapping;
	}, [roundAppeals]);

	const handleAppealRequest = useCallback(
		(answerId: string) => {
			if (!onSubmitAppeal) {
				return;
			}
			let reason: string | null | undefined = null;
			if (typeof window !== 'undefined') {
				const input = window.prompt(t('gameView.appeals.prompt'));
				if (input === null) {
					return;
				}
				const trimmed = input.trim();
				reason = trimmed.length > 0 ? trimmed : null;
			}
			void onSubmitAppeal(answerId, reason ?? undefined);
		},
		[onSubmitAppeal, t]
	);

	const handleAppealModeration = useCallback(
		(appeal: RoundAppeal, status: Exclude<RoundAppeal['status'], 'PENDING'>) => {
			if (!onResolveAppeal) {
				return;
			}
			let notes: string | null | undefined = null;
			if (typeof window !== 'undefined') {
				const promptKey = status === 'RESOLVED' ? 'gameView.appeals.resolvePrompt' : 'gameView.appeals.rejectPrompt';
				const input = window.prompt(t(promptKey));
				if (input === null) {
					return;
				}
				const trimmed = input.trim();
				notes = trimmed.length > 0 ? trimmed : null;
			}
			void onResolveAppeal(appeal.id, status, appeal.answerId, notes ?? undefined);
		},
		[onResolveAppeal, t]
	);
	const answers = useMemo(() => round?.answers ?? [], [round?.answers]);

	const assignmentMap = useMemo<RoundAssignmentsPayload['assignments'] | null>(() => {
		if (assignments?.assignments) {
			return assignments.assignments;
		}
		if (round?.metadata?.assignments) {
			return round.metadata.assignments as RoundAssignmentsPayload['assignments'];
		}
		return null;
	}, [assignments, round]);

	const selfAssignment = self && assignmentMap ? assignmentMap[self.id] : undefined;
	const targetPlayerId = selfAssignment?.targetPlayerId ?? null;

	const targetAssignment = useMemo<RoundAssignmentDetails | null>(() => {
		if (!assignmentMap || !targetPlayerId) {
			return null;
		}
		return assignmentMap[targetPlayerId] ?? null;
	}, [assignmentMap, targetPlayerId]);

	const isReviewStage = REVIEW_PHASES.includes(roundPhase);
	const assignmentMode: 'target' | 'self' | 'none' = isReviewStage && selfAssignment
		? 'target'
		: selfAssignment
			? 'self'
			: 'none';

	const scoringAssignment: RoundAssignmentDetails | null = selfAssignment ?? null;
	const displayAssignment: RoundAssignmentDetails | null = assignmentMode === 'target'
		? targetAssignment ?? scoringAssignment ?? null
		: scoringAssignment;

	const scoringConfig = round?.settings?.scoring ?? null;

	const impactBadges = useMemo(() => {
		const rawImpact = scoringAssignment?.impact;
		
		const normalized = rawImpact
			? {
				honesty: Math.max(0, rawImpact.honesty ?? 0),
				fairness: Math.max(0, rawImpact.fairness ?? 0),
				responsibility: Math.max(0, rawImpact.responsibility ?? 0)
			}
			: null;

		const fallbackImpact = normalized && (normalized.honesty + normalized.fairness + normalized.responsibility > 0)
			? normalized
			: scoringConfig?.virtueWeights
				? {
					honesty: Math.max(0, scoringConfig.virtueWeights.honesty ?? 0),
					fairness: Math.max(0, scoringConfig.virtueWeights.fairness ?? 0),
					responsibility: Math.max(0, scoringConfig.virtueWeights.responsibility ?? 0)
				}
				: null;

		if (!fallbackImpact) {
			return [] as Array<{ key: keyof RoundAssignmentDetails['impact']; value: number }>;
		}

		const metrics = (['honesty', 'fairness', 'responsibility'] as Array<keyof RoundAssignmentDetails['impact']>)
			.map((key) => ({ key, value: fallbackImpact[key] ?? 0 }))
			.filter((item) => item.value > 0)
			.sort((a, b) => b.value - a.value)
			.slice(0, 2);

		return metrics;
	}, [scoringAssignment, scoringConfig]);

	const impactLimits = useMemo(() => {
		const map: Record<string, number> = {};
		for (const badge of impactBadges) {
			map[badge.key] = badge.value;
		}
		return map;
	}, [impactBadges]);

	const sliderCapacity = useMemo(() => {
		if (impactBadges.length === 0) {
			return 0;
		}
		return impactBadges.reduce((sum, badge) => sum + Math.max(0, badge.value ?? 0), 0);
	}, [impactBadges]);

	const baseMaxScore = scoringAssignment?.maxScore ?? scoringConfig?.voteWeights.approve ?? 3;
	const maxScore = Math.max(1, baseMaxScore, sliderCapacity);
	const allowNegative = scoringConfig?.allowNegativeScores ?? true;
	const minScore = allowNegative ? -maxScore : 0;

	const clampPoints = (value: number) => Math.max(minScore, Math.min(maxScore, value));

	const clampVirtueValue = useCallback(
		(value: number, key: string) => {
			const limit = impactLimits[key] ?? 0;
			if (limit === 0) {
				return 0;
			}
			const minLimit = allowNegative ? -limit : 0;
			const maxLimit = limit;
			const rounded = Number.isFinite(value) ? Math.round(value) : 0;
			return Math.max(minLimit, Math.min(maxLimit, rounded));
		},
		[allowNegative, impactLimits]
	);

	const serverAllocations = useMemo<Record<string, number> | null>(() => {
		if (!currentVote?.allocations) {
			return null;
		}
		const next: Record<string, number> = {};
		for (const badge of impactBadges) {
			const value = currentVote.allocations?.[badge.key] ?? 0;
			next[badge.key] = clampVirtueValue(value, badge.key);
		}
		return next;
	}, [currentVote?.allocations, impactBadges, clampVirtueValue]);

	const targetParticipant = targetPlayerId
		? round?.participants.find((participant) => participant.playerId === targetPlayerId)
		: undefined;

	const targetAnswer = useMemo(() => {
		if (!targetPlayerId) {
			return null;
		}
		return answers.find((answer) => answer.authorId === targetPlayerId) ?? null;
	}, [answers, targetPlayerId]);

	const [virtueVotes, setVirtueVotes] = useState<Record<string, number>>(() => {
		const initial: Record<string, number> = {};
		for (const badge of impactBadges) {
			initial[badge.key] = 0;
		}
		return initial;
	});

	const pendingAllocationsRef = useRef<{ answerId: string; values: RoundVoteAllocations } | null>(null);
	const lastTargetAnswerIdRef = useRef<string | null>(null);
	const activeRoundId = round?.roundId ?? null;

	useEffect(() => {
		pendingAllocationsRef.current = null;
		lastTargetAnswerIdRef.current = null;
	}, [activeRoundId]);

	useEffect(() => {
		setVirtueVotes((prev) => {
			if (impactBadges.length === 0) {
				return {};
			}
			const next: Record<string, number> = {};
			let changed = impactBadges.length !== Object.keys(prev).length;
			for (const badge of impactBadges) {
				const previous = prev[badge.key] ?? 0;
				const clamped = clampVirtueValue(previous, badge.key);
				next[badge.key] = clamped;
				if (!changed && clamped !== previous) {
					changed = true;
				}
			}
			return changed ? next : prev;
		});
	}, [impactBadges, clampVirtueValue]);

	useEffect(() => {
		if (impactBadges.length === 0) {
			setVirtueVotes({});
			pendingAllocationsRef.current = null;
			lastTargetAnswerIdRef.current = null;
			return;
		}

		const zeroState = impactBadges.reduce<Record<string, number>>((accumulator, badge) => {
			accumulator[badge.key] = 0;
			return accumulator;
		}, {});

		const targetAnswerId = targetAnswer?.id ?? null;
		const previousTargetId = lastTargetAnswerIdRef.current;
		const targetChanged = targetAnswerId !== null && targetAnswerId !== previousTargetId;
		const awaitingServer = targetAnswerId !== null && pendingAllocationsRef.current?.answerId === targetAnswerId;

		if (!targetAnswer || !currentVote || currentVote.answerId !== targetAnswerId) {
			setVirtueVotes((prev) => {
				const hasAdjustments = impactBadges.some((badge) => (prev[badge.key] ?? 0) !== 0);
				if (!targetChanged && hasAdjustments && (awaitingServer || voteStatus.isPending || Boolean(voteStatus.error))) {
					return prev;
				}
				const changed = hasAdjustments || Object.keys(prev).length !== impactBadges.length;
				return changed ? zeroState : prev;
			});

			if (!awaitingServer) {
				pendingAllocationsRef.current = null;
			}
			lastTargetAnswerIdRef.current = targetAnswerId;
			return;
		}

		if (serverAllocations) {
			setVirtueVotes((prev) => {
				let changed = Object.keys(prev).length !== impactBadges.length;
				const next: Record<string, number> = {};
				for (const badge of impactBadges) {
					const value = serverAllocations[badge.key] ?? 0;
					next[badge.key] = value;
					if (!changed && (prev[badge.key] ?? 0) !== value) {
						changed = true;
					}
				}
				return changed ? next : prev;
			});
			pendingAllocationsRef.current = null;
			lastTargetAnswerIdRef.current = targetAnswerId;
			return;
		}

		if (currentVote.value === 'NEUTRAL') {
			setVirtueVotes((prev) => {
				const hasAdjustments = impactBadges.some((badge) => (prev[badge.key] ?? 0) !== 0);
				const changed = hasAdjustments || Object.keys(prev).length !== impactBadges.length;
				return changed ? zeroState : prev;
			});
			pendingAllocationsRef.current = null;
			lastTargetAnswerIdRef.current = targetAnswerId;
			return;
		}

		const sign = currentVote.value === 'REJECT' ? -1 : 1;
		let remaining = currentVote.weight;
		const distributed = impactBadges.reduce<Record<string, number>>((accumulator, badge) => {
			if (remaining <= 0) {
				accumulator[badge.key] = 0;
				return accumulator;
			}
			const take = Math.min(badge.value, remaining);
			accumulator[badge.key] = clampVirtueValue(take * sign, badge.key);
			remaining -= take;
			return accumulator;
		}, { ...zeroState });

		setVirtueVotes((prev) => {
			const changed =
				impactBadges.some((badge) => (prev[badge.key] ?? 0) !== (distributed[badge.key] ?? 0)) ||
				Object.keys(prev).length !== impactBadges.length;
			return changed ? distributed : prev;
		});
		pendingAllocationsRef.current = null;
		lastTargetAnswerIdRef.current = targetAnswerId;
	}, [currentVote, targetAnswer, impactBadges, clampVirtueValue, serverAllocations, voteStatus.error, voteStatus.isPending]);

	const voteTotals = useMemo(() => {
		if (impactBadges.length === 0) {
			return 0;
		}
		return impactBadges.reduce((sum, badge) => sum + (virtueVotes[badge.key] ?? 0), 0);
	}, [impactBadges, virtueVotes]);

	const formattedVoteTotal = voteTotals > 0 ? `+${voteTotals}` : voteTotals;

	const hasAdjustments = useMemo(() => {
		return impactBadges.some((badge) => (virtueVotes[badge.key] ?? 0) !== 0);
	}, [impactBadges, virtueVotes]);

	const handleAnswerSubmit = async () => {
		if (!canSubmitAnswer) {
			return;
		}
		await onSubmitAnswer(answerDraft.trim());
	};

	const resetVirtueVotes = () => {
		const reset = impactBadges.reduce<Record<string, number>>((accumulator, badge) => {
			accumulator[badge.key] = 0;
			return accumulator;
		}, {});
		setVirtueVotes(reset);
	};

	const updateVirtueValue = (key: string, nextValue: number) => {
		if (!(key in impactLimits)) {
			return;
		}
		setVirtueVotes((prev) => {
			const clampedValue = clampVirtueValue(nextValue, key);
			const previous = prev[key] ?? 0;
			if (previous === clampedValue) {
				return prev;
			}
			return {
				...prev,
				[key]: clampedValue
			};
		});
	};

	const handleSubmitVoteLocal = async () => { 
		if (!round || round.phase !== 'REVIEW' || !self || !targetAnswer || voteStatus.isPending) {
			return;
		}

		const clamped = clampPoints(voteTotals);
		let value: RoundVoteValue;
		let weight: number;

		if (clamped > 0) {
			value = 'APPROVE';
			weight = clamped;
		} else if (clamped < 0) {
			value = 'REJECT';
			weight = Math.abs(clamped);
		} else {
			value = 'NEUTRAL';
			weight = 0;
		}

		const allocationsPayload: RoundVoteAllocations = {};
		for (const badge of impactBadges) {
			allocationsPayload[badge.key] = virtueVotes[badge.key] ?? 0;
		}

		pendingAllocationsRef.current = {
			answerId: targetAnswer.id,
			values: { ...allocationsPayload }
		};

		const success = await onSubmitVote(targetAnswer.id, value, weight, allocationsPayload);

		const pending = pendingAllocationsRef.current;
		if (!success && pending && pending.answerId === targetAnswer.id) {
			const stored = pending.values;
			setVirtueVotes((prev) => {
				let changed = Object.keys(prev).length !== impactBadges.length;
				const next: Record<string, number> = {};
				for (const badge of impactBadges) {
					const storedValue = stored[badge.key] ?? 0;
					next[badge.key] = storedValue;
					if (!changed && (prev[badge.key] ?? 0) !== storedValue) {
						changed = true;
					}
				}
				return changed ? next : prev;
			});
		}
	};

	const roundPhaseLabel = t(`gameView.phaseDescriptions.${roundPhase}`, { defaultValue: roundPhase });
	const showingTargetAssignment = assignmentMode === 'target';
	const assignmentReady = Boolean(displayAssignment);

	const assignmentHeading = showingTargetAssignment
		? targetParticipant
			? t('gameView.personalPrompt.reviewTitleNamed', { name: targetParticipant.displayName })
			: t('gameView.personalPrompt.reviewTitle')
		: t('gameView.personalPrompt.title');

	const scoreHintText = t(
		showingTargetAssignment ? 'gameView.personalPrompt.reviewScoreHint' : 'gameView.personalPrompt.scoreHint',
		{ max: maxScore }
	);

	const assignmentTargetHint = (() => {
		if (!selfAssignment) {
			return t('gameView.personalPrompt.targetUnknown');
		}
		if (showingTargetAssignment) {
			if (targetParticipant) {
				return targetAnswer
					? t('gameView.personalPrompt.reviewAnswered', { name: targetParticipant.displayName })
					: t('gameView.personalPrompt.reviewPending', { name: targetParticipant.displayName });
			}
			return targetAnswer
				? t('gameView.personalPrompt.reviewAnsweredAnonymous')
				: t('gameView.personalPrompt.reviewPendingAnonymous');
		}
		if (targetParticipant) {
			return targetAnswer
				? t('gameView.personalPrompt.targetLabel', { name: targetParticipant.displayName })
				: t('gameView.personalPrompt.targetPending', { name: targetParticipant.displayName });
		}
		return t('gameView.personalPrompt.targetUnknown');
	})();

	const assignmentPendingMessage = showingTargetAssignment
		? targetParticipant
			? t('gameView.personalPrompt.reviewPending', { name: targetParticipant.displayName })
			: t('gameView.personalPrompt.reviewPendingAnonymous')
		: t('gameView.personalPrompt.pending');

	const showVotingControls = roundPhase === 'REVIEW' && showingTargetAssignment;

	const answersToDisplay = useMemo(() => {
		if (showingTargetAssignment && targetAnswer) {
			return answers.filter((answer) => answer.id === targetAnswer.id);
		}
		return answers;
	}, [answers, showingTargetAssignment, targetAnswer]);

	const voteTargetIds = answersToDisplay
		.filter((answer) => answer.authorId !== self?.id)
		.map((answer) => answer.id);

	const voteErrorForTarget = targetAnswer && voteStatus.answeringId === targetAnswer.id ? voteStatus.error : null;

	const displayedRoundNumber = round?.roundNumber ?? (game ? game.turn.round : 1);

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
							{assignmentMode !== 'none' ? (
								<div className="space-y-3 rounded-md border border-slate-800 bg-slate-900/60 p-4">
									<div className="flex items-start justify-between gap-2">
										<h4 className="text-sm font-semibold uppercase tracking-wide text-slate-400">
											{assignmentHeading}
										</h4>
										{showingTargetAssignment ? (
											<span className="rounded bg-sky-500/10 px-2 py-1 text-[11px] font-semibold uppercase tracking-wide text-sky-300">
												{t('gameView.personalPrompt.reviewBadge')}
											</span>
										) : null}
									</div>

									{assignmentReady && displayAssignment ? (
										<>
											<p className="text-base font-medium text-slate-100">{displayAssignment.title}</p>
											<p className="text-sm text-slate-300">{displayAssignment.prompt}</p>
											<div className="flex flex-wrap gap-2 text-xs text-slate-400">
												<span className="rounded bg-slate-800/60 px-2 py-1 uppercase tracking-wide">
													{t('gameView.scenario.category', { category: displayAssignment.category })}
												</span>
												<span className="rounded bg-slate-800/60 px-2 py-1 uppercase tracking-wide">
													{t('gameView.scenario.difficulty', { difficulty: displayAssignment.difficulty })}
												</span>
											</div>
										</>
									) : (
										<p className="text-sm text-slate-400">{assignmentPendingMessage}</p>
									)}

									<div className="space-y-1 text-xs text-slate-400">
										{assignmentReady ? <p>{scoreHintText}</p> : null}
										<p>{assignmentTargetHint}</p>
									</div>

									{assignmentReady && displayAssignment?.guidance ? (
										<div className="rounded-md border border-emerald-500/20 bg-emerald-500/5 p-3">
											<p className="text-xs uppercase tracking-wide text-emerald-300">
												{t('gameView.personalPrompt.guidance')}
											</p>
											<p className="mt-1 text-sm text-slate-100">{displayAssignment.guidance}</p>
										</div>
									) : null}

									{assignmentReady && displayAssignment?.followUpQuestions && displayAssignment.followUpQuestions.length > 0 ? (
										<div className="rounded-md border border-slate-800 bg-slate-900/70 p-3">
											<p className="text-xs uppercase tracking-wide text-slate-400">
												{t('gameView.personalPrompt.followUps')}
											</p>
											<ul className="mt-1 list-disc space-y-1 pl-4 text-sm text-slate-300">
												{displayAssignment.followUpQuestions.map((question) => (
													<li key={question}>{question}</li>
												))}
											</ul>
										</div>
									) : null}

									{assignmentReady && impactBadges.length > 0 ? (
										<div className="rounded-md border border-slate-800 bg-slate-900/70 p-3">
											<p className="text-[10px] uppercase tracking-wide text-slate-400">
												{t('gameView.personalPrompt.impactHeading')}
											</p>
											<div className="mt-2 flex flex-wrap gap-2">
												{impactBadges.map((badge) => (
													<span
														key={`prompt-impact-${badge.key}`}
														className="rounded border border-emerald-500/30 bg-emerald-500/10 px-2 py-1 text-[11px] font-medium text-emerald-200"
													>
														{t('gameView.personalPrompt.impactBadge', {
															label: t(`gameView.personalPrompt.impact.${badge.key}`),
															value: badge.value
														})}
													</span>
												))}
											</div>
										</div>
									) : null}

									{showingTargetAssignment ? (
										<div className="space-y-3 rounded-md border border-slate-800 bg-slate-900/70 p-3">
											<div className="flex items-center justify-between text-xs uppercase tracking-wide text-slate-400">
												<span>{t('gameView.voting.pointsLabel', { value: formattedVoteTotal })}</span>
												<span className="text-slate-500 normal-case">{t('gameView.voting.pointsRange', { min: minScore, max: maxScore })}</span>
											</div>
											{impactBadges.length > 0 ? (
												<div className="space-y-4">
													{impactBadges.map((badge) => {
														const sliderValue = virtueVotes[badge.key] ?? 0;
														const sliderMin = allowNegative ? -badge.value : 0;
														const sliderMax = badge.value;
														return (
															<div key={`vote-slider-${badge.key}`} className="space-y-2">
																<div className="flex items-center justify-between text-xs text-slate-300">
																	<span className="font-medium">
																		{t(`gameView.personalPrompt.impact.${badge.key}`)}
																	</span>
																	<span className="font-semibold text-slate-100">
																		{sliderValue > 0 ? `+${sliderValue}` : sliderValue}
																	</span>
																</div>
																<input
																	type="range"
																	min={sliderMin}
																	max={sliderMax}
																	step={1}
																	value={sliderValue}
																	disabled={voteStatus.isPending}
																	onChange={(event) => updateVirtueValue(badge.key, Number(event.target.value))}
																	className="h-2 w-full appearance-none rounded bg-slate-800 accent-emerald-400"
																/>
																<div className="flex justify-between text-[10px] uppercase tracking-wide text-slate-500">
																	<span>{sliderMin}</span>
																	<span>0</span>
																	<span>{sliderMax}</span>
																</div>
															</div>
													);
												})}
												</div>
											) : (
												<p className="text-xs text-slate-500">{t('gameView.voting.noImpactMetrics')}</p>
											)}

											<div className="flex flex-wrap gap-2">
												<Button
													variant="ghost"
													disabled={voteStatus.isPending || !hasAdjustments}
													onClick={resetVirtueVotes}
												>
													{t('gameView.voting.actions.reset')}
												</Button>
												<Button
													disabled={voteStatus.isPending || !targetAnswer}
													onClick={() => void handleSubmitVoteLocal()}
												>
													{voteStatus.isPending
														? t('gameView.voting.pending')
														: t('gameView.voting.actions.send')}
												</Button>
											</div>

											{voteErrorForTarget ? (
												<p className="text-xs text-rose-400">{voteErrorForTarget}</p>
											) : null}
											{!targetAnswer ? (
												<p className="text-xs text-slate-500">
													{targetParticipant
														? t('gameView.voting.waitingForTarget', { name: targetParticipant.displayName })
														: t('gameView.voting.noAssignment')}
												</p>
											) : null}
										</div>
									) : null}
								</div>
							) : null}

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
							{showVotingControls ? (
								<span className="text-xs text-slate-400">
									{hasSubmittedVote ? t('gameView.voting.submitted') : t('gameView.voting.pending')}
								</span>
							) : null}
						</div>

						{answersToDisplay.length === 0 ? (
							<p className="text-sm text-slate-500">
								{roundPhase === 'COLLECTING'
									? t('gameView.answers.hiddenUntilReview')
									: targetParticipant
										? t('gameView.voting.waitingForTarget', { name: targetParticipant.displayName })
										: t('gameView.answers.empty')}
							</p>
						) : (
							<ul className="space-y-3">
								{answersToDisplay.map((answer, index) => {
									const authorLabel = resolveAnswerLabel(round, index, answer.authorId, self?.id ?? null, t);
									const isSelfAnswer = answer.authorId === self?.id;
									const isVoteTarget = voteTargetIds.includes(answer.id);
									const isAssignedTarget = showingTargetAssignment && targetAnswer?.id === answer.id;
									const answerTimestamp = new Date(answer.updatedAt ?? answer.createdAt).toLocaleTimeString(undefined, {
										hour: '2-digit',
										minute: '2-digit'
									});
									const answerAppeals = appealsByAnswer.get(answer.id) ?? [];
									const selfAppeal = self ? answerAppeals.find((appeal) => appeal.playerId === self.id) ?? null : null;
									const appealStatusForAnswer =
										resolvedAppealStatus.answerId === answer.id ? resolvedAppealStatus : null;
									const appealErrorForAnswer = appealStatusForAnswer?.error ?? null;
									const isAppealSubmitting = Boolean(appealStatusForAnswer?.isPending);
									const hasPendingSelfAppeal = selfAppeal?.status === 'PENDING';
									const isAppealPhase = roundPhase === 'SCORING' || roundPhase === 'COMPLETE';
									const showAppealAction = Boolean(
										onSubmitAppeal &&
										isSelfAnswer &&
										isAppealPhase &&
										!hasPendingSelfAppeal &&
										!isAppealSubmitting &&
										!selfAppeal
									);
									const showAppealSection =
										answerAppeals.length > 0 ||
										showAppealAction ||
										hasPendingSelfAppeal ||
										Boolean(appealErrorForAnswer) ||
										isAppealSubmitting;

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
													{isAssignedTarget ? (
														<span className="rounded bg-sky-500/10 px-2 py-1 text-xs font-medium uppercase text-sky-300">
															{t('gameView.answers.assignedTargetBadge')}
														</span>
													) : null}
												</div>
												<span className="text-xs text-slate-500">{answerTimestamp}</span>
											</div>
											<p className="mt-2 whitespace-pre-line text-slate-200">{answer.text}</p>

											{showVotingControls && isVoteTarget ? (
												<div className="mt-3 rounded-md border border-slate-800 bg-slate-900/60 p-3 text-xs text-slate-400">
													{t('gameView.voting.useSlidersHint')}
												</div>
											) : null}

											{showAppealSection ? (
												<div className="mt-3 space-y-2 rounded-md border border-slate-800 bg-slate-900/60 p-3">
													{answerAppeals.length > 0 ? (
														<div className="space-y-2">
															<p className="text-[10px] uppercase tracking-wide text-slate-400">
																{t('gameView.appeals.title')}
															</p>
															<ul className="space-y-2">
																{answerAppeals.map((appeal) => {
																	const statusLabel = t(
																		`gameView.appeals.status.${appeal.status.toLowerCase()}`,
																		{ defaultValue: appeal.status }
																	);
																	const textClass = APPEAL_STATUS_STYLES[appeal.status];
																	const badgeClass = APPEAL_BADGE_BG[appeal.status];
																	const hostActionError = resolvedAppealStatus.appealId === appeal.id ? resolvedAppealStatus.error : null;
																	const hostActionPending = Boolean(resolvedAppealStatus.isPending && resolvedAppealStatus.appealId === appeal.id);
																	const showHostControls = Boolean(isHost && onResolveAppeal && appeal.status === 'PENDING');
																	return (
																		<li
																			key={appeal.id}
																			className={`rounded-md border px-3 py-2 text-xs text-slate-200 ${badgeClass}`}
																		>
																			<div className={`font-semibold uppercase tracking-wide ${textClass}`}>
																				{statusLabel}
																			</div>
																			<div className="mt-1 text-[11px] text-slate-300">
																				{appeal.reason && appeal.reason.trim().length > 0
																					? appeal.reason
																					: t('gameView.appeals.noReason')}
																			</div>
																			{appeal.status !== 'PENDING' ? (
																				<div className="mt-2 space-y-1 text-[11px] text-slate-300">
																					<div>
																						{t('gameView.appeals.resolvedBy', {
																							name: appeal.resolvedByDisplayName ?? t('gameView.appeals.unknownModerator')
																						})}
																					</div>
																					<div>
																						{appeal.resolutionNotes && appeal.resolutionNotes.trim().length > 0
																							? appeal.resolutionNotes
																							: t('gameView.appeals.noNotes')}
																					</div>
																				</div>
																			) : null}
																			{showHostControls ? (
																				<div className="mt-2 flex flex-wrap gap-2">
																					<Button
																						variant="ghost"
																						className="text-xs"
																						disabled={hostActionPending}
																						onClick={() => handleAppealModeration(appeal, 'RESOLVED')}
																					>
																						{t('gameView.appeals.resolve')}
																					</Button>
																					<Button
																						variant="ghost"
																						className="text-xs text-rose-300 hover:text-rose-200"
																						disabled={hostActionPending}
																						onClick={() => handleAppealModeration(appeal, 'REJECTED')}
																					>
																						{t('gameView.appeals.reject')}
																					</Button>
																				</div>
																			) : null}
																			{hostActionPending ? (
																				<p className="mt-1 text-[11px] text-slate-400">
																					{t('gameView.appeals.resolving')}
																				</p>
																			) : null}
																			{hostActionError ? (
																				<p className="mt-1 text-[11px] text-rose-300">{hostActionError}</p>
																			) : null}
																		</li>
																	);
																})}
															</ul>
														</div>
													) : null}

													{appealErrorForAnswer ? (
														<p className="text-xs text-rose-400">{appealErrorForAnswer}</p>
													) : null}

													{hasPendingSelfAppeal ? (
														<p className="text-xs text-sky-300">{t('gameView.appeals.pendingSelf')}</p>
													) : null}

													{isAppealSubmitting && !hasPendingSelfAppeal ? (
														<p className="text-xs text-slate-400">{t('gameView.appeals.submitting')}</p>
													) : null}

													{showAppealAction ? (
														<Button
															variant="ghost"
															className="text-xs"
															disabled={Boolean(resolvedAppealStatus.isPending && resolvedAppealStatus.answerId === answer.id)}
															onClick={() => handleAppealRequest(answer.id)}
														>
															{t('gameView.appeals.request')}
														</Button>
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
										round: displayedRoundNumber
									})}
								</p>
							</div>
						</Card>
					) : null}
				</aside>
			</div>
		</div>
	);
=======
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
  }, [existingAnswer]);

  const canSubmitAnswer = Boolean(
    round &&
      round.phase === 'COLLECTING' &&
      self &&
      !answerStatus.isPending &&
      answerDraft.trim().length > 0,
  );

  const currentVote = useMemo(() => {
    if (!round || !self) {
      return null;
    }
    return round.votes.find((vote) => vote.voterId === self.id) ?? null;
  }, [round, self]);

  const hasSubmittedVote = Boolean(currentVote);
  const roundPhase = round?.phase ?? 'SETUP';
  const resolvedAppealStatus: AppealStatus = appealStatus ?? {
    isPending: false,
    error: null,
    answerId: null,
    appealId: null,
  };
  const roundAppeals = round?.appeals ?? [];
  const appealsByAnswer = useMemo(() => {
    const mapping = new Map<string, RoundAppeal[]>();
    for (const appeal of roundAppeals) {
      const list = mapping.get(appeal.answerId) ?? [];
      list.push(appeal);
      mapping.set(appeal.answerId, list);
    }
    return mapping;
  }, [roundAppeals]);

  const handleAppealRequest = useCallback(
    (answerId: string) => {
      if (!onSubmitAppeal) {
        return;
      }
      let reason: string | null | undefined = null;
      if (typeof window !== 'undefined') {
        const input = window.prompt(t('gameView.appeals.prompt'));
        if (input === null) {
          return;
        }
        const trimmed = input.trim();
        reason = trimmed.length > 0 ? trimmed : null;
      }
      void onSubmitAppeal(answerId, reason ?? undefined);
    },
    [onSubmitAppeal, t],
  );

  const handleAppealModeration = useCallback(
    (
      appeal: RoundAppeal,
      status: Exclude<RoundAppeal['status'], 'PENDING'>,
    ) => {
      if (!onResolveAppeal) {
        return;
      }
      let notes: string | null | undefined = null;
      if (typeof window !== 'undefined') {
        const promptKey =
          status === 'RESOLVED'
            ? 'gameView.appeals.resolvePrompt'
            : 'gameView.appeals.rejectPrompt';
        const input = window.prompt(t(promptKey));
        if (input === null) {
          return;
        }
        const trimmed = input.trim();
        notes = trimmed.length > 0 ? trimmed : null;
      }
      void onResolveAppeal(
        appeal.id,
        status,
        appeal.answerId,
        notes ?? undefined,
      );
    },
    [onResolveAppeal, t],
  );
  const answers = useMemo(() => round?.answers ?? [], [round?.answers]);

  const assignmentMap = useMemo<
    RoundAssignmentsPayload['assignments'] | null
  >(() => {
    if (assignments?.assignments) {
      return assignments.assignments;
    }
    if (round?.metadata?.assignments) {
      return round.metadata
        .assignments as RoundAssignmentsPayload['assignments'];
    }
    return null;
  }, [assignments, round]);

  const selfAssignment =
    self && assignmentMap ? assignmentMap[self.id] : undefined;
  const targetPlayerId = selfAssignment?.targetPlayerId ?? null;

  const targetAssignment = useMemo<RoundAssignmentDetails | null>(() => {
    if (!assignmentMap || !targetPlayerId) {
      return null;
    }
    return assignmentMap[targetPlayerId] ?? null;
  }, [assignmentMap, targetPlayerId]);

  const isReviewStage = REVIEW_PHASES.includes(roundPhase);
  const assignmentMode: 'target' | 'self' | 'none' =
    isReviewStage && selfAssignment
      ? 'target'
      : selfAssignment
        ? 'self'
        : 'none';

  const scoringAssignment: RoundAssignmentDetails | null =
    selfAssignment ?? null;
  const displayAssignment: RoundAssignmentDetails | null =
    assignmentMode === 'target'
      ? (targetAssignment ?? scoringAssignment ?? null)
      : scoringAssignment;

  const scoringConfig = round?.settings?.scoring ?? null;

  const impactBadges = useMemo(() => {
    const rawImpact = scoringAssignment?.impact;

    const normalized = rawImpact
      ? {
          honesty: Math.max(0, rawImpact.honesty ?? 0),
          fairness: Math.max(0, rawImpact.fairness ?? 0),
          responsibility: Math.max(0, rawImpact.responsibility ?? 0),
        }
      : null;

    const fallbackImpact =
      normalized &&
      normalized.honesty + normalized.fairness + normalized.responsibility > 0
        ? normalized
        : scoringConfig?.virtueWeights
          ? {
              honesty: Math.max(0, scoringConfig.virtueWeights.honesty ?? 0),
              fairness: Math.max(0, scoringConfig.virtueWeights.fairness ?? 0),
              responsibility: Math.max(
                0,
                scoringConfig.virtueWeights.responsibility ?? 0,
              ),
            }
          : null;

    if (!fallbackImpact) {
      return [] as Array<{
        key: keyof RoundAssignmentDetails['impact'];
        value: number;
      }>;
    }

    const metrics = (
      ['honesty', 'fairness', 'responsibility'] as Array<
        keyof RoundAssignmentDetails['impact']
      >
    )
      .map((key) => ({ key, value: fallbackImpact[key] ?? 0 }))
      .filter((item) => item.value > 0)
      .sort((a, b) => b.value - a.value)
      .slice(0, 2);

    return metrics;
  }, [scoringAssignment, scoringConfig]);

  const impactLimits = useMemo(() => {
    const map: Record<string, number> = {};
    for (const badge of impactBadges) {
      map[badge.key] = badge.value;
    }
    return map;
  }, [impactBadges]);

  const sliderCapacity = useMemo(() => {
    if (impactBadges.length === 0) {
      return 0;
    }
    return impactBadges.reduce(
      (sum, badge) => sum + Math.max(0, badge.value ?? 0),
      0,
    );
  }, [impactBadges]);

  const baseMaxScore =
    scoringAssignment?.maxScore ?? scoringConfig?.voteWeights.approve ?? 3;
  const maxScore = Math.max(1, baseMaxScore, sliderCapacity);
  const allowNegative = scoringConfig?.allowNegativeScores ?? true;
  const minScore = allowNegative ? -maxScore : 0;

  const clampPoints = (value: number) =>
    Math.max(minScore, Math.min(maxScore, value));

  const clampVirtueValue = useCallback(
    (value: number, key: string) => {
      const limit = impactLimits[key] ?? 0;
      if (limit === 0) {
        return 0;
      }
      const minLimit = allowNegative ? -limit : 0;
      const maxLimit = limit;
      const rounded = Number.isFinite(value) ? Math.round(value) : 0;
      return Math.max(minLimit, Math.min(maxLimit, rounded));
    },
    [allowNegative, impactLimits],
  );

  const serverAllocations = useMemo<Record<string, number> | null>(() => {
    if (!currentVote?.allocations) {
      return null;
    }
    const next: Record<string, number> = {};
    for (const badge of impactBadges) {
      const value = currentVote.allocations?.[badge.key] ?? 0;
      next[badge.key] = clampVirtueValue(value, badge.key);
    }
    return next;
  }, [currentVote?.allocations, impactBadges, clampVirtueValue]);

  const targetParticipant = targetPlayerId
    ? round?.participants.find(
        (participant) => participant.playerId === targetPlayerId,
      )
    : undefined;

  const targetAnswer = useMemo(() => {
    if (!targetPlayerId) {
      return null;
    }
    return answers.find((answer) => answer.authorId === targetPlayerId) ?? null;
  }, [answers, targetPlayerId]);

  const [virtueVotes, setVirtueVotes] = useState<Record<string, number>>(() => {
    const initial: Record<string, number> = {};
    for (const badge of impactBadges) {
      initial[badge.key] = 0;
    }
    return initial;
  });

  const pendingAllocationsRef = useRef<{
    answerId: string;
    values: RoundVoteAllocations;
  } | null>(null);
  const lastTargetAnswerIdRef = useRef<string | null>(null);
  const activeRoundId = round?.roundId ?? null;

  useEffect(() => {
    pendingAllocationsRef.current = null;
    lastTargetAnswerIdRef.current = null;
  }, [activeRoundId]);

  useEffect(() => {
    setVirtueVotes((prev) => {
      if (impactBadges.length === 0) {
        return {};
      }
      const next: Record<string, number> = {};
      let changed = impactBadges.length !== Object.keys(prev).length;
      for (const badge of impactBadges) {
        const previous = prev[badge.key] ?? 0;
        const clamped = clampVirtueValue(previous, badge.key);
        next[badge.key] = clamped;
        if (!changed && clamped !== previous) {
          changed = true;
        }
      }
      return changed ? next : prev;
    });
  }, [impactBadges, clampVirtueValue]);

  useEffect(() => {
    if (impactBadges.length === 0) {
      setVirtueVotes({});
      pendingAllocationsRef.current = null;
      lastTargetAnswerIdRef.current = null;
      return;
    }

    const zeroState = impactBadges.reduce<Record<string, number>>(
      (accumulator, badge) => {
        accumulator[badge.key] = 0;
        return accumulator;
      },
      {},
    );

    const targetAnswerId = targetAnswer?.id ?? null;
    const previousTargetId = lastTargetAnswerIdRef.current;
    const targetChanged =
      targetAnswerId !== null && targetAnswerId !== previousTargetId;
    const awaitingServer =
      targetAnswerId !== null &&
      pendingAllocationsRef.current?.answerId === targetAnswerId;

    if (
      !targetAnswer ||
      !currentVote ||
      currentVote.answerId !== targetAnswerId
    ) {
      setVirtueVotes((prev) => {
        const hasAdjustments = impactBadges.some(
          (badge) => (prev[badge.key] ?? 0) !== 0,
        );
        if (
          !targetChanged &&
          hasAdjustments &&
          (awaitingServer || voteStatus.isPending || Boolean(voteStatus.error))
        ) {
          return prev;
        }
        const changed =
          hasAdjustments || Object.keys(prev).length !== impactBadges.length;
        return changed ? zeroState : prev;
      });

      if (!awaitingServer) {
        pendingAllocationsRef.current = null;
      }
      lastTargetAnswerIdRef.current = targetAnswerId;
      return;
    }

    if (serverAllocations) {
      setVirtueVotes((prev) => {
        let changed = Object.keys(prev).length !== impactBadges.length;
        const next: Record<string, number> = {};
        for (const badge of impactBadges) {
          const value = serverAllocations[badge.key] ?? 0;
          next[badge.key] = value;
          if (!changed && (prev[badge.key] ?? 0) !== value) {
            changed = true;
          }
        }
        return changed ? next : prev;
      });
      pendingAllocationsRef.current = null;
      lastTargetAnswerIdRef.current = targetAnswerId;
      return;
    }

    if (currentVote.value === 'NEUTRAL') {
      setVirtueVotes((prev) => {
        const hasAdjustments = impactBadges.some(
          (badge) => (prev[badge.key] ?? 0) !== 0,
        );
        const changed =
          hasAdjustments || Object.keys(prev).length !== impactBadges.length;
        return changed ? zeroState : prev;
      });
      pendingAllocationsRef.current = null;
      lastTargetAnswerIdRef.current = targetAnswerId;
      return;
    }

    const sign = currentVote.value === 'REJECT' ? -1 : 1;
    let remaining = currentVote.weight;
    const distributed = impactBadges.reduce<Record<string, number>>(
      (accumulator, badge) => {
        if (remaining <= 0) {
          accumulator[badge.key] = 0;
          return accumulator;
        }
        const take = Math.min(badge.value, remaining);
        accumulator[badge.key] = clampVirtueValue(take * sign, badge.key);
        remaining -= take;
        return accumulator;
      },
      { ...zeroState },
    );

    setVirtueVotes((prev) => {
      const changed =
        impactBadges.some(
          (badge) => (prev[badge.key] ?? 0) !== (distributed[badge.key] ?? 0),
        ) || Object.keys(prev).length !== impactBadges.length;
      return changed ? distributed : prev;
    });
    pendingAllocationsRef.current = null;
    lastTargetAnswerIdRef.current = targetAnswerId;
  }, [
    currentVote,
    targetAnswer,
    impactBadges,
    clampVirtueValue,
    serverAllocations,
    voteStatus.error,
    voteStatus.isPending,
  ]);

  const voteTotals = useMemo(() => {
    if (impactBadges.length === 0) {
      return 0;
    }
    return impactBadges.reduce(
      (sum, badge) => sum + (virtueVotes[badge.key] ?? 0),
      0,
    );
  }, [impactBadges, virtueVotes]);

  const formattedVoteTotal = voteTotals > 0 ? `+${voteTotals}` : voteTotals;

  const hasAdjustments = useMemo(() => {
    return impactBadges.some((badge) => (virtueVotes[badge.key] ?? 0) !== 0);
  }, [impactBadges, virtueVotes]);

  const handleAnswerSubmit = async () => {
    if (!canSubmitAnswer) {
      return;
    }
    await onSubmitAnswer(answerDraft.trim());
  };

  const resetVirtueVotes = () => {
    const reset = impactBadges.reduce<Record<string, number>>(
      (accumulator, badge) => {
        accumulator[badge.key] = 0;
        return accumulator;
      },
      {},
    );
    setVirtueVotes(reset);
  };

  const updateVirtueValue = (key: string, nextValue: number) => {
    if (!(key in impactLimits)) {
      return;
    }
    setVirtueVotes((prev) => {
      const clampedValue = clampVirtueValue(nextValue, key);
      const previous = prev[key] ?? 0;
      if (previous === clampedValue) {
        return prev;
      }
      return {
        ...prev,
        [key]: clampedValue,
      };
    });
  };

  const handleSubmitVoteLocal = async () => {
    if (
      !round ||
      round.phase !== 'REVIEW' ||
      !self ||
      !targetAnswer ||
      voteStatus.isPending
    ) {
      return;
    }

    const clamped = clampPoints(voteTotals);
    let value: RoundVoteValue;
    let weight: number;

    if (clamped > 0) {
      value = 'APPROVE';
      weight = clamped;
    } else if (clamped < 0) {
      value = 'REJECT';
      weight = Math.abs(clamped);
    } else {
      value = 'NEUTRAL';
      weight = 0;
    }

    const allocationsPayload: RoundVoteAllocations = {};
    for (const badge of impactBadges) {
      allocationsPayload[badge.key] = virtueVotes[badge.key] ?? 0;
    }

    pendingAllocationsRef.current = {
      answerId: targetAnswer.id,
      values: { ...allocationsPayload },
    };

    const success = await onSubmitVote(
      targetAnswer.id,
      value,
      weight,
      allocationsPayload,
    );

    const pending = pendingAllocationsRef.current;
    if (!success && pending && pending.answerId === targetAnswer.id) {
      const stored = pending.values;
      setVirtueVotes((prev) => {
        let changed = Object.keys(prev).length !== impactBadges.length;
        const next: Record<string, number> = {};
        for (const badge of impactBadges) {
          const storedValue = stored[badge.key] ?? 0;
          next[badge.key] = storedValue;
          if (!changed && (prev[badge.key] ?? 0) !== storedValue) {
            changed = true;
          }
        }
        return changed ? next : prev;
      });
    }
  };

  const roundPhaseLabel = t(`gameView.phaseDescriptions.${roundPhase}`, {
    defaultValue: roundPhase,
  });
  const showingTargetAssignment = assignmentMode === 'target';
  const assignmentReady = Boolean(displayAssignment);

  const assignmentHeading = showingTargetAssignment
    ? targetParticipant
      ? t('gameView.personalPrompt.reviewTitleNamed', {
          name: targetParticipant.displayName,
        })
      : t('gameView.personalPrompt.reviewTitle')
    : t('gameView.personalPrompt.title');

  const scoreHintText = t(
    showingTargetAssignment
      ? 'gameView.personalPrompt.reviewScoreHint'
      : 'gameView.personalPrompt.scoreHint',
    { max: maxScore },
  );

  const assignmentTargetHint = (() => {
    if (!selfAssignment) {
      return t('gameView.personalPrompt.targetUnknown');
    }
    if (showingTargetAssignment) {
      if (targetParticipant) {
        return targetAnswer
          ? t('gameView.personalPrompt.reviewAnswered', {
              name: targetParticipant.displayName,
            })
          : t('gameView.personalPrompt.reviewPending', {
              name: targetParticipant.displayName,
            });
      }
      return targetAnswer
        ? t('gameView.personalPrompt.reviewAnsweredAnonymous')
        : t('gameView.personalPrompt.reviewPendingAnonymous');
    }
    if (targetParticipant) {
      return targetAnswer
        ? t('gameView.personalPrompt.targetLabel', {
            name: targetParticipant.displayName,
          })
        : t('gameView.personalPrompt.targetPending', {
            name: targetParticipant.displayName,
          });
    }
    return t('gameView.personalPrompt.targetUnknown');
  })();

  const assignmentPendingMessage = showingTargetAssignment
    ? targetParticipant
      ? t('gameView.personalPrompt.reviewPending', {
          name: targetParticipant.displayName,
        })
      : t('gameView.personalPrompt.reviewPendingAnonymous')
    : t('gameView.personalPrompt.pending');

  const showVotingControls = roundPhase === 'REVIEW' && showingTargetAssignment;

  const answersToDisplay = useMemo(() => {
    if (showingTargetAssignment && targetAnswer) {
      return answers.filter((answer) => answer.id === targetAnswer.id);
    }
    return answers;
  }, [answers, showingTargetAssignment, targetAnswer]);

  const voteTargetIds = answersToDisplay
    .filter((answer) => answer.authorId !== self?.id)
    .map((answer) => answer.id);

  const voteErrorForTarget =
    targetAnswer && voteStatus.answeringId === targetAnswer.id
      ? voteStatus.error
      : null;

  const displayedRoundNumber =
    round?.roundNumber ?? (game ? game.turn.round : 1);

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-3 text-slate-100 md:flex-row md:items-start md:justify-between">
        <div className="space-y-2">
          <h1 className="text-2xl font-semibold">
            {room.name ?? t('gameView.defaultRoomTitle')}
          </h1>
          <div className="flex flex-wrap items-center gap-3 text-sm text-slate-300">
            <span>{t('gameView.roomCode', { code: room.code })}</span>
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
                  {hostEndPending
                    ? t('rooms.actions.ending')
                    : t('rooms.actions.end')}
                </Button>
              ) : null}
              {onDeleteRoom ? (
                <Button
                  variant="ghost"
                  className="border border-rose-600 text-xs text-rose-300 hover:bg-rose-500/10"
                  disabled={Boolean(deletePending) || Boolean(deleteDisabled)}
                  onClick={onDeleteRoom}
                >
                  {deletePending
                    ? t('rooms.actions.deleting')
                    : t('rooms.actions.delete')}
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
                  <p className="text-sm uppercase tracking-wide text-slate-400">
                    {t('gameView.phaseHeading')}
                  </p>
                  <h2 className="text-lg font-semibold text-slate-100">
                    {phaseLabel}
                  </h2>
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
              {assignmentMode !== 'none' ? (
                <div className="space-y-3 rounded-md border border-slate-800 bg-slate-900/60 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="text-sm font-semibold uppercase tracking-wide text-slate-400">
                      {assignmentHeading}
                    </h4>
                    {showingTargetAssignment ? (
                      <span className="rounded bg-sky-500/10 px-2 py-1 text-[11px] font-semibold uppercase tracking-wide text-sky-300">
                        {t('gameView.personalPrompt.reviewBadge')}
                      </span>
                    ) : null}
                  </div>

                  {assignmentReady && displayAssignment ? (
                    <>
                      <p className="text-base font-medium text-slate-100">
                        {displayAssignment.title}
                      </p>
                      <p className="text-sm text-slate-300">
                        {displayAssignment.prompt}
                      </p>
                      <div className="flex flex-wrap gap-2 text-xs text-slate-400">
                        <span className="rounded bg-slate-800/60 px-2 py-1 uppercase tracking-wide">
                          {t('gameView.scenario.category', {
                            category: displayAssignment.category,
                          })}
                        </span>
                        <span className="rounded bg-slate-800/60 px-2 py-1 uppercase tracking-wide">
                          {t('gameView.scenario.difficulty', {
                            difficulty: displayAssignment.difficulty,
                          })}
                        </span>
                      </div>
                    </>
                  ) : (
                    <p className="text-sm text-slate-400">
                      {assignmentPendingMessage}
                    </p>
                  )}

                  <div className="space-y-1 text-xs text-slate-400">
                    {assignmentReady ? <p>{scoreHintText}</p> : null}
                    <p>{assignmentTargetHint}</p>
                  </div>

                  {assignmentReady && displayAssignment?.guidance ? (
                    <div className="rounded-md border border-emerald-500/20 bg-emerald-500/5 p-3">
                      <p className="text-xs uppercase tracking-wide text-emerald-300">
                        {t('gameView.personalPrompt.guidance')}
                      </p>
                      <p className="mt-1 text-sm text-slate-100">
                        {displayAssignment.guidance}
                      </p>
                    </div>
                  ) : null}

                  {assignmentReady &&
                  displayAssignment?.followUpQuestions &&
                  displayAssignment.followUpQuestions.length > 0 ? (
                    <div className="rounded-md border border-slate-800 bg-slate-900/70 p-3">
                      <p className="text-xs uppercase tracking-wide text-slate-400">
                        {t('gameView.personalPrompt.followUps')}
                      </p>
                      <ul className="mt-1 list-disc space-y-1 pl-4 text-sm text-slate-300">
                        {displayAssignment.followUpQuestions.map((question) => (
                          <li key={question}>{question}</li>
                        ))}
                      </ul>
                    </div>
                  ) : null}

                  {assignmentReady && impactBadges.length > 0 ? (
                    <div className="rounded-md border border-slate-800 bg-slate-900/70 p-3">
                      <p className="text-[10px] uppercase tracking-wide text-slate-400">
                        {t('gameView.personalPrompt.impactHeading')}
                      </p>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {impactBadges.map((badge) => (
                          <span
                            key={`prompt-impact-${badge.key}`}
                            className="rounded border border-emerald-500/30 bg-emerald-500/10 px-2 py-1 text-[11px] font-medium text-emerald-200"
                          >
                            {t('gameView.personalPrompt.impactBadge', {
                              label: t(
                                `gameView.personalPrompt.impact.${badge.key}`,
                              ),
                              value: badge.value,
                            })}
                          </span>
                        ))}
                      </div>
                    </div>
                  ) : null}

                  {showingTargetAssignment ? (
                    <div className="space-y-3 rounded-md border border-slate-800 bg-slate-900/70 p-3">
                      <div className="flex items-center justify-between text-xs uppercase tracking-wide text-slate-400">
                        <span>
                          {t('gameView.voting.pointsLabel', {
                            value: formattedVoteTotal,
                          })}
                        </span>
                        <span className="text-slate-500 normal-case">
                          {t('gameView.voting.pointsRange', {
                            min: minScore,
                            max: maxScore,
                          })}
                        </span>
                      </div>
                      {impactBadges.length > 0 ? (
                        <div className="space-y-4">
                          {impactBadges.map((badge) => {
                            const sliderValue = virtueVotes[badge.key] ?? 0;
                            const sliderMin = allowNegative ? -badge.value : 0;
                            const sliderMax = badge.value;
                            return (
                              <div
                                key={`vote-slider-${badge.key}`}
                                className="space-y-2"
                              >
                                <div className="flex items-center justify-between text-xs text-slate-300">
                                  <span className="font-medium">
                                    {t(
                                      `gameView.personalPrompt.impact.${badge.key}`,
                                    )}
                                  </span>
                                  <span className="font-semibold text-slate-100">
                                    {sliderValue > 0
                                      ? `+${sliderValue}`
                                      : sliderValue}
                                  </span>
                                </div>
                                <input
                                  type="range"
                                  min={sliderMin}
                                  max={sliderMax}
                                  step={1}
                                  value={sliderValue}
                                  disabled={voteStatus.isPending}
                                  onChange={(event) =>
                                    updateVirtueValue(
                                      badge.key,
                                      Number(event.target.value),
                                    )
                                  }
                                  className="h-2 w-full appearance-none rounded bg-slate-800 accent-emerald-400"
                                />
                                <div className="flex justify-between text-[10px] uppercase tracking-wide text-slate-500">
                                  <span>{sliderMin}</span>
                                  <span>0</span>
                                  <span>{sliderMax}</span>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <p className="text-xs text-slate-500">
                          {t('gameView.voting.noImpactMetrics')}
                        </p>
                      )}

                      <div className="flex flex-wrap gap-2">
                        <Button
                          variant="ghost"
                          disabled={voteStatus.isPending || !hasAdjustments}
                          onClick={resetVirtueVotes}
                        >
                          {t('gameView.voting.actions.reset')}
                        </Button>
                        <Button
                          disabled={voteStatus.isPending || !targetAnswer}
                          onClick={() => void handleSubmitVoteLocal()}
                        >
                          {voteStatus.isPending
                            ? t('gameView.voting.pending')
                            : t('gameView.voting.actions.send')}
                        </Button>
                      </div>

                      {voteErrorForTarget ? (
                        <p className="text-xs text-rose-400">
                          {voteErrorForTarget}
                        </p>
                      ) : null}
                      {!targetAnswer ? (
                        <p className="text-xs text-slate-500">
                          {targetParticipant
                            ? t('gameView.voting.waitingForTarget', {
                                name: targetParticipant.displayName,
                              })
                            : t('gameView.voting.noAssignment')}
                        </p>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              ) : null}

              {roundPhase === 'COLLECTING' && self ? (
                <div className="space-y-2">
                  <h4 className="text-sm font-semibold text-slate-200">
                    {existingAnswer
                      ? t('gameView.answer.updateTitle')
                      : t('gameView.answer.title')}
                  </h4>
                  <textarea
                    value={answerDraft}
                    onChange={(event) => setAnswerDraft(event.target.value)}
                    placeholder={t('gameView.answer.placeholder')}
                    className="min-h-[120px] w-full rounded-md border border-slate-700 bg-slate-900/80 p-3 text-sm text-slate-50 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                  />
                  {answerStatus.error ? (
                    <p className="text-sm text-rose-400">
                      {answerStatus.error}
                    </p>
                  ) : null}
                  <div className="flex items-center gap-3">
                    <Button
                      disabled={!canSubmitAnswer}
                      onClick={handleAnswerSubmit}
                    >
                      {existingAnswer
                        ? t('gameView.answer.updateButton')
                        : t('gameView.answer.submitButton')}
                    </Button>
                    {existingAnswer ? (
                      <span className="text-xs text-emerald-300">
                        {t('gameView.answer.saved')}
                      </span>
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
              {showVotingControls ? (
                <span className="text-xs text-slate-400">
                  {hasSubmittedVote
                    ? t('gameView.voting.submitted')
                    : t('gameView.voting.pending')}
                </span>
              ) : null}
            </div>

            {answersToDisplay.length === 0 ? (
              <p className="text-sm text-slate-500">
                {roundPhase === 'COLLECTING'
                  ? t('gameView.answers.hiddenUntilReview')
                  : targetParticipant
                    ? t('gameView.voting.waitingForTarget', {
                        name: targetParticipant.displayName,
                      })
                    : t('gameView.answers.empty')}
              </p>
            ) : (
              <ul className="space-y-3">
                {answersToDisplay.map((answer, index) => {
                  const authorLabel = resolveAnswerLabel(
                    round,
                    index,
                    answer.authorId,
                    self?.id ?? null,
                    t,
                  );
                  const isSelfAnswer = answer.authorId === self?.id;
                  const isVoteTarget = voteTargetIds.includes(answer.id);
                  const isAssignedTarget =
                    showingTargetAssignment && targetAnswer?.id === answer.id;
                  const answerTimestamp = new Date(
                    answer.updatedAt ?? answer.createdAt,
                  ).toLocaleTimeString(undefined, {
                    hour: '2-digit',
                    minute: '2-digit',
                  });
                  const answerAppeals = appealsByAnswer.get(answer.id) ?? [];
                  const selfAppeal = self
                    ? (answerAppeals.find(
                        (appeal) => appeal.playerId === self.id,
                      ) ?? null)
                    : null;
                  const appealStatusForAnswer =
                    resolvedAppealStatus.answerId === answer.id
                      ? resolvedAppealStatus
                      : null;
                  const appealErrorForAnswer =
                    appealStatusForAnswer?.error ?? null;
                  const isAppealSubmitting = Boolean(
                    appealStatusForAnswer?.isPending,
                  );
                  const hasPendingSelfAppeal = selfAppeal?.status === 'PENDING';
                  const isAppealPhase =
                    roundPhase === 'SCORING' || roundPhase === 'COMPLETE';
                  const showAppealAction = Boolean(
                    onSubmitAppeal &&
                      isSelfAnswer &&
                      isAppealPhase &&
                      !hasPendingSelfAppeal &&
                      !isAppealSubmitting &&
                      !selfAppeal,
                  );
                  const showAppealSection =
                    answerAppeals.length > 0 ||
                    showAppealAction ||
                    hasPendingSelfAppeal ||
                    Boolean(appealErrorForAnswer) ||
                    isAppealSubmitting;

                  return (
                    <li
                      key={answer.id}
                      className="rounded-md border border-slate-800 bg-slate-900/70 p-4 text-sm text-slate-200"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-slate-100">
                            {authorLabel}
                          </span>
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
                          {isAssignedTarget ? (
                            <span className="rounded bg-sky-500/10 px-2 py-1 text-xs font-medium uppercase text-sky-300">
                              {t('gameView.answers.assignedTargetBadge')}
                            </span>
                          ) : null}
                        </div>
                        <span className="text-xs text-slate-500">
                          {answerTimestamp}
                        </span>
                      </div>
                      <p className="mt-2 whitespace-pre-line text-slate-200">
                        {answer.text}
                      </p>

                      {showVotingControls && isVoteTarget ? (
                        <div className="mt-3 rounded-md border border-slate-800 bg-slate-900/60 p-3 text-xs text-slate-400">
                          {t('gameView.voting.useSlidersHint')}
                        </div>
                      ) : null}

                      {showAppealSection ? (
                        <div className="mt-3 space-y-2 rounded-md border border-slate-800 bg-slate-900/60 p-3">
                          {answerAppeals.length > 0 ? (
                            <div className="space-y-2">
                              <p className="text-[10px] uppercase tracking-wide text-slate-400">
                                {t('gameView.appeals.title')}
                              </p>
                              <ul className="space-y-2">
                                {answerAppeals.map((appeal) => {
                                  const statusLabel = t(
                                    `gameView.appeals.status.${appeal.status.toLowerCase()}`,
                                    { defaultValue: appeal.status },
                                  );
                                  const textClass =
                                    APPEAL_STATUS_STYLES[appeal.status];
                                  const badgeClass =
                                    APPEAL_BADGE_BG[appeal.status];
                                  const hostActionError =
                                    resolvedAppealStatus.appealId === appeal.id
                                      ? resolvedAppealStatus.error
                                      : null;
                                  const hostActionPending = Boolean(
                                    resolvedAppealStatus.isPending &&
                                      resolvedAppealStatus.appealId ===
                                        appeal.id,
                                  );
                                  const showHostControls = Boolean(
                                    isHost &&
                                      onResolveAppeal &&
                                      appeal.status === 'PENDING',
                                  );
                                  return (
                                    <li
                                      key={appeal.id}
                                      className={`rounded-md border px-3 py-2 text-xs text-slate-200 ${badgeClass}`}
                                    >
                                      <div
                                        className={`font-semibold uppercase tracking-wide ${textClass}`}
                                      >
                                        {statusLabel}
                                      </div>
                                      <div className="mt-1 text-[11px] text-slate-300">
                                        {appeal.reason &&
                                        appeal.reason.trim().length > 0
                                          ? appeal.reason
                                          : t('gameView.appeals.noReason')}
                                      </div>
                                      {appeal.status !== 'PENDING' ? (
                                        <div className="mt-2 space-y-1 text-[11px] text-slate-300">
                                          <div>
                                            {t('gameView.appeals.resolvedBy', {
                                              name:
                                                appeal.resolvedByDisplayName ??
                                                t(
                                                  'gameView.appeals.unknownModerator',
                                                ),
                                            })}
                                          </div>
                                          <div>
                                            {appeal.resolutionNotes &&
                                            appeal.resolutionNotes.trim()
                                              .length > 0
                                              ? appeal.resolutionNotes
                                              : t('gameView.appeals.noNotes')}
                                          </div>
                                        </div>
                                      ) : null}
                                      {showHostControls ? (
                                        <div className="mt-2 flex flex-wrap gap-2">
                                          <Button
                                            variant="ghost"
                                            className="text-xs"
                                            disabled={hostActionPending}
                                            onClick={() =>
                                              handleAppealModeration(
                                                appeal,
                                                'RESOLVED',
                                              )
                                            }
                                          >
                                            {t('gameView.appeals.resolve')}
                                          </Button>
                                          <Button
                                            variant="ghost"
                                            className="text-xs text-rose-300 hover:text-rose-200"
                                            disabled={hostActionPending}
                                            onClick={() =>
                                              handleAppealModeration(
                                                appeal,
                                                'REJECTED',
                                              )
                                            }
                                          >
                                            {t('gameView.appeals.reject')}
                                          </Button>
                                        </div>
                                      ) : null}
                                      {hostActionPending ? (
                                        <p className="mt-1 text-[11px] text-slate-400">
                                          {t('gameView.appeals.resolving')}
                                        </p>
                                      ) : null}
                                      {hostActionError ? (
                                        <p className="mt-1 text-[11px] text-rose-300">
                                          {hostActionError}
                                        </p>
                                      ) : null}
                                    </li>
                                  );
                                })}
                              </ul>
                            </div>
                          ) : null}

                          {appealErrorForAnswer ? (
                            <p className="text-xs text-rose-400">
                              {appealErrorForAnswer}
                            </p>
                          ) : null}

                          {hasPendingSelfAppeal ? (
                            <p className="text-xs text-sky-300">
                              {t('gameView.appeals.pendingSelf')}
                            </p>
                          ) : null}

                          {isAppealSubmitting && !hasPendingSelfAppeal ? (
                            <p className="text-xs text-slate-400">
                              {t('gameView.appeals.submitting')}
                            </p>
                          ) : null}

                          {showAppealAction ? (
                            <Button
                              variant="ghost"
                              className="text-xs"
                              disabled={Boolean(
                                resolvedAppealStatus.isPending &&
                                  resolvedAppealStatus.answerId === answer.id,
                              )}
                              onClick={() => handleAppealRequest(answer.id)}
                            >
                              {t('gameView.appeals.request')}
                            </Button>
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
                    <span className="font-medium text-slate-100">
                      {player.displayName}
                    </span>
                    <span className="text-xs text-slate-500">
                      {t(
                        `gameView.players.status.${player.status.toLowerCase()}`,
                        {
                          defaultValue: player.status,
                        },
                      )}
                    </span>
                  </div>
                  <div className="text-right text-xs text-slate-400">
                    <div>
                      {t('gameView.scoreboard.honesty', {
                        value: player.honestyPoints,
                      })}
                    </div>
                    <div>
                      {t('gameView.scoreboard.responsibility', {
                        value: player.responsibilityPoints ?? 0,
                      })}
                    </div>
                    <div>
                      {t('gameView.scoreboard.reputation', {
                        value: player.reputationPoints,
                      })}
                    </div>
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
              <span className="text-xs text-slate-500">
                {spectators.length}
              </span>
            </header>
            {spectators.length === 0 ? (
              <p className="text-sm text-slate-500">
                {t('gameView.players.noSpectators')}
              </p>
            ) : (
              <ul className="space-y-2 text-sm text-slate-200">
                {spectators.map((spectator) => (
                  <li
                    key={spectator.id}
                    className="flex items-center justify-between rounded-md border border-slate-800 bg-slate-900/70 px-3 py-2"
                  >
                    <span className="font-medium text-slate-100">
                      {spectator.displayName}
                    </span>
                    <span className="text-xs text-slate-500">
                      @{spectator.nickname ?? spectator.id.slice(0, 5)}
                    </span>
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
                      players.find(
                        (player) =>
                          player.id === game.turn.order[game.turn.index],
                      )?.displayName ?? game.turn.order[game.turn.index],
                  })}
                </p>
                <p>
                  {t('gameView.turn.round', {
                    round: displayedRoundNumber,
                  })}
                </p>
              </div>
            </Card>
          ) : null}
        </aside>
      </div>
    </div>
  );
>>>>>>> origin/copilot/cleanup-docs-structure
};

export default GameView;
