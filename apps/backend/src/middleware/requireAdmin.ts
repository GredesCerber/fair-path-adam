import type { NextFunction, Request, Response } from 'express';
import { isAdminUser } from '../lib/admin';

export async function requireAdmin(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  if (!req.user) {
    return res.status(401).json({ error: 'unauthorized' });
  }
  try {
    if (!(await isAdminUser(req.user.id))) {
      return res.status(403).json({ error: 'forbidden' });
    }
    return next();
  } catch (error) {
    return next(error);
  }
}
