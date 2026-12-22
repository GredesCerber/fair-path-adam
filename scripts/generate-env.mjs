#!/usr/bin/env node
// Creates a local .env with a random JWT secret. An existing file is never touched.
import { randomBytes } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const target = resolve(dirname(fileURLToPath(import.meta.url)), '..', '.env');

const lines = [
  '# Local development settings. Never commit this file.',
  '# SQLite path, relative to the prisma/ folder.',
  'DATABASE_URL="file:./dev.db"',
  '',
  'PORT=4200',
  'FRONTEND_URL="http://localhost:3200"',
  '',
  `JWT_SECRET="${randomBytes(32).toString('base64url')}"`,
  'JWT_EXPIRES_IN="7d"',
  '',
  '# Comma-separated e-mails allowed to manage cards. Register the account first.',
  'ADMIN_EMAILS=""',
  '',
];

try {
  writeFileSync(target, lines.join('\n'), { flag: 'wx' });
  console.log('[generate-env] created .env');
} catch (error) {
  if (error.code !== 'EEXIST') throw error;
  console.log('[generate-env] .env already exists, left unchanged');
}
