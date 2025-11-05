import type { Card, CardTranslation } from '@prisma/client';
import { prisma } from '../lib/prisma';
import type { Locale } from '@fairpath/shared';

export type CreateCardInput = {
  key: string;
  category: string;
  difficulty?: number;
  tags?: string;
  pluginKey?: string | null;
  impactHonesty?: number;
  impactFairness?: number;
  impactResponsibility?: number;
  imageUrl?: string | null;
  payload?: Record<string, unknown>;
  translations: Array<{
    locale: Locale;
    title: string;
    body: string;
  }>;
};

export type UpdateCardInput = {
  id: string;
  key?: string;
  category?: string;
  difficulty?: number;
  tags?: string;
  pluginKey?: string | null;
  impactHonesty?: number;
  impactFairness?: number;
  impactResponsibility?: number;
  imageUrl?: string | null;
  payload?: Record<string, unknown>;
  translations?: Array<{
    locale: Locale;
    title: string;
    body: string;
  }>;
};

export type CardWithTranslations = Card & {
  translations: CardTranslation[];
};

const cardSelect = {
  id: true,
  key: true,
  category: true,
  difficulty: true,
  impactHonesty: true,
  impactFairness: true,
  impactResponsibility: true,
  tags: true,
  pluginKey: true,
  imageUrl: true,
  payload: true,
  createdAt: true,
  updatedAt: true,
  translations: {
    select: {
      id: true,
      cardId: true,
      locale: true,
      title: true,
      body: true,
      createdAt: true,
      updatedAt: true,
    },
  },
} as const;

export async function listCards(
  filters: { locale?: string; category?: string } = {},
) {
  const { locale, category } = filters;
  const cards = await prisma.card.findMany({
    where: {
      category: category ? category.toUpperCase() : undefined,
      ...(locale
        ? {
            translations: {
              some: {
                locale: locale.toLowerCase(),
              },
            },
          }
        : {}),
    },
    orderBy: { createdAt: 'asc' },
    select: cardSelect,
  });

  return cards.map(deserializeCard);
}

export async function getCardById(cardId: string) {
  const card = await prisma.card.findUnique({
    where: { id: cardId },
    select: cardSelect,
  });
  return card ? deserializeCard(card) : null;
}

export async function getCardByKey(key: string) {
  const card = await prisma.card.findUnique({
    where: { key },
    select: cardSelect,
  });
  return card ? deserializeCard(card) : null;
}

export async function createCard(input: CreateCardInput) {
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
  } = input;

  const normalizedCategory = (category as string).toUpperCase();

  const created = await prisma.card.create({
    data: {
      key,
      category: normalizedCategory,
      difficulty: difficulty ?? 1,
      tags: tags ?? '',
      pluginKey: pluginKey ?? null,
      impactHonesty: impactHonesty ?? 0,
      impactFairness: impactFairness ?? 0,
      impactResponsibility: impactResponsibility ?? 0,
      imageUrl: imageUrl ?? null,
      payload: JSON.stringify(payload ?? {}),
      translations: {
        create: translations.map((t) => ({
          locale: t.locale.toLowerCase(),
          title: t.title,
          body: t.body,
        })),
      },
    },
    select: cardSelect,
  });

  return deserializeCard(created);
}

export async function updateCard(input: UpdateCardInput) {
  const { id, translations, ...updateData } = input;

  const data: Record<string, unknown> = {};

  if (updateData.key !== undefined) data.key = updateData.key;
  if (updateData.category !== undefined)
    data.category = updateData.category.toUpperCase();
  if (updateData.difficulty !== undefined)
    data.difficulty = updateData.difficulty;
  if (updateData.tags !== undefined) data.tags = updateData.tags;
  if (updateData.pluginKey !== undefined) data.pluginKey = updateData.pluginKey;
  if (updateData.impactHonesty !== undefined)
    data.impactHonesty = updateData.impactHonesty;
  if (updateData.impactFairness !== undefined)
    data.impactFairness = updateData.impactFairness;
  if (updateData.impactResponsibility !== undefined)
    data.impactResponsibility = updateData.impactResponsibility;
  if (updateData.imageUrl !== undefined) data.imageUrl = updateData.imageUrl;
  if (updateData.payload !== undefined)
    data.payload = JSON.stringify(updateData.payload);

  // Handle translations separately
  if (translations && translations.length > 0) {
    // Delete existing translations and create new ones
    await prisma.cardTranslation.deleteMany({
      where: { cardId: id },
    });

    await prisma.cardTranslation.createMany({
      data: translations.map((t) => ({
        cardId: id,
        locale: t.locale.toLowerCase(),
        title: t.title,
        body: t.body,
      })),
    });
  }

  const updated = await prisma.card.update({
    where: { id },
    data,
    select: cardSelect,
  });

  return deserializeCard(updated);
}

export async function deleteCard(cardId: string) {
  // Translations will be cascade deleted due to schema constraint
  await prisma.card.delete({
    where: { id: cardId },
  });
}

function deserializeCard<
  T extends { payload: string | null; tags?: string | string[] },
>(
  card: T,
): Omit<T, 'payload' | 'tags'> & {
  payload: Record<string, unknown>;
  tags: string[];
} {
  return {
    ...card,
    payload:
      typeof card.payload === 'string' && card.payload.trim().length > 0
        ? JSON.parse(card.payload)
        : {},
    tags:
      typeof card.tags === 'string'
        ? card.tags.split(',').filter(Boolean)
        : Array.isArray(card.tags)
          ? card.tags
          : [],
  } as Omit<T, 'payload' | 'tags'> & {
    payload: Record<string, unknown>;
    tags: string[];
  };
}
