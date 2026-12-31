/**
 * @jest-environment jsdom
 */
import { act, createElement, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';

type Auth = (send: (data: { token?: string }) => void) => void;

const engine = { close: jest.fn() };
const manager = {
  engine,
  reconnectionDelay: jest.fn(),
  reconnectionDelayMax: jest.fn(),
};
let auth!: Auth;
jest.mock('socket.io-client', () => ({
  io: (_url: string, options: { auth: Auth }) => {
    auth = options.auth;
    return { io: manager };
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
import { getUserId } from '../lib/identity';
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
  jest.clearAllMocks();
  manager.engine = engine;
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

it('waits longer after every request that fails, until one succeeds', async () => {
  getSocket();
  const send = jest.fn();
  const pausesAfter = async (attempts: number) => {
    manager.reconnectionDelay.mockClear();
    for (let i = 0; i < attempts; i += 1) {
      auth(send);
      await settle();
    }
    return manager.reconnectionDelay.mock.calls.map(([pause]) => pause);
  };
  // The last request of the test before may have failed.
  request.mockResolvedValueOnce(answer(201));
  await pausesAfter(1);
  window.localStorage.clear();

  request.mockRejectedValue(new Error('offline'));
  expect(await pausesAfter(7)).toEqual([
    1_000, 2_000, 4_000, 8_000, 16_000, 30_000, 30_000,
  ]);
  expect(manager.reconnectionDelayMax).toHaveBeenLastCalledWith(30_000);

  // The usual pauses again, also for the next request that fails.
  request.mockReset().mockResolvedValueOnce(answer(201));
  expect(await pausesAfter(1)).toEqual([1_000]);
  expect(manager.reconnectionDelayMax).toHaveBeenLastCalledWith(5_000);
  window.localStorage.clear();
  request.mockRejectedValue(new Error('offline'));
  expect(await pausesAfter(2)).toEqual([1_000, 2_000]);
});

it.each([
  ['fails', () => Promise.reject(new Error('offline'))],
  ['succeeds', () => Promise.resolve(answer(201))],
])('leaves a newer connection alone when an old request %s late', async (_how, finish) => {
  let end!: () => void;
  request.mockReturnValueOnce(
    new Promise((resolve) => {
      end = () => resolve(finish());
    }),
  );
  getSocket();
  const old = jest.fn();
  auth(old);
  const newer = { close: jest.fn() };
  manager.engine = newer;
  end();
  await settle();
  expect(newer.close).not.toHaveBeenCalled();
  expect(old).not.toHaveBeenCalled();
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

it('keeps one guest identity in a browser that cannot store it', async () => {
  const setItem = jest
    .spyOn(Storage.prototype, 'setItem')
    .mockImplementation(() => {
      throw new Error('QuotaExceededError');
    });
  request.mockResolvedValue(answer(201));
  getSocket();
  const send = jest.fn();
  for (let i = 0; i < 3; i += 1) {
    auth(send);
    await settle();
  }
  await expect(getUserId()).resolves.toBe('u1');
  setItem.mockRestore();
  expect(send.mock.calls).toEqual([[{ token }], [{ token }], [{ token }]]);
  expect(engine.close).not.toHaveBeenCalled();
  expect(request).toHaveBeenCalledTimes(1);
});
