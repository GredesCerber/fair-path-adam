import type http from 'http';
import { Server } from 'socket.io';

// Minimal Socket.IO bootstrap to unblock local development until full handlers exist.
export function registerSocketServer(server: http.Server) {
  const io = new Server(server, {
    cors: {
      origin: process.env.FRONTEND_URL ?? 'http://localhost:3000',
      credentials: true
    }
  });

  io.on('connection', (socket) => {
    socket.emit('connected', { ok: true });
  });
}
