import { Router } from 'express';
import { requireAuth } from '../middleware/auth';
import { requireAdmin } from '../middleware/requireAdmin';
import { createCard, getCardById, listCards } from '../services/cardService';

const router = Router();
const allowedCategories = new Set(['HONESTY', 'FAIRNESS', 'RESPONSIBILITY']);

router.get('/', async (req, res, next) => {
  try {
    const { locale, category } = req.query;
    const categoryFilter = typeof category === 'string' ? category.toUpperCase() : undefined;
    if (categoryFilter && !allowedCategories.has(categoryFilter)) {
      return res.status(400).json({ error: 'invalid_category' });
    }

    const cards = await listCards({
      locale: typeof locale === 'string' ? locale : undefined,
      category: categoryFilter,
    });

    res.json({ cards });
  } catch (error) {
    next(error);
  }
});

router.get('/:cardId', async (req, res, next) => {
  try {
    const card = await getCardById(req.params.cardId);
    if (!card) {
      return res.status(404).json({ error: 'card_not_found' });
    }
    res.json({ card });
  } catch (error) {
    next(error);
  }
});

router.post('/', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const { title, body, locale, category, difficulty, tags, pluginKey, impactHonesty, impactFairness, impactResponsibility, payload } = req.body as Record<string, unknown>;

    if (typeof title !== 'string' || typeof body !== 'string' || typeof locale !== 'string' || typeof category !== 'string') {
      return res.status(400).json({ error: 'missing_required_fields' });
    }

    const normalizedCategory = category.toUpperCase();
    if (!allowedCategories.has(normalizedCategory)) {
      return res.status(400).json({ error: 'invalid_category' });
    }

    const card = await createCard({
      title,
      body,
      locale,
      category: normalizedCategory,
      difficulty: typeof difficulty === 'number' ? difficulty : undefined,
      tags: typeof tags === 'string' ? tags : undefined,
      pluginKey: typeof pluginKey === 'string' ? pluginKey : null,
      impactHonesty: typeof impactHonesty === 'number' ? impactHonesty : undefined,
      impactFairness: typeof impactFairness === 'number' ? impactFairness : undefined,
      impactResponsibility: typeof impactResponsibility === 'number' ? impactResponsibility : undefined,
      payload: typeof payload === 'object' && payload !== null ? (payload as Record<string, unknown>) : undefined,
    });

    res.status(201).json({ card });
  } catch (error) {
    next(error);
  }
});

export default router;