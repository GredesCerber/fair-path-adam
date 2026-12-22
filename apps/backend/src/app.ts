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
      // Never the whole object: a body parser error carries the raw request,
      // passwords included.
      const { name, message, stack } = (error ?? {}) as Partial<Error>;
      console.error('[api]', stack ?? `${name}: ${message}`);
      const status = (error as { status?: number })?.status;
      res
        .status(status && status >= 400 && status < 500 ? status : 500)
        .json({ error: status === 400 ? 'invalid_request' : 'internal_error' });
    },
  );
  return app;
}
