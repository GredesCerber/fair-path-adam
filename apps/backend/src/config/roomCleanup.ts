const DEFAULT_IDLE_MINUTES = 5;
const DEFAULT_INTERVAL_MS = 60_000;
const DEFAULT_BATCH_LIMIT = 50;

function parsePositiveNumber(value?: string | null): number | null {
  if (!value) {
    return null;
  }

  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return null;
  }

  return parsed;
}

export function getRoomIdleTimeoutMinutes(): number {
  const minutes = parsePositiveNumber(process.env.ROOM_AUTOCLEAN_IDLE_MINUTES);
  if (minutes) {
    return minutes;
  }

  const millis = parsePositiveNumber(process.env.ROOM_IDLE_TIMEOUT_MS);
  if (millis) {
    return Math.max(1, millis / 60_000);
  }

  return DEFAULT_IDLE_MINUTES;
}

export function getRoomIdleTimeoutMs(): number {
  return getRoomIdleTimeoutMinutes() * 60_000;
}

export interface RoomCleanupSettings {
  enabled: boolean;
  intervalMs: number;
  batchLimit: number;
  idleTimeoutMinutes: number;
  idleTimeoutMs: number;
}

export function getRoomCleanupSettings(): RoomCleanupSettings {
  const idleTimeoutMinutes = getRoomIdleTimeoutMinutes();
  const intervalMs =
    parsePositiveNumber(process.env.ROOM_AUTOCLEAN_INTERVAL_MS) ??
    DEFAULT_INTERVAL_MS;
  const batchLimit =
    parsePositiveNumber(process.env.ROOM_AUTOCLEAN_BATCH_LIMIT) ??
    DEFAULT_BATCH_LIMIT;

  return {
    enabled: process.env.ROOM_AUTOCLEAN_ENABLED !== 'false',
    intervalMs: Math.max(1, Math.round(intervalMs)),
    batchLimit: Math.max(1, Math.round(batchLimit)),
    idleTimeoutMinutes,
    idleTimeoutMs: idleTimeoutMinutes * 60_000,
  };
}
