#!/usr/bin/env node
// Gives an existing account the administrator role (card management).
//   pnpm run admin:grant -- someone@example.com
//   pnpm run admin:grant -- someone@example.com --revoke
import { PrismaClient } from '@prisma/client';
import fs from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
if (!process.env.DATABASE_URL && fs.existsSync(resolve(root, '.env'))) {
  process.loadEnvFile(resolve(root, '.env'));
}

const args = process.argv.slice(2).filter((arg) => arg !== '--');
const email = args.find((arg) => !arg.startsWith('--'))?.trim().toLowerCase();
const unknown = args.filter((arg) => arg.startsWith('--') && arg !== '--revoke');
if (!email || unknown.length) {
  console.error('Usage: pnpm run admin:grant -- <email> [--revoke]');
  process.exit(1);
}

const prisma = new PrismaClient();
const isAdmin = !args.includes('--revoke');
const { count } = await prisma.user.updateMany({
  where: { email },
  data: { isAdmin },
});
await prisma.$disconnect();
if (count === 0) {
  console.error(`No account with the address ${email}. Register it first.`);
  process.exit(1);
}
console.log(`${email}: administrator ${isAdmin ? 'granted' : 'revoked'}`);
