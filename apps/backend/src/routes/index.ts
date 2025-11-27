import type { Express, Request, Response } from 'express';
import { Router } from 'express';
import authRouter from './auth';
import cardsRouter from './cards';
import roomsRouter from './rooms';
import profileRouter from './profile';
import feedbackRouter from './feedback';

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
  // Feedback
  router.use('/feedback', feedbackRouter);

  app.use('/api', router);
}
