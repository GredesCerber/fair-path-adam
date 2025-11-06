import dotenv from 'dotenv';
import fs from 'node:fs';
import path from 'node:path';

const candidates = [
  process.env.ENV_FILE
    ? path.resolve(process.cwd(), process.env.ENV_FILE)
    : null,
  path.resolve(process.cwd(), '.env'),
  path.resolve(process.cwd(), '../../.env'),
  path.resolve(process.cwd(), '../../../.env'),
].filter((candidate): candidate is string => Boolean(candidate));

for (const candidate of candidates) {
  if (fs.existsSync(candidate)) {
    dotenv.config({ path: candidate });
    break;
  }
}

if (!process.env.DATABASE_URL) {
  dotenv.config();
}

const sqliteMatch = process.env.DATABASE_URL?.match(/^file:\.\/(.+)/);
if (sqliteMatch) {
  const relativePath = sqliteMatch[1];
  const projectRoot = path.resolve(__dirname, '../../../../');
  const prismaDir = path.join(projectRoot, 'prisma');
  const absolutePath = path.resolve(prismaDir, relativePath);
  const normalized = absolutePath.split(path.sep).join('/');
  process.env.DATABASE_URL = `file:${normalized}`;
}
