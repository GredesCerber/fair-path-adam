/**
 * @jest-environment jsdom
 */
import { act, createElement, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';

let userId = 'u1';
let flow: unknown = null;

jest.mock('next/link', () => ({
  __esModule: true,
  default: ({ href, children }: { href: string; children: ReactNode }) =>
    createElement('a', { href }, children),
}));
jest.mock('next/router', () => ({
  useRouter: () => ({ locale: 'en', query: { roomId: 'r1' } }),
}));
jest.mock('next-i18next/pages', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));
jest.mock('../lib/pageProps', () => ({ translationProps: () => undefined }));
jest.mock('../lib/identity', () => ({ getUserId: async () => userId }));
jest.mock('../components/layout/AppLayout', () => ({
  AppLayout: ({ children }: { children: ReactNode }) => children,
}));
jest.mock('../lib/useRoomState', () => ({
  useRoomState: () => ({
    state: {
      room: {
        name: 'Room',
        status: 'FINISHED',
        hostId: 'u1',
        players: [
          { id: 'p1', userId: 'u1', displayName: 'Ann' },
          { id: 'p2', userId: 'u2', displayName: 'Ben' },
        ],
      },
    },
  }),
}));
const nextRound = jest.fn();
jest.mock('../lib/useGameFlow', () => ({
  useGameFlow: () => ({ flow, clearError: () => undefined, nextRound }),
}));

import GameRoomPage from '../pages/game/[roomId]';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT =
  true;

const finishedGame = (totalRounds: number) => {
  const names = ['p1', 'p2'];
  const rounds = Array.from({ length: totalRounds }, (_, index) => ({
    roundNumber: index + 1,
    phase: 'results',
    answers: [],
    scores: names.map((playerId) => ({
      playerId,
      totalPoints: 4,
      honestyScore: 4,
      justiceScore: 0,
      responsibilityScore: 0,
    })),
  }));
  const scoreboard = names.map((playerId) => ({
    playerId,
    displayName: playerId,
    totalPoints: 4 * totalRounds,
    honestyTotal: 4 * totalRounds,
    justiceTotal: 0,
    responsibilityTotal: 0,
  }));
  return {
    phase: 'finalPhase',
    config: { totalRounds },
    currentRound: rounds[totalRounds - 1],
    scoreboard,
    finalResults: { scoreboard, rounds },
    startedAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:05:00.000Z',
  };
};

const render = async () => {
  const container = document.createElement('div');
  document.body.append(container);
  const root = createRoot(container);
  await act(async () => root.render(createElement(GameRoomPage)));
  return { container, close: () => act(async () => root.unmount()) };
};

it.each([
  ['the host', 'u1'],
  ['another player', 'u2'],
])('shows %s the scores of the last round before the final table', async (_who, id) => {
  userId = id;
  flow = finishedGame(2);
  const { container, close } = await render();
  expect(container.textContent).toContain('game.resultsTitle');
  expect(container.textContent).not.toContain('game.finalTitle');

  const button = [...container.querySelectorAll('button')].find(
    (item) => item.textContent === 'game.finish',
  );
  await act(async () => button?.click());
  expect(container.textContent).toContain('game.finalTitle');
  expect(document.activeElement?.tagName).toBe('H2');
  expect(nextRound).not.toHaveBeenCalled();
  await close();
});

it('goes straight to the final table after a game of one round', async () => {
  flow = finishedGame(1);
  const { container, close } = await render();
  expect(container.textContent).toContain('game.finalTitle');
  await close();
});
