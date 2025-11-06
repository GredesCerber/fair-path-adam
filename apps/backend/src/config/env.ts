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
