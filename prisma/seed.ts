/// <reference types="node" />

import { readFile } from "fs/promises";
import path from "path";

import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function seedCards() {
  const cardsFilePath = path.resolve(process.cwd(), "prisma", "data", "cards.seed.json");
  const raw = await readFile(cardsFilePath, "utf-8");
  const cards = JSON.parse(raw) as Array<{
    title: string;
    description: string;
    category?: string;
    type?: string;
    effects?: Array<Record<string, unknown>>;
    pluginKey?: string | null;
  }>;

  if (!Array.isArray(cards) || cards.length === 0) {
    console.warn("No cards found in seed file, skipping card seeding.");
    return;
  }

  for (const card of cards) {
    await prisma.card.upsert({
      where: {
        title_locale: {
          title: card.title,
          locale: "ru",
        },
      },
      create: {
        title: card.title,
        body: card.description,
        locale: "ru",
        pluginKey: card.pluginKey ?? null,
        tags: card.category ? card.category.toLowerCase() : "",
        payload: JSON.stringify({
          type: card.type ?? "event",
          effects: card.effects ?? [],
        }),
      },
      update: {
        body: card.description,
        pluginKey: card.pluginKey ?? null,
        tags: card.category ? card.category.toLowerCase() : "",
        payload: JSON.stringify({
          type: card.type ?? "event",
          effects: card.effects ?? [],
        }),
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
    console.error("Prisma seed failed", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
