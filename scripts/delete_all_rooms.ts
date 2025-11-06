import { prisma } from '../apps/backend/src/lib/prisma';

async function main() {
  const summary: Record<string, number> = {};

  await prisma.$transaction(async (tx) => {
    summary.answers = await tx.answer
      .deleteMany({})
      .then((result) => result.count);
    summary.choices = await tx.choice
      .deleteMany({})
      .then((result) => result.count);
    summary.games = await tx.game.deleteMany({}).then((result) => result.count);
    summary.votes = await tx.vote.deleteMany({}).then((result) => result.count);
    summary.messages = await tx.message
      .deleteMany({})
      .then((result) => result.count);
    summary.snapshots = await tx.gameSnapshot
      .deleteMany({})
      .then((result) => result.count);
    summary.players = await tx.player
      .deleteMany({})
      .then((result) => result.count);
    summary.rooms = await tx.room.deleteMany({}).then((result) => result.count);
  });

  console.table(summary);
}

main()
  .catch((error) => {
    console.error('Failed to delete rooms', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
