import type { Express, Request, Response } from 'express';
import { Router } from 'express';
import authRouter from './auth';
import roomsRouter from './rooms';

// Register API routes
export function registerRoutes(app: Express) {
  const router = Router();

  router.get('/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok' });
  });

  // Auth routes
  router.use('/auth', authRouter);
  // Rooms
  router.use('/rooms', roomsRouter);

  app.use('/api', router);
}
