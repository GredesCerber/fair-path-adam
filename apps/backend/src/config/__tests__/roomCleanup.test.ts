/** @jest-environment node */
import { getRoomIdleTimeoutMinutes, getRoomIdleTimeoutMs } from '../roomCleanup';

describe('room cleanup config helpers', () => {
  const ORIGINAL_ENV = { ...process.env };

  afterEach(() => {
    process.env = { ...ORIGINAL_ENV };
  });

  it('falls back to default minutes when env variables are absent', () => {
    delete process.env.ROOM_AUTOCLEAN_IDLE_MINUTES;
    delete process.env.ROOM_IDLE_TIMEOUT_MS;

    expect(getRoomIdleTimeoutMinutes()).toBe(5);
    expect(getRoomIdleTimeoutMs()).toBe(5 * 60_000);
  });

  it('prefers ROOM_AUTOCLEAN_IDLE_MINUTES when provided', () => {
    process.env.ROOM_AUTOCLEAN_IDLE_MINUTES = '12';
    process.env.ROOM_IDLE_TIMEOUT_MS = '300000';

    expect(getRoomIdleTimeoutMinutes()).toBe(12);
  });

  it('derives minutes from ROOM_IDLE_TIMEOUT_MS when legacy minutes missing', () => {
    delete process.env.ROOM_AUTOCLEAN_IDLE_MINUTES;
    process.env.ROOM_IDLE_TIMEOUT_MS = (2.5 * 60_000).toString();

    expect(getRoomIdleTimeoutMinutes()).toBeCloseTo(2.5);
  });

  it('ignores invalid values and keeps defaults', () => {
    process.env.ROOM_AUTOCLEAN_IDLE_MINUTES = '-1';
    process.env.ROOM_IDLE_TIMEOUT_MS = 'not-a-number';

    expect(getRoomIdleTimeoutMinutes()).toBe(5);
  });
});
