import type { Request, Response, NextFunction } from 'express';
import { extractAccessTokenFromHeaders, verifyAccessToken } from '../lib/jwt';

export type AuthenticatedUser = {
  id: string;
  email: string;
};

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  const token = extractAccessTokenFromHeaders({
    authorization: req.headers.authorization,
    cookie: req.headers.cookie,
  });
  if (!token) {
    return res.status(401).json({ error: 'unauthorized' });
  }

  try {
    const claims = verifyAccessToken(token);
    const authUser: AuthenticatedUser = {
      id: claims.userId,
      email: claims.email,
    };
    req.user = authUser;
    return next();
  } catch (error) {
    const code =
      typeof error === 'object' && error !== null && 'code' in error
        ? (error as { code?: string }).code
        : 'invalid_token';
    return res.status(401).json({ error: code ?? 'invalid_token' });
  }
}
