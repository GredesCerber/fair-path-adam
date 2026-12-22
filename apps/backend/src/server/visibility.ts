import type { GameFlowState, GameRoundSnapshot } from '@fairpath/shared';

/**
 * What one player may see of a round. While answers are being written nobody
 * sees another player's text; during review a player sees only the answers they
 * were asked to rate (and their own), and only their own ratings.
 */
export function projectRound(
  round: GameRoundSnapshot,
  viewerPlayerId: string | null,
): GameRoundSnapshot {
  if (round.phase !== 'answer' && round.phase !== 'review') {
    return round;
  }
  const assigned = new Set(
    round.reviewAssignments
      .filter((item) => item.reviewerId === viewerPlayerId)
      .map((item) => item.answerId),
  );
  return {
    ...round,
    assignments:
      round.phase === 'answer'
        ? round.assignments.filter((item) => item.playerId === viewerPlayerId)
        : round.assignments,
    answers: round.answers.map((answer) =>
      answer.playerId === viewerPlayerId || assigned.has(answer.id)
        ? answer
        : { ...answer, text: '' },
    ),
    ratings: round.ratings.filter(
      (rating) => rating.reviewerId === viewerPlayerId,
    ),
  };
}

export function projectState(
  state: GameFlowState,
  viewerPlayerId: string | null,
): GameFlowState {
  return state.currentRound
    ? {
        ...state,
        currentRound: projectRound(state.currentRound, viewerPlayerId),
      }
    : state;
}
