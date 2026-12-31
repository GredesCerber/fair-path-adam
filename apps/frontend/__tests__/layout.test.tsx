/**
 * @jest-environment jsdom
 */
import { act, createElement, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';

jest.mock('next/head', () => ({ __esModule: true, default: () => null }));
jest.mock('next/link', () => ({
  __esModule: true,
  default: ({ href, children }: { href: string; children: ReactNode }) =>
    createElement('a', { href }, children),
}));
jest.mock('next/router', () => ({ useRouter: () => ({ pathname: '/' }) }));
jest.mock('next-i18next/pages', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));
jest.mock('../components/layout/LanguageSwitcher', () => ({
  LanguageSwitcher: () => null,
}));
jest.mock('../components/ui/ThemeToggle', () => ({ ThemeToggle: () => null }));

import { AppLayout } from '../components/layout/AppLayout';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT =
  true;

const offersSignIn = async () => {
  const container = document.createElement('div');
  const root = createRoot(container);
  await act(async () =>
    root.render(createElement(AppLayout, { children: 'page' })),
  );
  const found = container.querySelector('a[href="/auth/login"]') !== null;
  await act(async () => root.unmount());
  return found;
};

afterEach(() => window.localStorage.clear());

it('offers to sign in only to a visitor without an account', async () => {
  const token = `head.${window.btoa(JSON.stringify({ sub: 'u1' }))}.signature`;
  window.localStorage.setItem('fairpath:guestToken', token);
  expect(await offersSignIn()).toBe(true);
  window.localStorage.setItem('accessToken', token);
  expect(await offersSignIn()).toBe(false);
});
