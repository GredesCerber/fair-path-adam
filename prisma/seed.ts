import { PrismaClient } from '@prisma/client';
import { cards } from './data/cards';

const prisma = new PrismaClient();

// Administrators add and edit cards too, so an existing card is left as it is.
// `--force` puts the supplied text back into the cards of this list; cards that
// are not in the list are never touched.
const force = process.argv.includes('--force');

async function seedCards() {
  const existingCards = await prisma.card.findMany({ select: { key: true } });
  const existingKeys = new Set(existingCards.map((card) => card.key));
  let written = 0;

  for (const card of cards) {
    if (existingKeys.has(card.key) && !force) {
      continue;
    }
    written += 1;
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

  return { written, unchanged: cards.length - written };
}

async function main() {
  try {
    const { written, unchanged } = await seedCards();
    console.log(`✅ Seeded ${written} cards (${unchanged} left unchanged)`);
  } catch (error) {
    console.error('❌ Failed to seed cards');
    console.error(error);
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
}

void main();
