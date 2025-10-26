import type { Card } from '@prisma/client';
import { prisma } from '../lib/prisma';

export type CreateCardInput = Pick<Card, 'title' | 'body' | 'locale' | 'category'> & {
  difficulty?: number;
  tags?: string;
  pluginKey?: string | null;
  impactHonesty?: number;
  impactFairness?: number;
  impactResponsibility?: number;
  payload?: Record<string, unknown>;
};

const cardSelect = {
  id: true,
  title: true,
  body: true,
  locale: true,
  category: true,
  difficulty: true,
  impactHonesty: true,
  impactFairness: true,
  impactResponsibility: true,
  tags: true,
  pluginKey: true,
  payload: true,
  createdAt: true,
} as const;

export async function listCards(filters: { locale?: string; category?: string } = {}) {
  const { locale, category } = filters;
  const cards = await prisma.card.findMany({
    where: {
      locale: locale ? locale.toLowerCase() : undefined,
      category: category ? category.toUpperCase() : undefined,
    },
    orderBy: { createdAt: 'asc' },
    select: cardSelect,
  });

  return cards.map(deserializeCard);
}

export async function getCardById(cardId: string) {
  const card = await prisma.card.findUnique({ where: { id: cardId }, select: cardSelect });
  return card ? deserializeCard(card) : null;
}

export async function createCard(input: CreateCardInput) {
  const {
    title,
    body,
    locale,
    category,
    difficulty,
    tags,
    pluginKey,
    impactHonesty,
    impactFairness,
    impactResponsibility,
    payload,
  } = input;

  const normalizedCategory = (category as string).toUpperCase();

  const created = await prisma.card.create({
    data: {
      title,
      body,
      locale: locale.toLowerCase(),
      category: normalizedCategory,
      difficulty: difficulty ?? 1,
      tags: tags ?? '',
      pluginKey: pluginKey ?? null,
      impactHonesty: impactHonesty ?? 0,
      impactFairness: impactFairness ?? 0,
      impactResponsibility: impactResponsibility ?? 0,
      payload: JSON.stringify(payload ?? {}),
    },
    select: cardSelect,
  });

  return deserializeCard(created);
}

function deserializeCard(card: { payload: string | null } & Record<string, unknown>) {
  return {
    ...card,
    payload: typeof card.payload === 'string' && card.payload.trim().length > 0 ? JSON.parse(card.payload) : {},
  };
}
