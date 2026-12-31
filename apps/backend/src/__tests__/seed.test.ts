/**
 * @jest-environment node
 */
// Runs the real seed script over a throwaway SQLite database.
import { execSync } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';

const root = path.resolve(__dirname, '../../../..');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'fairpath-seed-'));
process.env.DATABASE_URL = `file:${path.join(tmp, 'test.db').replace(/\\/g, '/')}`;

let prisma: any;
// Outside the backend's rootDir, so not a typed import.
const { cards } = require('../../../../prisma/data/cards');

const run = (command: string) =>
  execSync(command, { cwd: root, stdio: 'pipe', env: { ...process.env } });
const seed = (flags = '') => run(`pnpm exec tsx prisma/seed.ts ${flags}`);

beforeAll(() => {
  run('pnpm exec prisma db push --skip-generate');
  prisma = require('../lib/prisma').prisma;
}, 120_000);

afterAll(async () => {
  await prisma.$disconnect();
  try {
    fs.rmSync(tmp, { recursive: true, force: true });
  } catch {
    // Windows may keep the SQLite file locked for a moment.
  }
});

it('fills an empty database and keeps the cards of an administrator', async () => {
  seed();
  expect(await prisma.card.count()).toBe(cards.length);

  const edited = { key: cards[0].key };
  const titles = async () =>
    (
      await prisma.cardTranslation.findMany({ where: { card: edited } })
    ).map((item: { title: string }) => item.title);
  await prisma.card.create({
    data: {
      key: 'added-by-an-administrator',
      translations: { create: [{ locale: 'en', title: 'Own', body: 'Own' }] },
    },
  });
  await prisma.cardTranslation.updateMany({
    where: { card: edited },
    data: { title: 'Edited' },
  });

  seed();
  expect(await prisma.card.count()).toBe(cards.length + 1);
  expect(new Set(await titles())).toEqual(new Set(['Edited']));

  seed('--force');
  expect(await prisma.card.count()).toBe(cards.length + 1);
  expect((await titles()).sort()).toEqual(
    cards[0].translations.map((item: { title: string }) => item.title).sort(),
  );
}, 120_000);
