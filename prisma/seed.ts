import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';
import { cards } from './data/cards';

const prisma = new PrismaClient();


const devAccounts = [
  {
    email: 'admin@example.com',
    password: 'admin123',
    displayName: 'Admin Demo',
  },
  {
    email: 'player@example.com',
    password: 'player123',
    displayName: 'Player Demo',
  },
];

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

async function seedDevAccounts() {
  const saltRounds = Number(process.env.SALT_ROUNDS ?? 10);
  let created = 0;
  let updated = 0;

  for (const account of devAccounts) {
    const passwordHash = await bcrypt.hash(account.password, saltRounds);

    const existing = await prisma.user.findUnique({
      where: { email: account.email },
    });

    if (existing) {
      await prisma.user.update({
        where: { id: existing.id },
        data: {
          passwordHash,
          displayName: account.displayName,
        },
      });
      updated += 1;
    } else {
      await prisma.user.create({
        data: {
          email: account.email,
          passwordHash,
          displayName: account.displayName,
          nickname: null,
        },
      });
      created += 1;
    }
  }

  return { created, updated };
}

async function main() {
  try {
    const { total, removed } = await seedCards();
    console.log(`✅ Seeded ${total} cards (${removed} removed)`);
    const accounts = await seedDevAccounts();
    console.log(
      `✅ Seeded dev accounts (created: ${accounts.created}, updated: ${accounts.updated})`,
    );
  } catch (error) {
    console.error('❌ Failed to seed cards');
    console.error(error);
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
}

void main();
