import { io, Socket } from 'socket.io-client';
import type {
  ClientToServerEvents,
  ServerToClientEvents,
} from '@fairpath/shared';
import { ACCESS_TOKEN_KEY, BACKEND_URL, getToken } from './identity';

type TypedSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

// Socket.IO's own pauses before it connects again.
const RECONNECT_PAUSE_MS = 1_000;
const RECONNECT_PAUSE_MAX_MS = 5_000;
const IDENTITY_PAUSE_MAX_MS = 30_000;

let socket: TypedSocket | null = null;
// How long to wait after the next identity request that fails.
let identityPause = RECONNECT_PAUSE_MS;

// One socket per tab: listeners and emits must always hit the same instance.
export function getSocket(): TypedSocket {
  if (!socket) {
    socket = io(BACKEND_URL, {
      transports: ['websocket', 'polling'],
      autoConnect: false,
      // Called on every (re)connection, so a new sign-in is picked up.
      auth: (send) => {
        const { io: manager } = getSocket();
        const { engine } = manager;
        getToken().then(
          (token) => {
            // Another connection has replaced this one and asks by itself.
            if (manager.engine !== engine) return;
            identityPause = RECONNECT_PAUSE_MS;
            manager.reconnectionDelay(RECONNECT_PAUSE_MS);
            manager.reconnectionDelayMax(RECONNECT_PAUSE_MAX_MS);
            send({ token });
          },
          (error: Error) => {
            if (manager.engine !== engine) return;
            // Without an identity the server refuses everything until a reload,
            // so drop the connection: Socket.IO reconnects after a pause and
            // asks again. Asking again does not help against the limit.
            if (error.message === 'too_many_attempts') {
              send({});
              return;
            }
            // Every connection that opens resets Socket.IO's own count of
            // attempts, so the growing pause is kept here.
            manager.reconnectionDelay(identityPause);
            manager.reconnectionDelayMax(IDENTITY_PAUSE_MAX_MS);
            identityPause = Math.min(identityPause * 2, IDENTITY_PAUSE_MAX_MS);
            engine.close();
          },
        );
      },
    });
  }
  return socket;
}

export function connectSocket(): void {
  const sock = getSocket();
  if (!sock.active) {
    sock.connect();
  }
}

// Store (or clear) the account token and reconnect under the new identity.
export function syncSocketAuthToken(token: string | null): void {
  if (typeof window === 'undefined') {
    return;
  }
  if (token) {
    window.localStorage.setItem(ACCESS_TOKEN_KEY, token);
  } else {
    window.localStorage.removeItem(ACCESS_TOKEN_KEY);
  }
  if (socket?.active) {
    socket.disconnect();
    socket.connect();
  }
}
