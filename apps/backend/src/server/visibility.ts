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
  // The bot's answer is part of the card and must not reach the players with it.
  const assignments = round.assignments.map((item) => {
    const { botAnswer: _hidden, ...card } = item.card;
    return { ...item, card };
  });
  const ratedBy = [
    ...new Set(round.reviewAssignments.map((item) => item.reviewerId)),
  ].filter((reviewerId) =>
    round.reviewAssignments
      .filter((item) => item.reviewerId === reviewerId)
      .every((item) =>
        round.ratings.some(
          (rating) =>
            rating.reviewerId === reviewerId &&
            rating.answerId === item.answerId,
        ),
      ),
  );
  if (round.phase !== 'answer' && round.phase !== 'review') {
    return { ...round, assignments, ratedBy };
  }
  const assigned = new Set(
    round.reviewAssignments
      .filter((item) => item.reviewerId === viewerPlayerId)
      .map((item) => item.answerId),
  );
  return {
    ...round,
    ratedBy,
    assignments:
      round.phase === 'answer'
        ? assignments.filter((item) => item.playerId === viewerPlayerId)
        : assignments,
    answers: round.answers.map((answer) =>
      answer.playerId === viewerPlayerId || assigned.has(answer.id)
        ? answer
        : { ...answer, text: '', translations: undefined },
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
