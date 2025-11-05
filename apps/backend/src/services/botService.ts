import bcrypt from 'bcryptjs';
import type {
  RoundState,
  RoundVoteValue,
  RoundScenario,
} from '@fairpath/shared';
import { prisma } from '../lib/prisma';

export const BOT_USER_ID = 'fairpath-bot';
export const BOT_DISPLAY_NAME = 'FairBot';
const BOT_EMAIL = 'fairbot@system.local';
const BOT_NICKNAME = 'fairbot';
const BOT_PASSWORD = process.env.BOT_USER_SEED_PASSWORD ?? 'play-fair';
const SALT_ROUNDS = Number(process.env.SALT_ROUNDS ?? 10);
const BOT_SCORE_MIN = 1;
const BOT_SCORE_MAX = 5;

export async function ensureBotUser(): Promise<void> {
  await prisma.user.upsert({
    where: { id: BOT_USER_ID },
    update: {
      displayName: BOT_DISPLAY_NAME,
      nickname: BOT_NICKNAME,
    },
    create: {
      id: BOT_USER_ID,
      email: BOT_EMAIL,
      passwordHash: await bcrypt.hash(BOT_PASSWORD, SALT_ROUNDS),
      displayName: BOT_DISPLAY_NAME,
      nickname: BOT_NICKNAME,
    },
  });
}

export function generateBotAnswer(_state: RoundState): string {
  return 'Read';
}

export function pickBotVoteValue(
  answerAuthorId: string,
  botPlayerId: string,
): RoundVoteValue {
  if (answerAuthorId === botPlayerId) {
    return 'NEUTRAL';
  }
  return 'APPROVE';
}

export function generateBotVoteComment(
  value: RoundVoteValue,
  scenario: RoundScenario,
): string | null {
  switch (value) {
    case 'APPROVE':
      return `Поддерживаю: решение поможет в ситуации "${scenario.title}".`;
    case 'REJECT':
      return `Не уверен, что это сработает для задачи "${scenario.title}".`;
    default:
      return null;
  }
}

export function generateBotVoteWeight(): number {
  const min = Math.max(1, BOT_SCORE_MIN);
  const max = Math.max(min, BOT_SCORE_MAX);
  const range = max - min + 1;
  return Math.floor(Math.random() * range) + min;
}
