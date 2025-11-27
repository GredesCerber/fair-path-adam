import { Router } from 'express';
import { attachAuthUser } from '../middleware/auth';
import { createFeedback, listFeedback } from '../services/feedbackService';

const router = Router();

router.use(attachAuthUser);

router.get('/', async (req, res, next) => {
  try {
    const { limit, cursor } = req.query;
    const parsedLimit =
      typeof limit === 'string' ? Number.parseInt(limit, 10) : undefined;
    const cursorId = typeof cursor === 'string' ? cursor : undefined;

    const result = await listFeedback({
      limit: Number.isFinite(parsedLimit) ? parsedLimit : undefined,
      cursor: cursorId ?? null,
    });

    res.json({
      feedback: result.items,
      nextCursor: result.nextCursor,
      totalCount: result.totalCount,
      averageRating: result.averageRating,
    });
  } catch (error) {
    next(error);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const { message, rating, authorName } = req.body as Record<string, unknown>;

    if (typeof message !== 'string' || !message.trim()) {
      return res.status(400).json({ error: 'message_required' });
    }

    const trimmedMessage = message.trim();
    if (trimmedMessage.length < 10) {
      return res.status(400).json({ error: 'message_too_short' });
    }
    if (trimmedMessage.length > 2000) {
      return res.status(400).json({ error: 'message_too_long' });
    }

    let numericRating: number | null = null;
    if (typeof rating !== 'undefined') {
      if (typeof rating === 'number') {
        numericRating = rating;
      } else if (typeof rating === 'string' && rating.trim() !== '') {
        const parsed = Number.parseInt(rating, 10);
        if (Number.isFinite(parsed)) {
          numericRating = parsed;
        } else {
          return res.status(400).json({ error: 'invalid_rating' });
        }
      } else if (rating !== null) {
        return res.status(400).json({ error: 'invalid_rating' });
      }
    }

    const normalizedAuthorName =
      typeof authorName === 'string' ? authorName.trim().slice(0, 80) : undefined;

    const feedback = await createFeedback({
      message: trimmedMessage,
      rating: numericRating,
      userId: req.user?.id ?? null,
      authorName: normalizedAuthorName,
    });

    res.status(201).json({ feedback });
  } catch (error) {
    next(error);
  }
});

export default router;
