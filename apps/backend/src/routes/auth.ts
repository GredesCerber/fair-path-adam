import type { Request, Response, NextFunction } from 'express';
import { randomUUID } from 'crypto';
import { Router } from 'express';
import { requireAuth } from '../middleware/auth';
import { isAdminUser } from '../lib/admin';
import {
  LIMITS,
  clearAttempts,
  refundAttempt,
  takeAttempt,
} from '../lib/rateLimit';
import { createUser, authenticateUser } from '../services/authService';
import { GUEST_EMAIL_DOMAIN, signAccessToken } from '../lib/jwt';

const router = Router();

const address = (req: Request) => req.ip ?? 'unknown';
const tooMany = (res: Response) =>
  res.status(429).json({ error: 'too_many_attempts' });

// A guest identity: the server picks the id and signs it, so it cannot be chosen.
router.post('/guest', (req: Request, res: Response) => {
  if (!takeAttempt(LIMITS.guestAddress, address(req))) return tooMany(res);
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
          .json({ error: 'email_and_password_required' });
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

      if (!takeAttempt(LIMITS.registerAddress, address(req))) {
        return tooMany(res);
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
          .json({ error: 'email_and_password_required' });
      }

      const account = `${address(req)} ${email.trim().toLowerCase()}`;
      if (
        !takeAttempt(LIMITS.loginAddress, address(req)) ||
        !takeAttempt(LIMITS.login, account)
      ) {
        return tooMany(res);
      }

      const user = await authenticateUser(email, password);
      if (!user) {
        return res.status(401).json({ error: 'invalid_credentials' });
      }

      refundAttempt(LIMITS.loginAddress, address(req));
      clearAttempts(LIMITS.login, account);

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

router.get('/me', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const user = req.user!;
    return res.status(200).json({
      id: user.id,
      email: user.email,
      isAdmin: await isAdminUser(user.id),
    });
  } catch (err) {
    next(err);
  }
});

export default router;
