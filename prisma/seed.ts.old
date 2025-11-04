/// <reference types="node" />

import { readFile } from 'fs/promises';
import path from 'path';

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function seedCards() {
  const cardsFilePath = path.resolve(process.cwd(), 'prisma', 'data', 'cards.seed.json');
  const raw = await readFile(cardsFilePath, 'utf-8');
  const cards = JSON.parse(raw) as Array<{
    title: string;
    prompt: string;
    category: string;
    locale?: string;
    difficulty?: number;
    tags?: string[];
    imageUrl?: string | null;
    impact?: {
      honesty?: number;
      fairness?: number;
      responsibility?: number;
    };
    pluginKey?: string | null;
    payload?: Record<string, unknown>;
  }>;

  if (!Array.isArray(cards) || cards.length === 0) {
    console.warn('No cards found in seed file, skipping card seeding.');
    return;
  }

  for (const card of cards) {
    const locale = (card.locale ?? 'ru').toLowerCase();
    const tags = Array.isArray(card.tags) ? card.tags.join(',') : '';
    const impactHonesty = card.impact?.honesty ?? 0;
    const impactFairness = card.impact?.fairness ?? 0;
    const impactResponsibility = card.impact?.responsibility ?? 0;
    const payload = card.payload ?? {};
    const category = card.category.toUpperCase();
    const imageUrl = card.imageUrl ?? null;

    await prisma.card.upsert({
      where: {
        title_locale: {
          title: card.title,
          locale,
        },
      },
      create: {
        title: card.title,
        body: card.prompt,
        locale,
        category,
        difficulty: card.difficulty ?? 1,
        pluginKey: card.pluginKey ?? null,
        tags,
        impactHonesty,
        impactFairness,
        impactResponsibility,
        imageUrl,
        payload: JSON.stringify(payload),
      },
      update: {
        body: card.prompt,
        category,
        difficulty: card.difficulty ?? 1,
        pluginKey: card.pluginKey ?? null,
        tags,
        impactHonesty,
        impactFairness,
        impactResponsibility,
        imageUrl,
        payload: JSON.stringify(payload),
      },
    });
  }

  console.info(`Seeded ${cards.length} cards (upserted).`);
}

async function main() {
  await seedCards();
}

main()
  .catch((error) => {
    console.error('Prisma seed failed', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
