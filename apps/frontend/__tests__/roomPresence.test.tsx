/**
 * @jest-environment jsdom
 */
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';

const socket = {
  connected: true,
  active: true,
  on: () => undefined,
  off: () => undefined,
  emit: jest.fn(
    (event: string, _payload: unknown, ack?: (response: unknown) => void) => {
      if (event === 'room:join') ack?.({ ok: true, data: { room: { id: 'r1' } } });
    },
  ),
};

jest.mock('../lib/socket', () => ({
  getSocket: () => socket,
  connectSocket: () => undefined,
}));

import { useRoomState, type UseRoomStateReturn } from '../lib/useRoomState';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT =
  true;

const openPage = async () => {
  let hook!: UseRoomStateReturn;
  const Probe = () => {
    hook = useRoomState('r1');
    return null;
  };
  const root = createRoot(document.createElement('div'));
  await act(async () => root.render(createElement(Probe)));
  return { hook: () => hook, close: () => act(async () => root.unmount()) };
};
const sent = () => socket.emit.mock.calls.map(([event]) => event);

beforeEach(() => socket.emit.mockClear());

it('tells the server when the page of the room is closed', async () => {
  const page = await openPage();
  expect(sent()).toEqual(['room:join']);
  await page.close();
  expect(sent()).toEqual(['room:join', 'room:away']);
  expect(socket.emit.mock.calls[1][1]).toEqual({ roomId: 'r1' });
});

it('does not repeat it for a player who has left the room', async () => {
  const page = await openPage();
  await act(async () => page.hook().leaveRoom());
  await page.close();
  expect(sent()).toEqual(['room:join', 'room:leave']);
});
