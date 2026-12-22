import './config/env';
import http from 'http';
import { createApp } from './app';
import { getJwtSecret } from './lib/jwt';
import { registerSocketServer } from './socket/server';
import { startRoomCleanupService } from './services/roomCleanupService';

// Fail at startup, not on the first sign-in, when the secret is missing.
getJwtSecret();

const server = http.createServer(createApp());
registerSocketServer(server);
startRoomCleanupService();

const port = Number(process.env.PORT ?? 4200);
server.listen(port, () => {
  process.stdout.write(
    `[backend] server running on http://localhost:${port}\n`,
  );
});

// @todo: add graceful shutdown for long-running game sessions.
