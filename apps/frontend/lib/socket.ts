import { io, Socket } from 'socket.io-client';
import type {
  ClientToServerEvents,
  ServerToClientEvents,
} from '@fairpath/shared';

// Expose a simple socket client that is safe for SSR/builds.
// - On the server (or during Next.js build) this exports a no-op stub so imports don't break.
// - In the browser it connects to NEXT_PUBLIC_BACKEND_URL (falls back to same origin).

type TypedSocket = Socket<ServerToClientEvents, ClientToServerEvents>;
type AnySocket = Pick<TypedSocket, 'emit' | 'on' | 'off' | 'disconnect'>;

const storageKey = 'fairpath:userId';
const accessTokenKey = 'accessToken';

function persistUserId(value: string | null) {
  if (typeof window === 'undefined') {
    return;
  }
  try {
    if (value && value.trim().length > 0) {
      window.localStorage.setItem(storageKey, value.trim());
    } else {
      window.localStorage.removeItem(storageKey);
    }
  } catch {
    // ignore storage errors (e.g. private mode)
  }
}

function ensureUserId(): string {
  if (typeof window === 'undefined') {
    return 'anonymous';
  }

  try {
    const existing = window.localStorage.getItem(storageKey);
    if (existing && existing.trim().length > 0) {
      return existing;
    }
    const generated =
      window.crypto?.randomUUID?.() ??
      `guest-${Math.random().toString(36).slice(2, 10)}`;
    window.localStorage.setItem(storageKey, generated);
    return generated;
  } catch (error) {
    // localStorage might be blocked (Safari private mode, etc.). Fall back to an in-memory ID.
    return `guest-${Math.random().toString(36).slice(2, 10)}`;
  }
}

function getStoredAccessToken(): string | null {
  if (typeof window === 'undefined') {
    return null;
  }
  try {
    const token = window.localStorage.getItem(accessTokenKey);
    return token && token.trim().length > 0 ? token : null;
  } catch {
    return null;
  }
}

function buildAuthPayload(userId: string | null): Record<string, unknown> {
  const payload: Record<string, unknown> = {};
  if (userId && userId.trim().length > 0) {
    payload.userId = userId.trim();
  }
  const token = getStoredAccessToken();
  if (token) {
    payload.token = token;
  }
  return payload;
}

function reconnectWithAuth(client: TypedSocket | AnySocket | undefined) {
  if (!client || typeof client !== 'object') {
    return;
  }
  try {
    if ('disconnect' in client && typeof client.disconnect === 'function') {
      client.disconnect();
    }
    if ('connect' in client && typeof client.connect === 'function') {
      client.connect();
    }
  } catch {
    // ignore reconnect errors (offline/private mode)
  }
}

let socketUserId: string | null = null;
let socketClient: TypedSocket | AnySocket;

if (typeof window === 'undefined') {
  // SSR / build: provide a safe no-op implementation
  const noop = () => {};
  socketClient = {
    emit: noop,
    on: noop,
    off: noop,
    disconnect: noop,
  } as unknown as TypedSocket;
} else {
  socketUserId = ensureUserId();
  const explicitBackend = (process.env.NEXT_PUBLIC_BACKEND_URL ?? '').trim();
  let resolvedBackend = explicitBackend;

  if (!resolvedBackend) {
    const isDev = process.env.NODE_ENV !== 'production';
    if (isDev) {
      // Prefer the backend dev server when running Next locally on :3000.
      resolvedBackend = 'http://localhost:4250';
    } else {
      resolvedBackend = window.location.origin;
    }
  }

  socketClient = io(resolvedBackend, {
    autoConnect: true,
    transports: ['websocket', 'polling'],
    auth: buildAuthPayload(socketUserId),
  }) as TypedSocket;
}

const typedSocket = socketClient as TypedSocket;

export function syncSocketUserId(nextUserId: string | null | undefined) {
  if (typeof window === 'undefined') {
    socketUserId = nextUserId ?? socketUserId;
    return;
  }

  const normalized =
    nextUserId && nextUserId.trim().length > 0 ? nextUserId.trim() : null;
  const current = socketUserId ?? null;

  if (normalized === current) {
    persistUserId(normalized);
    return;
  }

  persistUserId(normalized);
  socketUserId = normalized;

  const client = socketClient as TypedSocket;
  if (client && typeof client === 'object') {
    const auth = { ...(client.auth ?? {}) } as Record<string, unknown>;
    if (normalized) {
      auth.userId = normalized;
    } else {
      delete auth.userId;
    }
    client.auth = auth;
    reconnectWithAuth(client);
  }
}

export function getSocketUserId(): string | null {
  return socketUserId;
}

export function syncSocketAuthToken(nextToken: string | null | undefined) {
  if (typeof window !== 'undefined') {
    try {
      if (nextToken && nextToken.trim().length > 0) {
        window.localStorage.setItem(accessTokenKey, nextToken.trim());
      } else {
        window.localStorage.removeItem(accessTokenKey);
      }
    } catch {
      // ignore storage errors
    }
  }

  const client = socketClient as TypedSocket;
  if (client && typeof client === 'object') {
    const auth = { ...(client.auth ?? {}) } as Record<string, unknown>;
    if (nextToken && nextToken.trim().length > 0) {
      auth.token = nextToken.trim();
    } else {
      delete auth.token;
    }
    client.auth = auth;
    reconnectWithAuth(client);
  }
}

export { typedSocket as socketClient, socketUserId };

export default typedSocket;
