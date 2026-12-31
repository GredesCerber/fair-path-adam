/**
 * @jest-environment jsdom
 */
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';

jest.mock('next/router', () => ({ useRouter: () => ({ locale: 'en' }) }));
jest.mock('next-i18next/pages', () => ({
  useTranslation: () => ({
    t: (key: string, values?: { name?: string }) =>
      values?.name ? `${key}:${values.name}` : key,
  }),
}));

import { FinalStage } from '../components/game-flow/stages/FinalStage';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT =
  true;

const textOf = async (scores: Record<string, number>) => {
  const container = document.createElement('div');
  const root = createRoot(container);
  await act(async () =>
    root.render(
      createElement(FinalStage, {
        players: Object.entries(scores).map(([name, score]) => ({
          playerId: name,
          playerName: name,
          score,
          virtueScores: { honesty: score, justice: 0, responsibility: 0 },
        })),
        rounds: 1,
        answers: 2,
        durationSec: 60,
        currentUserId: 'Ann',
      }),
    ),
  );
  const text = container.textContent ?? '';
  await act(async () => root.unmount());
  return text;
};

it('names no winner when nobody scored', async () => {
  const text = await textOf({ Ann: 0, Ben: 0 });
  expect(text).toContain('game.gameOver');
  expect(text).not.toContain('game.youWon');
  expect(text).not.toContain('game.winner');
});

it('names everyone who shares the best score', async () => {
  const text = await textOf({ Ann: 3, Ben: 3, Cid: 1 });
  expect(text).toContain('game.youWon');
  expect(text).toContain('game.winner:Ann, Ben ');
});
