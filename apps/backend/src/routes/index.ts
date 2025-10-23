import type { Express, Request, Response } from 'express';
import { Router } from 'express';

// Temporary placeholder routes until real endpoints are implemented.
export function registerRoutes(app: Express) {
  const router = Router();

  router.get('/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok' });
  });

  app.use('/api', router);
}
