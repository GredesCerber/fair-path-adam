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
  const backend = process.env.NEXT_PUBLIC_BACKEND_URL || '';
  // connect to backend; allow same-origin if not provided
  socketClient = io(backend, {
    autoConnect: true,
    transports: ['websocket', 'polling']
  });
}

export { socketClient };

export default socketClient;
