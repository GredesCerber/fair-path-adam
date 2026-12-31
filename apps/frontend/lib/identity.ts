// Who this browser is: a signed-in account, or a guest identity issued by the server.
// The server only trusts signed tokens, so the client never invents a user id.
export const ACCESS_TOKEN_KEY = 'accessToken';
const GUEST_TOKEN_KEY = 'fairpath:guestToken';

export const BACKEND_URL =
  process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:4200';

type Claims = { sub?: string; exp?: number };

function decode(token: string): Claims | null {
  try {
    const part = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(window.atob(part)) as Claims;
  } catch {
    return null;
  }
}

function isValid(token: string): boolean {
  const claims = decode(token);
  return Boolean(
    claims?.sub && (!claims.exp || claims.exp * 1000 > Date.now()),
  );
}

function readValid(key: string): string | null {
  const token = window.localStorage.getItem(key);
  if (!token) return null;
  if (isValid(token)) return token;
  window.localStorage.removeItem(key);
  return null;
}

/** Whether this browser holds a valid account token (a guest is not signed in). */
export function isSignedIn(): boolean {
  return readValid(ACCESS_TOKEN_KEY) !== null;
}

let pendingGuest: Promise<string> | null = null;
// A guest token that the browser refused to store; it lasts until a reload.
let unstoredGuest: string | null = null;

async function requestGuestToken(): Promise<string> {
  const response = await fetch(`${BACKEND_URL}/api/auth/guest`, {
    method: 'POST',
  });
  if (!response.ok) {
    throw new Error(
      response.status === 429 ? 'too_many_attempts' : 'guest_identity_failed',
    );
  }
  const data = (await response.json()) as { accessToken: string };
  try {
    window.localStorage.setItem(GUEST_TOKEN_KEY, data.accessToken);
  } catch {
    unstoredGuest = data.accessToken;
  }
  return data.accessToken;
}

export async function getToken(): Promise<string> {
  const existing = readValid(ACCESS_TOKEN_KEY) ?? readValid(GUEST_TOKEN_KEY);
  if (existing) return existing;
  if (unstoredGuest && isValid(unstoredGuest)) return unstoredGuest;
  pendingGuest ??= requestGuestToken().finally(() => {
    pendingGuest = null;
  });
  return pendingGuest;
}

export async function getUserId(): Promise<string | null> {
  return decode(await getToken())?.sub ?? null;
}
