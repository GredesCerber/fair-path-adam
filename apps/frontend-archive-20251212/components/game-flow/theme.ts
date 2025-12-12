export const stageAccents = {
  answer: {
    label: 'text-phase-answer-light',
    highlightText: 'text-phase-answer',
    surface: 'border-phase-answer/30 bg-slate-950/70 backdrop-blur-sm',
    secondarySurface: 'border-phase-answer/20 bg-slate-950/60',
    badge: 'border-phase-answer/40 bg-phase-answer/10 text-phase-answer-light',
    slider: 'accent-phase-answer',
    progressSurface: 'border-phase-answer/25 bg-slate-950/60',
    progressFill: 'bg-gradient-to-r from-phase-answer-light via-phase-answer to-phase-answer-dark',
  },
  review: {
    label: 'text-phase-review-light',
    highlightText: 'text-phase-review',
    surface: 'border-phase-review/30 bg-slate-950/70 backdrop-blur-sm',
    secondarySurface: 'border-phase-review/20 bg-slate-950/60',
    badge: 'border-phase-review/40 bg-phase-review/10 text-phase-review',
    slider: 'accent-phase-review',
    progressSurface: 'border-phase-review/25 bg-slate-950/60',
    progressFill: 'bg-gradient-to-r from-phase-review-light via-phase-review to-phase-review-dark',
  },
  results: {
    label: 'text-phase-results-light',
    highlightText: 'text-phase-results',
    surface: 'border-phase-results/30 bg-slate-950/70 backdrop-blur-sm',
    secondarySurface: 'border-phase-results/20 bg-slate-950/60',
    badge: 'border-phase-results/40 bg-phase-results/10 text-phase-results',
    slider: 'accent-phase-results',
    progressSurface: 'border-phase-results/25 bg-slate-950/60',
    progressFill: 'bg-gradient-to-r from-phase-results-light via-phase-results to-phase-results-dark',
  },
  appeal: {
    label: 'text-phase-appeal-light',
    highlightText: 'text-phase-appeal',
    surface: 'border-phase-appeal/30 bg-slate-950/70 backdrop-blur-sm',
    secondarySurface: 'border-phase-appeal/20 bg-slate-950/60',
    badge: 'border-phase-appeal/40 bg-phase-appeal/10 text-phase-appeal',
    slider: 'accent-phase-appeal',
    progressSurface: 'border-phase-appeal/25 bg-slate-950/60',
    progressFill: 'bg-gradient-to-r from-phase-appeal-light via-phase-appeal to-phase-appeal-dark',
  },
} as const;

export type StageAccentKey = keyof typeof stageAccents;

export const getStageAccent = (stage: StageAccentKey) => stageAccents[stage] ?? stageAccents.answer;
