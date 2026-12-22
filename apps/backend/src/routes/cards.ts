import { Router } from 'express';
import type { Locale } from '@fairpath/shared';
import { attachAuthUser, requireAuth } from '../middleware/auth';
import { requireAdmin } from '../middleware/requireAdmin';
import {
  createCard,
  deleteCard,
  getCardById,
  getCardByKey,
  listCards,
  updateCard,
} from '../services/cardService';

const router = Router();

// Reading cards is public, so what the bot answers to them is left out.
function publicCard<T extends { payload: Record<string, unknown> }>(card: T): T {
  const { botAnswer: _hidden, ...payload } = card.payload;
  return { ...card, payload };
}
const allowedCategories = new Set(['HONESTY', 'FAIRNESS', 'RESPONSIBILITY']);
const allowedLocales = new Set(['en', 'ru', 'kk']);

// GET endpoints are public (with optional auth for future features)
router.get('/', attachAuthUser, async (req, res, next) => {
  try {
    const { locale, category } = req.query;
    const categoryFilter =
      typeof category === 'string' ? category.toUpperCase() : undefined;
    if (categoryFilter && !allowedCategories.has(categoryFilter)) {
      return res.status(400).json({ error: 'invalid_category' });
    }

    const localeFilter =
      typeof locale === 'string' ? locale.toLowerCase() : undefined;
    if (localeFilter && !allowedLocales.has(localeFilter)) {
      return res.status(400).json({ error: 'invalid_locale' });
    }

    const cards = await listCards({
      locale: localeFilter,
      category: categoryFilter,
    });

    res.json({ cards: cards.map(publicCard) });
  } catch (error) {
    next(error);
  }
});

router.get('/:cardId', attachAuthUser, async (req, res, next) => {
  try {
    const card = await getCardById(req.params.cardId);
    if (!card) {
      return res.status(404).json({ error: 'card_not_found' });
    }
    res.json({ card: publicCard(card) });
  } catch (error) {
    next(error);
  }
});

router.get('/by-key/:key', attachAuthUser, async (req, res, next) => {
  try {
    const card = await getCardByKey(req.params.key);
    if (!card) {
      return res.status(404).json({ error: 'card_not_found' });
    }
    res.json({ card: publicCard(card) });
  } catch (error) {
    next(error);
  }
});

router.post('/', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const {
      key,
      category,
      difficulty,
      tags,
      pluginKey,
      impactHonesty,
      impactFairness,
      impactResponsibility,
      imageUrl,
      payload,
      translations,
    } = req.body as Record<string, unknown>;

    if (typeof key !== 'string' || typeof category !== 'string') {
      return res.status(400).json({ error: 'missing_required_fields' });
    }

    if (!Array.isArray(translations) || translations.length === 0) {
      return res.status(400).json({ error: 'translations_required' });
    }

    // Validate translations
    for (const t of translations) {
      if (
        typeof t !== 'object' ||
        typeof t.locale !== 'string' ||
        typeof t.title !== 'string' ||
        typeof t.body !== 'string'
      ) {
        return res.status(400).json({ error: 'invalid_translation_format' });
      }
      if (!allowedLocales.has(t.locale)) {
        return res.status(400).json({ error: 'invalid_locale' });
      }
    }

    const normalizedCategory = category.toUpperCase();
    if (!allowedCategories.has(normalizedCategory)) {
      return res.status(400).json({ error: 'invalid_category' });
    }

    const card = await createCard({
      key,
      category: normalizedCategory,
      difficulty: typeof difficulty === 'number' ? difficulty : undefined,
      tags: typeof tags === 'string' ? tags : undefined,
      pluginKey: typeof pluginKey === 'string' ? pluginKey : null,
      impactHonesty:
        typeof impactHonesty === 'number' ? impactHonesty : undefined,
      impactFairness:
        typeof impactFairness === 'number' ? impactFairness : undefined,
      impactResponsibility:
        typeof impactResponsibility === 'number'
          ? impactResponsibility
          : undefined,
      imageUrl: typeof imageUrl === 'string' ? imageUrl : null,
      payload:
        typeof payload === 'object' && payload !== null
          ? (payload as Record<string, unknown>)
          : undefined,
      translations: translations as Array<{
        locale: Locale;
        title: string;
        body: string;
      }>,
    });

    res.status(201).json({ card });
  } catch (error) {
    next(error);
  }
});

router.put('/:cardId', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const {
      key,
      category,
      difficulty,
      tags,
      pluginKey,
      impactHonesty,
      impactFairness,
      impactResponsibility,
      imageUrl,
      payload,
      translations,
    } = req.body as Record<string, unknown>;

    const updateData: Record<string, unknown> = { id: req.params.cardId };

    if (typeof key === 'string') updateData.key = key;
    if (typeof category === 'string') {
      const normalizedCategory = category.toUpperCase();
      if (!allowedCategories.has(normalizedCategory)) {
        return res.status(400).json({ error: 'invalid_category' });
      }
      updateData.category = normalizedCategory;
    }
    if (typeof difficulty === 'number') updateData.difficulty = difficulty;
    if (typeof tags === 'string') updateData.tags = tags;
    if (typeof pluginKey === 'string' || pluginKey === null)
      updateData.pluginKey = pluginKey;
    if (typeof impactHonesty === 'number')
      updateData.impactHonesty = impactHonesty;
    if (typeof impactFairness === 'number')
      updateData.impactFairness = impactFairness;
    if (typeof impactResponsibility === 'number')
      updateData.impactResponsibility = impactResponsibility;
    if (typeof imageUrl === 'string' || imageUrl === null)
      updateData.imageUrl = imageUrl;
    if (typeof payload === 'object' && payload !== null)
      updateData.payload = payload as Record<string, unknown>;

    if (Array.isArray(translations)) {
      // Validate translations
      for (const t of translations) {
        if (
          typeof t !== 'object' ||
          typeof t.locale !== 'string' ||
          typeof t.title !== 'string' ||
          typeof t.body !== 'string'
        ) {
          return res.status(400).json({ error: 'invalid_translation_format' });
        }
        if (!allowedLocales.has(t.locale)) {
          return res.status(400).json({ error: 'invalid_locale' });
        }
      }
      updateData.translations = translations as Array<{
        locale: Locale;
        title: string;
        body: string;
      }>;
    }

    const card = await updateCard(updateData as { id: string });

    res.json({ card });
  } catch (error) {
    next(error);
  }
});

router.delete('/:cardId', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    await deleteCard(req.params.cardId);
    res.status(204).send();
  } catch (error) {
    next(error);
  }
});

export default router;
