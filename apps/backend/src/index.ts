import './config/env';
import http from 'http';
import express from 'express';
import cors from 'cors';
import { registerRoutes } from './routes';
import { registerSocketServer } from './socket/server';

const app = express();
app.use(cors({ origin: process.env.FRONTEND_URL ?? 'http://localhost:3000', credentials: true }));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

registerRoutes(app);

const server = http.createServer(app);
registerSocketServer(server);

const port = Number(process.env.PORT ?? 4000);
server.listen(port, () => {
  console.log(`[backend] server running on http://localhost:${port}`);
});

// @todo: add graceful shutdown for long-running game sessions.
