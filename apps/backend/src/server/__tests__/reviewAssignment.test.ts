import { GameManager } from '../gameLogic';
import type { PlayerState, Room } from '@fairpath/shared';

const player = (id: string, position: number): PlayerState =>
  ({
    id,
    userId: `${id}-user`,
    displayName: id,
    position,
    status: 'ACTIVE',
    role: 'PLAYER',
  }) as PlayerState;

const room = {
  id: 'room-1',
  hostId: 'a-user',
  players: [player('a', 0), player('b', 1), player('c', 2)],
} as unknown as Room;

const createManager = () =>
  new GameManager({
    cardProvider: async ({ playerCount }) =>
      Array.from({ length: playerCount }, (_, index) => ({
        id: `card-${index}`,
        title: 'Card',
        description: 'Be fair',
        honesty: 1,
        justice: 1,
        responsibility: 1,
      })),
  });

describe('review assignments', () => {
  it('never asks a player to rate their own answer', async () => {
    for (let attempt = 0; attempt < 200; attempt += 1) {
      const manager = createManager();
      await manager.startRound(room);
      // One player stays silent, so there are fewer answers than reviewers.
      manager.submitAnswer(room.id, 'a', 'first');
      manager.submitAnswer(room.id, 'b', 'second');
      const round = manager.endRound(room.id);
      const all = manager.getState(room.id)!.currentRound!;
      for (const item of all.reviewAssignments) {
        const answer = round.answers.find((entry) => entry.id === item.answerId);
        expect(answer?.playerId).not.toBe(item.reviewerId);
      }
      manager.destroy(room.id);
    }
  });
});
