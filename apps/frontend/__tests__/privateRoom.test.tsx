/**
 * @jest-environment jsdom
 */
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';

type Ack = (response: unknown) => void;

const listeners = new Map<string, (...args: unknown[]) => void>();
const socket = {
  connected: true,
  active: true,
  on: (event: string, handler: (...args: unknown[]) => void) =>
    listeners.set(event, handler),
  off: () => undefined,
  connect: () => undefined,
  emit: jest.fn(
    (event: string, payload: { password?: string }, ack: Ack) => {
      if (event !== 'room:join') return;
      if (payload.password === 'open-sesame') {
        ack({ ok: true, data: { room: { id: 'r1' } } });
      } else {
        const code = payload.password ? 'invalid_password' : 'password_required';
        ack({ ok: false, error: { code, message: code } });
      }
    },
  ),
};

jest.mock('../lib/socket', () => ({
  getSocket: () => socket,
  connectSocket: () => undefined,
}));
jest.mock('next-i18next/pages', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

import { useRoomState, type UseRoomStateReturn } from '../lib/useRoomState';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT =
  true;

it('asks for the password of a private room and lets the player in with it', async () => {
  let hook!: UseRoomStateReturn;
  const Probe = () => {
    hook = useRoomState('r1');
    return null;
  };
  const root = createRoot(document.createElement('div'));
  await act(async () => root.render(createElement(Probe)));

  expect(hook.passwordPrompt).toEqual({ error: null });
  expect(hook.error).toBeNull();

  await act(async () => {
    await hook.joinRoom('guess');
  });
  expect(hook.passwordPrompt).toEqual({ error: 'invalid_password' });

  await act(async () => {
    await hook.joinRoom('open-sesame');
  });
  expect(hook.passwordPrompt).toBeNull();
  expect(hook.state?.room.id).toBe('r1');

  await act(async () => root.unmount());
});
