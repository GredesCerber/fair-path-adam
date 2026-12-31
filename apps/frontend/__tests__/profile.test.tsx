/**
 * @jest-environment jsdom
 */
import { act, createElement, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';

jest.mock('next/router', () => ({ useRouter: () => ({ locale: 'en' }) }));
jest.mock('next-i18next/pages', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));
jest.mock('../lib/pageProps', () => ({ translationProps: () => undefined }));
jest.mock('../lib/socket', () => ({ syncSocketAuthToken: () => undefined }));
jest.mock('../components/layout/AppLayout', () => ({
  AppLayout: ({ children }: { children: ReactNode }) => children,
}));
jest.mock('../lib/api', () => ({
  api: async () => ({
    ok: true,
    data: {
      profile: {
        email: 'ann@example.test',
        displayName: 'Ann',
        level: 1,
        experiencePoints: 0,
        gamesPlayed: 4,
        gamesWon: 1,
        roundsPlayed: 12,
        honestyPoints: 9,
        fairnessPoints: 7,
        responsibilityPoints: 5,
        reputation: 21,
      },
    },
  }),
}));

import ProfilePage from '../pages/profile';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT =
  true;

it('shows only the figures that the games change', async () => {
  window.localStorage.setItem('accessToken', 'token');
  const container = document.createElement('div');
  const root = createRoot(container);
  await act(async () => root.render(createElement(ProfilePage)));

  const figures = [...container.querySelectorAll('dl')][0];
  expect(
    [...figures.querySelectorAll('dt')].map((item) => item.textContent),
  ).toEqual([
    'profile.games',
    'profile.wins',
    'profile.winRate',
    'profile.rounds',
    'profile.reputation',
  ]);
  expect(container.textContent).not.toContain('profile.level');
  await act(async () => root.unmount());
});
