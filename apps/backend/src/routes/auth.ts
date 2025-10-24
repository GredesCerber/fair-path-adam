import type { Request, Response, NextFunction } from 'express';
import { Router } from 'express';
import jwt from 'jsonwebtoken';
import { createUser, authenticateUser } from '../services/authService';

const router = Router();

router.post('/register', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { email, password, displayName } = req.body as { email?: string; password?: string; displayName?: string };
    if (!email || !password) {
      return res.status(400).json({ error: 'email and password are required' });
    }

    const user = await createUser({ email, password, displayName });

    const jwtSecret = process.env.JWT_SECRET ?? 'dev-secret';
    const token = jwt.sign({ sub: user.id, email: user.email }, jwtSecret, { expiresIn: '7d' });

    return res.status(201).json({ user, accessToken: token });
  } catch (err: any) {
    if (err.message?.includes('Email already in use')) {
      return res.status(409).json({ error: 'email_in_use' });
    }
    next(err);
  }
});

router.post('/login', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { email, password } = req.body as { email?: string; password?: string };
    if (!email || !password) {
      return res.status(400).json({ error: 'email and password are required' });
    }

    const user = await authenticateUser(email, password);
    if (!user) {
      return res.status(401).json({ error: 'invalid_credentials' });
    }

    const jwtSecret = process.env.JWT_SECRET ?? 'dev-secret';
    const token = jwt.sign({ sub: user.id, email: user.email }, jwtSecret, { expiresIn: '7d' });

    return res.status(200).json({ user, accessToken: token });
  } catch (err) {
    next(err);
  }
});

export default router;

