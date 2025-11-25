import type { NextFunction, Request, Response } from 'express';
import { loadAdminEmails } from './requireAdmin';

export function requireCardAccess(
	req: Request,
	res: Response,
	next: NextFunction,
) {
	if (!req.user) {
		return res.status(401).json({ error: 'unauthorized' });
	}

	const adminEmails = loadAdminEmails();
	if (!adminEmails.has(req.user.email.toLowerCase())) {
		return res.status(403).json({ error: 'forbidden' });
	}

	return next();
}
