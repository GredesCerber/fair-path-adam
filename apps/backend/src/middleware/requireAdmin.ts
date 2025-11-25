import type { NextFunction, Request, Response } from 'express';

let cachedAdminSet: Set<string> | null = null;

export function loadAdminEmails(): Set<string> {
  if (cachedAdminSet) {
    return cachedAdminSet;
  }

  const raw = process.env.ADMIN_EMAILS ?? '';
  const entries = raw
    .split(',')
    .map((value) => value.trim().toLowerCase())
    .filter((value) => value.length > 0);

  cachedAdminSet = new Set(entries);
  return cachedAdminSet;
}

export function requireAdmin(req: Request, res: Response, next: NextFunction) {
  if (!req.user) {
    return res.status(401).json({ error: 'unauthorized' });
  }

  const adminEmails = loadAdminEmails();
  if (adminEmails.size === 0) {
    return res.status(403).json({ error: 'admin_not_configured' });
  }

  const email = req.user.email.toLowerCase();
  if (!adminEmails.has(email)) {
    return res.status(403).json({ error: 'forbidden' });
  }

  return next();
}
