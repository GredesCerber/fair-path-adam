import { PrismaClient } from '@prisma/client';
import { cards } from './data/cards';

const prisma = new PrismaClient();

async function seedCards() {
  const desiredKeys = new Set(cards.map((card) => card.key));
  const existingCards = await prisma.card.findMany({ select: { id: true, key: true } });

  for (const card of cards) {
    const tagString = card.tags.join(',');
    const payloadString = JSON.stringify(card.payload);

    await prisma.card.upsert({
      where: { key: card.key },
      update: {
        category: card.category,
        difficulty: card.difficulty,
        tags: tagString,
        pluginKey: null,
        impactHonesty: card.impact.honesty,
        impactFairness: card.impact.fairness,
        impactResponsibility: card.impact.responsibility,
        imageUrl: card.imageUrl ?? null,
        payload: payloadString,
        translations: {
          deleteMany: {},
          create: card.translations.map((translation) => ({
            locale: translation.locale,
            title: translation.title,
            body: translation.body,
          })),
        },
      },
      create: {
        key: card.key,
        category: card.category,
        difficulty: card.difficulty,
        tags: tagString,
        pluginKey: null,
        impactHonesty: card.impact.honesty,
        impactFairness: card.impact.fairness,
        impactResponsibility: card.impact.responsibility,
        imageUrl: card.imageUrl ?? null,
        payload: payloadString,
        translations: {
          create: card.translations.map((translation) => ({
            locale: translation.locale,
            title: translation.title,
            body: translation.body,
          })),
        },
      },
    });
  }

  const cardsToRemove = existingCards.filter((entry) => !desiredKeys.has(entry.key));
  if (cardsToRemove.length > 0) {
    await prisma.card.deleteMany({
      where: { id: { in: cardsToRemove.map((entry) => entry.id) } },
    });
  }

  return { total: cards.length, removed: cardsToRemove.length };
}

async function main() {
  try {
    const { total, removed } = await seedCards();
    console.log(`✅ Seeded ${total} cards (${removed} removed)`);
  } catch (error) {
    console.error('❌ Failed to seed cards');
    console.error(error);
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
}

void main();
