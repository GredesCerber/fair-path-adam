import type { Request, Response, NextFunction } from 'express';
import { randomUUID } from 'crypto';
import { Router } from 'express';
import { requireAuth } from '../middleware/auth';
import { loadAdminEmails } from '../middleware/requireAdmin';
import { createUser, authenticateUser } from '../services/authService';
import { GUEST_EMAIL_DOMAIN, signAccessToken } from '../lib/jwt';

const router = Router();

// A guest identity: the server picks the id and signs it, so it cannot be chosen.
router.post('/guest', (_req: Request, res: Response) => {
  const userId = randomUUID();
  const accessToken = signAccessToken({
    sub: userId,
    email: `guest_${userId}${GUEST_EMAIL_DOMAIN}`,
  });
  return res.status(201).json({ userId, accessToken });
});

router.post(
  '/register',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { email, password, displayName } = req.body as {
        email?: string;
        password?: string;
        displayName?: string;
      };
      if (typeof email !== 'string' || typeof password !== 'string') {
        return res
          .status(400)
          .json({ error: 'email and password are required' });
      }
      if (!/^[^\s@]+@[^\s@]+$/.test(email.trim())) {
        return res.status(400).json({ error: 'invalid_email' });
      }
      if (email.trim().toLowerCase().endsWith(GUEST_EMAIL_DOMAIN)) {
        return res.status(400).json({ error: 'reserved_email' });
      }
      if (password.length < 8) {
        return res.status(400).json({ error: 'password_too_short' });
      }

      const user = await createUser({ email, password, displayName });
      const token = signAccessToken({ sub: user.id, email: user.email });

      return res.status(201).json({ user, accessToken: token });
    } catch (err: any) {
      if (err.message?.includes('Email already in use')) {
        return res.status(409).json({ error: 'email_in_use' });
      }
      next(err);
    }
  },
);

router.post(
  '/login',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { email, password } = req.body as {
        email?: string;
        password?: string;
      };
      if (typeof email !== 'string' || typeof password !== 'string') {
        return res
          .status(400)
          .json({ error: 'email and password are required' });
      }

      const user = await authenticateUser(email, password);
      if (!user) {
        return res.status(401).json({ error: 'invalid_credentials' });
      }

      const token = signAccessToken({ sub: user.id, email: user.email });

      return res.status(200).json({ user, accessToken: token });
    } catch (err) {
      next(err);
    }
  },
);

router.post('/refresh', requireAuth, (req: Request, res: Response) => {
  const user = req.user!;
  const token = signAccessToken({ sub: user.id, email: user.email });
  return res.status(200).json({ accessToken: token });
});

// Check if current user is admin
router.get('/me', requireAuth, (req: Request, res: Response) => {
  const user = req.user!;
  const adminEmails = loadAdminEmails();
  const isAdmin = adminEmails.has(user.email.toLowerCase());
  return res.status(200).json({ 
    id: user.id, 
    email: user.email, 
    isAdmin 
  });
});

export default router;
