import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

try {
  const cards = await prisma.card.findMany({
    select: {
      id: true,
      key: true,
      category: true,
      tags: true,
      payload: true,
      translations: {
        select: { locale: true, title: true, body: true }
      }
    }
  });
  console.log('cards length', cards.length);
  console.dir(cards, { depth: null });
} catch (err) {
  console.error(err);
} finally {
  await prisma.$disconnect();
}
