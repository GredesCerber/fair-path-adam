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
  // The client translates codes; details stay in the server log.
  app.use(
    (
      error: unknown,
      _req: express.Request,
      res: express.Response,
      _next: express.NextFunction,
    ) => {
      console.error('[api]', error);
      const status = (error as { status?: number })?.status;
      res
        .status(status && status >= 400 && status < 500 ? status : 500)
        .json({ error: status === 400 ? 'invalid_request' : 'internal_error' });
    },
  );
  return app;
}
