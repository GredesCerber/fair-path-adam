/// <reference types="node" />
/**
 * Data migration script to refactor Card model
 * Run this BEFORE updating Prisma schema
 *
 * This script:
 * 1. Backs up existing cards
 * 2. Creates temporary tables for new structure
 * 3. Migrates data from old to new structure
 * 4. Updates references
 */

import { PrismaClient } from '@prisma/client';
import { randomUUID } from 'crypto';
import * as fs from 'fs';
import * as path from 'path';

const prisma = new PrismaClient();

type OldCard = {
  id: string;
  title: string;
  body: string;
  locale: string;
  category: string;
  difficulty: number;
  pluginKey: string | null;
  tags: string;
  impactHonesty: number;
  impactFairness: number;
  impactResponsibility: number;
  imageUrl: string | null;
  payload: string;
  createdAt: Date;
};

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9а-яё]/gi, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .substring(0, 50);
}

function generateCardKey(
  title: string,
  category: string,
  index: number,
): string {
  const slug = slugify(title);
  return `${category.toLowerCase()}-${slug}-${index}`;
}

async function backupData() {
  console.log('Creating backup of existing cards...');
  const cards = await prisma.card.findMany({
    include: { choices: true },
  });

  const backupPath = path.join(process.cwd(), 'prisma', 'backup-cards.json');
  fs.writeFileSync(backupPath, JSON.stringify(cards, null, 2));
  console.log(`Backup saved to ${backupPath}`);
  return cards;
}

async function createTemporaryTables() {
  console.log('Creating temporary tables...');

  // Create temp tables for new structure
  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS Card_New (
      id TEXT PRIMARY KEY,
      key TEXT NOT NULL UNIQUE,
      category TEXT NOT NULL DEFAULT 'HONESTY',
      difficulty INTEGER NOT NULL DEFAULT 1,
      pluginKey TEXT,
      tags TEXT NOT NULL DEFAULT '',
      impactHonesty INTEGER NOT NULL DEFAULT 0,
      impactFairness INTEGER NOT NULL DEFAULT 0,
      impactResponsibility INTEGER NOT NULL DEFAULT 0,
      imageUrl TEXT,
      payload TEXT NOT NULL DEFAULT '{}',
      createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS CardTranslation (
      id TEXT PRIMARY KEY,
      cardId TEXT NOT NULL,
      locale TEXT NOT NULL,
      title TEXT NOT NULL,
      body TEXT NOT NULL,
      createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (cardId) REFERENCES Card_New(id) ON DELETE CASCADE,
      UNIQUE(cardId, locale)
    )
  `);

  await prisma.$executeRawUnsafe(`
    CREATE INDEX IF NOT EXISTS CardTranslation_locale_idx ON CardTranslation(locale)
  `);

  console.log('Temporary tables created');
}

async function migrateData() {
  console.log('Migrating data...');

  // Get all old cards
  const oldCards = await prisma.$queryRaw<OldCard[]>`
    SELECT id, title, body, locale, category, difficulty, pluginKey, tags, 
           impactHonesty, impactFairness, impactResponsibility, imageUrl, payload, createdAt
    FROM Card
    ORDER BY category, difficulty, createdAt
  `;

  console.log(`Found ${oldCards.length} cards to migrate`);

  // Since we're not sure about pairing, treat each existing card as unique
  // Each card gets its own Card_New entry with one translation
  const cardGroups = new Map<string, OldCard[]>();

  oldCards.forEach((card, index) => {
    // Use card ID as unique key to avoid grouping issues
    const groupKey = card.id;
    cardGroups.set(groupKey, [card]);
  });

  console.log(
    `Treating ${cardGroups.size} cards as unique (each will have 1 translation)`,
  );

  const oldToNewIdMap = new Map<string, string>();
  let cardIndex = 0;

  for (const [groupKey, cards] of cardGroups) {
    const referenceCard = cards[0];
    const newCardId = randomUUID();

    // Generate unique key
    const cardKey = generateCardKey(
      referenceCard.title,
      referenceCard.category,
      ++cardIndex,
    );

    // Insert into Card_New
    await prisma.$executeRawUnsafe(
      `
      INSERT INTO Card_New (id, key, category, difficulty, pluginKey, tags, 
                           impactHonesty, impactFairness, impactResponsibility, 
                           imageUrl, payload, createdAt, updatedAt)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `,
      newCardId,
      cardKey,
      referenceCard.category,
      referenceCard.difficulty,
      referenceCard.pluginKey,
      referenceCard.tags,
      referenceCard.impactHonesty,
      referenceCard.impactFairness,
      referenceCard.impactResponsibility,
      referenceCard.imageUrl,
      referenceCard.payload,
      referenceCard.createdAt,
      new Date(),
    );

    // Insert translations
    for (const oldCard of cards) {
      const translationId = randomUUID();
      await prisma.$executeRawUnsafe(
        `
        INSERT INTO CardTranslation (id, cardId, locale, title, body, createdAt, updatedAt)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `,
        translationId,
        newCardId,
        oldCard.locale,
        oldCard.title,
        oldCard.body,
        oldCard.createdAt,
        new Date(),
      );

      oldToNewIdMap.set(oldCard.id, newCardId);
    }

    console.log(`Migrated card ${cardKey} (${cards.length} translations)`);
  }

  // Update Choice references
  console.log('Updating Choice references...');
  for (const [oldId, newId] of oldToNewIdMap) {
    await prisma.$executeRawUnsafe(
      `
      UPDATE Choice SET cardId = ? WHERE cardId = ?
    `,
      newId,
      oldId,
    );
  }

  console.log('Data migration completed');
  return { migrated: cardGroups.size, oldToNewIdMap };
}

async function swapTables() {
  console.log('Swapping tables...');

  // Drop old Card table
  await prisma.$executeRawUnsafe(`DROP TABLE Card`);

  // Rename Card_New to Card
  await prisma.$executeRawUnsafe(`ALTER TABLE Card_New RENAME TO Card`);

  // Recreate indexes
  await prisma.$executeRawUnsafe(
    `CREATE INDEX IF NOT EXISTS Card_category_idx ON Card(category)`,
  );
  await prisma.$executeRawUnsafe(
    `CREATE INDEX IF NOT EXISTS Card_key_idx ON Card(key)`,
  );

  console.log('Tables swapped successfully');
}

async function main() {
  try {
    console.log('=== Starting Card Refactor Migration ===\n');

    // Step 1: Backup
    await backupData();

    // Step 2: Create temporary tables
    await createTemporaryTables();

    // Step 3: Migrate data
    const { migrated } = await migrateData();

    // Step 4: Swap tables
    await swapTables();

    console.log('\n=== Migration completed successfully! ===');
    console.log(`Migrated ${migrated} unique cards with translations`);
  } catch (error) {
    console.error('\n=== Migration failed! ===');
    console.error(error);
    console.log('\nRestoring from backup may be required.');
    process.exitCode = 1;
  }
}

main().finally(async () => {
  await prisma.$disconnect();
});
