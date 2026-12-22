import { Router } from 'express';
import { requireAuth } from '../middleware/auth';
import { LIMITS, clearAttempts, takeAttempt } from '../lib/rateLimit';
import {
  getUserProfile,
  updateUserEmail,
  updateUserPassword,
  updateUserProfile,
} from '../services/profileService';

const router = Router();

router.use(requireAuth);

// Changing the e-mail or the password checks the current one, which a stolen
// token must not be able to guess.
router.put(['/email', '/password'], (req, res, next) => {
  const key = `profile ${req.user!.id}`;
  if (!takeAttempt(LIMITS.login, key)) {
    return res.status(429).json({ error: 'too_many_attempts' });
  }
  res.on('finish', () => {
    if (res.statusCode < 300) clearAttempts(LIMITS.login, key);
  });
  return next();
});

router.get('/', async (req, res, next) => {
  try {
    const profile = await getUserProfile(req.user!.id);
    if (!profile) {
      return res.status(404).json({ error: 'profile_not_found' });
    }
    return res.json({ profile });
  } catch (error) {
    next(error);
  }
});

router.put('/', async (req, res, next) => {
  try {
    const profile = await updateUserProfile(req.user!.id, req.body ?? {});
    return res.status(200).json({ profile });
  } catch (error: any) {
    if (typeof error?.statusCode === 'number') {
      return res.status(error.statusCode).json({ error: error.message });
    }
    next(error);
  }
});

router.put('/email', async (req, res, next) => {
  try {
    const { email, currentPassword } = req.body ?? {};
    if (!email || !currentPassword) {
      return res.status(400).json({ error: 'email_and_password_required' });
    }
    const profile = await updateUserEmail(req.user!.id, email, currentPassword);
    return res.status(200).json({ profile });
  } catch (error: any) {
    if (typeof error?.statusCode === 'number') {
      return res.status(error.statusCode).json({ error: error.message });
    }
    next(error);
  }
});

router.put('/password', async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body ?? {};
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ error: 'password_required' });
    }
    await updateUserPassword(req.user!.id, currentPassword, newPassword);
    return res.status(204).send();
  } catch (error: any) {
    if (typeof error?.statusCode === 'number') {
      return res.status(error.statusCode).json({ error: error.message });
    }
    next(error);
  }
});

export default router;
