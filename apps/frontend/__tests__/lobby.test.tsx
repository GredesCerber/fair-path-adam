/**
 * @jest-environment jsdom
 */
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import type { RoomStatePayload } from '@fairpath/shared';

jest.mock('next-i18next/pages', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

import { Lobby } from '../components/game-flow/Lobby';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT =
  true;

it('shows the rating time that is saved for the room', async () => {
  const container = document.createElement('div');
  const root = createRoot(container);
  const room = {
    id: 'r1',
    hostId: 'u1',
    players: [],
    config: { reviewTimerSec: 120 },
  } as unknown as RoomStatePayload['room'];
  const done = async () => ({ ok: true });

  await act(async () =>
    root.render(
      createElement(Lobby, { room, isHost: false, onStart: done, onSave: done }),
    ),
  );

  const label = [...container.querySelectorAll('dt')].find(
    (item) => item.textContent === 'rooms.form.reviewTime',
  );
  expect(label?.nextElementSibling?.textContent).toBe('120');

  await act(async () => root.unmount());
});
