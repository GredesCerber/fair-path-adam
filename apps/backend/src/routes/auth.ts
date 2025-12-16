import type { Request, Response, NextFunction } from 'express';
import { Router } from 'express';
import jwt from 'jsonwebtoken';
import type { SignOptions } from 'jsonwebtoken';
import { requireAuth } from '../middleware/auth';
import { loadAdminEmails } from '../middleware/requireAdmin';
import { createUser, authenticateUser } from '../services/authService';

const router = Router();

function signAccessToken(payload: { sub: string; email: string }) {
  const jwtSecret = process.env.JWT_SECRET ?? 'dev-secret';
  const expiresIn = (process.env.JWT_EXPIRES_IN ??
    '7d') as SignOptions['expiresIn'];
  return jwt.sign(payload, jwtSecret, { expiresIn });
}

router.post(
  '/register',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { email, password, displayName } = req.body as {
        email?: string;
        password?: string;
        displayName?: string;
      };
      if (!email || !password) {
        return res
          .status(400)
          .json({ error: 'email and password are required' });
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
      if (!email || !password) {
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
