import { io, Socket } from 'socket.io-client';
import type {
  ClientToServerEvents,
  ServerToClientEvents,
} from '@fairpath/shared';
import { ACCESS_TOKEN_KEY, BACKEND_URL, getToken } from './identity';

type TypedSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

let socket: TypedSocket | null = null;

// One socket per tab: listeners and emits must always hit the same instance.
export function getSocket(): TypedSocket {
  if (!socket) {
    socket = io(BACKEND_URL, {
      transports: ['websocket', 'polling'],
      autoConnect: false,
      // Called on every (re)connection, so a new sign-in is picked up.
      auth: (send) => {
        getToken().then(
          (token) => send({ token }),
          (error: Error) => {
            // Without an identity the server refuses everything until a reload,
            // so drop the connection: Socket.IO reconnects after a pause and
            // asks again. Asking again does not help against the limit.
            if (error.message === 'too_many_attempts') send({});
            else getSocket().io.engine.close();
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
