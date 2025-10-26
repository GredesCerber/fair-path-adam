import type { Express, Request, Response } from 'express';
import { Router } from 'express';
import authRouter from './auth';
import cardsRouter from './cards';
import roomsRouter from './rooms';
import profileRouter from './profile';

// Register API routes
export function registerRoutes(app: Express) {
  const router = Router();

  router.get('/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok' });
  });

  // Auth routes
  router.use('/auth', authRouter);
  // Profile
  router.use('/profile', profileRouter);
  // Rooms
  router.use('/rooms', roomsRouter);
  // Cards
  router.use('/cards', cardsRouter);

  app.use('/api', router);
}
