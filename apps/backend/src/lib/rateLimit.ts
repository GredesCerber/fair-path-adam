// Fixed-window counters of sign-in and password attempts, kept in memory: the
// server runs as a single instance, and a restart forgetting them is acceptable.

const WINDOW_MS = 15 * 60_000;
const MAX_KEYS = 10_000;

const windows = new Map<string, { count: number; resetAt: number }>();

export type Limit = { env: string; fallback: number };

export const LIMITS = {
  login: { env: 'RATE_LIMIT_LOGIN', fallback: 10 },
  loginAddress: { env: 'RATE_LIMIT_LOGIN_IP', fallback: 50 },
  registerAddress: { env: 'RATE_LIMIT_REGISTER_IP', fallback: 20 },
  guestAddress: { env: 'RATE_LIMIT_GUEST_IP', fallback: 120 },
  roomPassword: { env: 'RATE_LIMIT_ROOM_PASSWORD', fallback: 10 },
  roomPasswordAddress: { env: 'RATE_LIMIT_ROOM_PASSWORD_IP', fallback: 50 },
} satisfies Record<string, Limit>;

/**
 * Counts one attempt and says whether it is still allowed. The attempt is counted
 * before the password is checked, so parallel requests cannot slip past.
 */
export function takeAttempt(limit: Limit, key: string, now = Date.now()): boolean {
  const id = `${limit.env}:${key}`;
  let entry = windows.get(id);
  if (!entry || entry.resetAt <= now) {
    if (windows.size >= MAX_KEYS) prune(now);
    entry = { count: 0, resetAt: now + WINDOW_MS };
    windows.set(id, entry);
  }
  entry.count += 1;
  return entry.count <= (Number(process.env[limit.env]) || limit.fallback);
}

/** A correct password gives the attempt back. */
export function refundAttempt(limit: Limit, key: string): void {
  const entry = windows.get(`${limit.env}:${key}`);
  if (entry && entry.count > 0) entry.count -= 1;
}

export function clearAttempts(limit: Limit, key: string): void {
  windows.delete(`${limit.env}:${key}`);
}

function prune(now: number): void {
  for (const [id, entry] of windows) {
    if (entry.resetAt <= now) windows.delete(id);
  }
  // Still full of live entries: forget the oldest.
  for (const id of windows.keys()) {
    if (windows.size < MAX_KEYS) break;
    windows.delete(id);
  }
}
