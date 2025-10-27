import type { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

export type AuthenticatedUser = {
  id: string;
  email: string;
};

function extractToken(req: Request): string | null {
  const authorization = req.headers.authorization;
  if (authorization?.startsWith('Bearer ')) {
    return authorization.slice('Bearer '.length);
  }

  const cookiesHeader = req.headers.cookie;
  if (!cookiesHeader) {
    return null;
  }

  const cookies = Object.fromEntries(
    cookiesHeader
      .split(';')
      .map((part) => part.trim())
      .filter((part) => part.length > 0)
      .map((part) => {
        const [key, ...valueParts] = part.split('=');
        return [key, valueParts.join('=')];
      })
  );

  const token = cookies.accessToken ?? cookies['access-token'];
  if (typeof token !== 'string' || token.length === 0) {
    return null;
  }

  try {
    return decodeURIComponent(token);
  } catch {
    return token;
  }
}

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  const token = extractToken(req);
  if (!token) {
    return res.status(401).json({ error: 'unauthorized' });
  }

  try {
    const jwtSecret = process.env.JWT_SECRET ?? 'dev-secret';
    const payload = jwt.verify(token, jwtSecret) as { sub?: string; email?: string };

    if (!payload?.sub || !payload?.email) {
      return res.status(401).json({ error: 'unauthorized' });
    }

  const authUser: AuthenticatedUser = { id: String(payload.sub), email: String(payload.email) };
  req.user = authUser;
    return next();
  } catch (error) {
    return res.status(401).json({ error: 'invalid_token' });
  }
}
