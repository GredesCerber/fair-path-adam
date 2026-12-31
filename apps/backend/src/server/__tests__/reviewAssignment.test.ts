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

  // Plays the answers of one round and returns who was asked to rate whom.
  const assignmentsOf = async (playerCount: number, answerCount: number) => {
    const players = Array.from({ length: playerCount }, (_, index) =>
      player(`p${index}`, index),
    );
    const manager = createManager();
    await manager.startRound({ ...room, players } as Room);
    for (const { id } of players.slice(0, answerCount)) {
      manager.submitAnswer(room.id, id, `answer of ${id}`);
    }
    const round = manager.endRound(room.id);
    manager.destroy(room.id);
    const authorOf = new Map(
      round.answers.map((answer) => [answer.id, answer.playerId] as const),
    );
    return round.reviewAssignments.map(
      (item) => [item.reviewerId, authorOf.get(item.answerId)!] as const,
    );
  };

  const sizes = [2, 3, 4, 5, 6, 7, 8];

  it.each(sizes)('has every answer of %i players rated once', async (count) => {
    const everybody = Array.from({ length: count }, (_, index) => `p${index}`);
    for (let attempt = 0; attempt < 40; attempt += 1) {
      const pairs = await assignmentsOf(count, count);
      expect(pairs.map(([reviewer]) => reviewer).sort()).toEqual(everybody);
      expect(pairs.map(([, author]) => author).sort()).toEqual(everybody);
      expect(pairs.filter(([reviewer, author]) => reviewer === author)).toEqual(
        [],
      );
    }
  });

  it.each(sizes)(
    'shares the answers evenly when some of %i players stay silent',
    async (count) => {
      for (let answered = 2; answered < count; answered += 1) {
        for (let attempt = 0; attempt < 10; attempt += 1) {
          const pairs = await assignmentsOf(count, answered);
          expect(new Set(pairs.map(([reviewer]) => reviewer)).size).toBe(count);
          const reviews = Array.from(
            { length: answered },
            (_, index) =>
              pairs.filter(([, author]) => author === `p${index}`).length,
          );
          expect(Math.min(...reviews)).toBeGreaterThanOrEqual(1);
          expect(Math.max(...reviews) - Math.min(...reviews)).toBeLessThanOrEqual(
            1,
          );
        }
      }
    },
  );

  it('lets everybody else rate a single answer', async () => {
    const pairs = await assignmentsOf(4, 1);
    expect(pairs.map(([reviewer]) => reviewer).sort()).toEqual([
      'p1',
      'p2',
      'p3',
    ]);
  });

  it('does not repeat the same pairs in every round', async () => {
    const seen = new Set<string>();
    for (let attempt = 0; attempt < 60; attempt += 1) {
      const pairs = await assignmentsOf(4, 4);
      seen.add(pairs.map((pair) => pair.join('>')).sort().join());
    }
    // Four players can be put in a circle in six ways.
    expect(seen.size).toBeGreaterThan(1);
  });
});
