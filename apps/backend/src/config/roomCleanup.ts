const DEFAULT_IDLE_MINUTES = 5;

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
