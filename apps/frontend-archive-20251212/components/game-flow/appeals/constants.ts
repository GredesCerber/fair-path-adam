import type { RoundAppeal, RoundAppealVoteChoice } from '@fairpath/shared';

/**
 * Appeal stage order for timeline display.
 */
export const APPEAL_STAGE_ORDER: ReadonlyArray<RoundAppeal['stage']> = [
  'PENDING',
  'DISCUSSION',
  'VOTING',
  'RESOLVED',
];

/**
 * Vote choices for appeal voting.
 */
export const VOTE_CHOICES: ReadonlyArray<RoundAppealVoteChoice> = [
  'INCREASE',
  'KEEP',
  'DECREASE',
];

/**
 * Virtue color tokens for styling.
 */
export const VIRTUE_COLORS = {
  honesty: {
    bg: 'bg-emerald-500/10',
    border: 'border-emerald-400/30',
    text: 'text-emerald-300',
    accent: 'accent-emerald-500',
    icon: '🪞',
  },
  justice: {
    bg: 'bg-sky-500/10',
    border: 'border-sky-400/30',
    text: 'text-sky-300',
    accent: 'accent-sky-500',
    icon: '⚖',
  },
  responsibility: {
    bg: 'bg-amber-500/10',
    border: 'border-amber-400/30',
    text: 'text-amber-300',
    accent: 'accent-amber-500',
    icon: '🤝',
  },
} as const;

/**
 * Game flow stages for breadcrumbs.
 */
export const GAME_STAGES = [
  { key: 'answer', labelKey: 'gameFlow.steps.answer' },
  { key: 'review', labelKey: 'gameFlow.steps.review' },
  { key: 'results', labelKey: 'gameFlow.steps.results' },
  { key: 'appeal', labelKey: 'gameFlow.steps.appeal' },
  { key: 'final', labelKey: 'gameFlow.steps.final' },
] as const;

/**
 * Sort direction options for tables.
 */
export type SortDirection = 'asc' | 'desc';

/**
 * Default durations in seconds.
 */
export const DEFAULT_DURATIONS = {
  discussion: 180,
  voting: 120,
} as const;
