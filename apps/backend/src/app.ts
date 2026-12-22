import express from 'express';
import cors from 'cors';
import { registerRoutes } from './routes';
import { frontendOrigin } from './config/origin';

export function createApp() {
  const app = express();
  app.use(cors({ origin: frontendOrigin(), credentials: true }));
  app.use(express.urlencoded({ extended: true }));
  app.use(express.json({ limit: '100kb' }));
  registerRoutes(app);
  return app;
}
