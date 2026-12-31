/**
 * @jest-environment jsdom
 */
import { act, createElement, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';

type Auth = (send: (data: { token?: string }) => void) => void;

const engine = { close: jest.fn() };
let auth!: Auth;
jest.mock('socket.io-client', () => ({
  io: (_url: string, options: { auth: Auth }) => {
    auth = options.auth;
    return { io: { engine } };
  },
}));
jest.mock('next/router', () => ({
  useRouter: () => ({ locale: 'en', query: { roomId: 'r1' } }),
}));
jest.mock('next-i18next/pages', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));
jest.mock('../lib/pageProps', () => ({ translationProps: () => undefined }));
jest.mock('../components/layout/AppLayout', () => ({
  AppLayout: ({ children }: { children: ReactNode }) => children,
}));
jest.mock('../components/game-flow/Lobby', () => ({
  Lobby: ({ isHost }: { isHost: boolean }) => (isHost ? 'host' : 'guest'),
}));
let state: unknown = null;
jest.mock('../lib/useRoomState', () => ({ useRoomState: () => ({ state }) }));
jest.mock('../lib/useGameFlow', () => ({
  useGameFlow: () => ({ flow: null, clearError: () => undefined }),
}));

import GameRoomPage from '../pages/game/[roomId]';
import { getSocket } from '../lib/socket';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT =
  true;

const token = `head.${window.btoa(JSON.stringify({ sub: 'u1' }))}.sign`;
const answer = (status: number) => ({
  ok: status < 400,
  status,
  json: async () => ({ accessToken: token }),
});
const request = jest.fn();
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

beforeEach(() => {
  window.localStorage.clear();
  engine.close.mockClear();
  request.mockReset();
  (globalThis as { fetch: unknown }).fetch = request;
});

it.each([
  ['did not get through', () => request.mockRejectedValueOnce(new Error('offline'))],
  ['failed on the server', () => request.mockResolvedValueOnce(answer(502))],
])('connects again when the request for a guest identity %s', async (_why, fail) => {
  fail();
  request.mockResolvedValueOnce(answer(201));
  getSocket();
  const send = jest.fn();
  auth(send);
  await settle();
  expect(send).not.toHaveBeenCalled();
  expect(engine.close).toHaveBeenCalledTimes(1);

  // Socket.IO connects again and asks for the token once more.
  auth(send);
  await settle();
  expect(send).toHaveBeenCalledWith({ token });
  expect(engine.close).toHaveBeenCalledTimes(1);
});

it('does not repeat a request that the limit refused', async () => {
  request.mockResolvedValueOnce(answer(429));
  getSocket();
  const send = jest.fn();
  auth(send);
  await settle();
  expect(send).toHaveBeenCalledWith({});
  expect(engine.close).not.toHaveBeenCalled();
});

it('recognises a guest whose first request for an identity failed', async () => {
  request.mockRejectedValueOnce(new Error('offline'));
  const container = document.createElement('div');
  const root = createRoot(container);
  const render = () =>
    act(async () => root.render(createElement(GameRoomPage)));
  await render();

  // The next connection got a token and joined the room.
  window.localStorage.setItem('fairpath:guestToken', token);
  state = { room: { name: 'Room', status: 'LOBBY', hostId: 'u1', players: [] } };
  await render();
  expect(container.textContent).toContain('host');
  await act(async () => root.unmount());
});
