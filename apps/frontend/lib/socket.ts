import { io, Socket } from 'socket.io-client';

// Expose a simple socket client that is safe for SSR/builds.
// - On the server (or during Next.js build) this exports a no-op stub so imports don't break.
// - In the browser it connects to NEXT_PUBLIC_BACKEND_URL (falls back to same origin).

type AnySocket = Socket | {
  emit: (...args: any[]) => void;
  on: (...args: any[]) => void;
  off: (...args: any[]) => void;
  disconnect: () => void;
};

const storageKey = 'fairpath:userId';

function ensureUserId(): string {
  if (typeof window === 'undefined') {
    return 'anonymous';
  }

  try {
    const existing = window.localStorage.getItem(storageKey);
    if (existing && existing.trim().length > 0) {
      return existing;
    }
    const generated = window.crypto?.randomUUID?.() ?? `guest-${Math.random().toString(36).slice(2, 10)}`;
    window.localStorage.setItem(storageKey, generated);
    return generated;
  } catch (error) {
    // localStorage might be blocked (Safari private mode, etc.). Fall back to an in-memory ID.
    return `guest-${Math.random().toString(36).slice(2, 10)}`;
  }
}

let socketUserId: string | null = null;
let socketClient: AnySocket;

if (typeof window === 'undefined') {
  // SSR / build: provide a safe no-op implementation
  const noop = () => {};
  socketClient = {
    emit: noop,
    on: noop,
    off: noop,
    disconnect: noop
  };
} else {
  socketUserId = ensureUserId();
  const backend = process.env.NEXT_PUBLIC_BACKEND_URL || '';
  // connect to backend; allow same-origin if not provided
  socketClient = io(backend, {
    autoConnect: true,
    transports: ['websocket', 'polling'],
    auth: { userId: socketUserId }
  });
}

export { socketClient, socketUserId };

export default socketClient;
