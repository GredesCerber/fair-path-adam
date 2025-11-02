import type { Card } from '@prisma/client';
import { prisma } from '../lib/prisma';

export type CreateCardInput = Pick<Card, 'title' | 'body' | 'locale' | 'category'> & {
  difficulty?: number;
  tags?: string;
  pluginKey?: string | null;
  impactHonesty?: number;
  impactFairness?: number;
  impactResponsibility?: number;
  imageUrl?: string | null;
  payload?: Record<string, unknown>;
};

export type UpdateCardInput = Partial<CreateCardInput> & {
  id: string;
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
  imageUrl: true,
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
    imageUrl,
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
      imageUrl: imageUrl ?? null,
      payload: JSON.stringify(payload ?? {}),
    },
    select: cardSelect,
  });

  return deserializeCard(created);
}

export async function updateCard(input: UpdateCardInput) {
  const { id, ...updateData } = input;

  const data: Record<string, unknown> = {};
  
  if (updateData.title !== undefined) data.title = updateData.title;
  if (updateData.body !== undefined) data.body = updateData.body;
  if (updateData.locale !== undefined) data.locale = updateData.locale.toLowerCase();
  if (updateData.category !== undefined) data.category = updateData.category.toUpperCase();
  if (updateData.difficulty !== undefined) data.difficulty = updateData.difficulty;
  if (updateData.tags !== undefined) data.tags = updateData.tags;
  if (updateData.pluginKey !== undefined) data.pluginKey = updateData.pluginKey;
  if (updateData.impactHonesty !== undefined) data.impactHonesty = updateData.impactHonesty;
  if (updateData.impactFairness !== undefined) data.impactFairness = updateData.impactFairness;
  if (updateData.impactResponsibility !== undefined) data.impactResponsibility = updateData.impactResponsibility;
  if (updateData.imageUrl !== undefined) data.imageUrl = updateData.imageUrl;
  if (updateData.payload !== undefined) data.payload = JSON.stringify(updateData.payload);

  const updated = await prisma.card.update({
    where: { id },
    data,
    select: cardSelect,
  });

  return deserializeCard(updated);
}

export async function deleteCard(cardId: string) {
  await prisma.card.delete({
    where: { id: cardId },
  });
}

function deserializeCard(card: { payload: string | null } & Record<string, unknown>) {
  return {
    ...card,
    payload: typeof card.payload === 'string' && card.payload.trim().length > 0 ? JSON.parse(card.payload) : {},
  };
}
