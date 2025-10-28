import bcrypt from 'bcryptjs';
import type { RoundState, RoundVoteValue, RoundScenario } from '@fairpath/shared';
import { prisma } from '../lib/prisma';

export const BOT_USER_ID = 'fairpath-bot';
export const BOT_DISPLAY_NAME = 'FairBot';
const BOT_EMAIL = 'fairbot@system.local';
const BOT_NICKNAME = 'fairbot';
const BOT_PASSWORD = process.env.BOT_USER_SEED_PASSWORD ?? 'play-fair';
const SALT_ROUNDS = Number(process.env.SALT_ROUNDS ?? 10);

export async function ensureBotUser(): Promise<void> {
  await prisma.user.upsert({
    where: { id: BOT_USER_ID },
    update: {
      displayName: BOT_DISPLAY_NAME,
      nickname: BOT_NICKNAME
    },
    create: {
      id: BOT_USER_ID,
      email: BOT_EMAIL,
      passwordHash: await bcrypt.hash(BOT_PASSWORD, SALT_ROUNDS),
      displayName: BOT_DISPLAY_NAME,
      nickname: BOT_NICKNAME
    }
  });
}

export function generateBotAnswer(state: RoundState): string {
  const category = state.scenario.category ?? 'RESPONSIBILITY';
  const promptSnippet = state.scenario.prompt.replace(/\s+/g, ' ').trim().slice(0, 140);
  const templates: Record<string, string[]> = {
    HONESTY: [
      'Я выбираю действовать честно и открыто, чтобы сохранить доверие команды.',
      'Лучший путь — рассказать правду и обсудить ситуацию честно.'
    ],
    FAIRNESS: [
      'Считаю важным найти решение, которое будет справедливым для всех участников.',
      'Я бы решил вопрос так, чтобы каждый получил то, что заслуживает.'
    ],
    RESPONSIBILITY: [
      'Беру ответственность на себя и поступаю так, чтобы показать хороший пример.',
      'Я предлагаю решение, которое помогает команде и учитывает последствия.'
    ]
  };

  const options = templates[category] ?? templates.RESPONSIBILITY;
  const intro = options[Math.floor(Math.random() * options.length)];
  const addition = promptSnippet.length > 0 ? ` Основа решения — ситуация: "${promptSnippet}".` : '';

  return `${intro}${addition}`;
}

export function pickBotVoteValue(answerAuthorId: string, botPlayerId: string): RoundVoteValue {
  if (answerAuthorId === botPlayerId) {
    return 'NEUTRAL';
  }
  const values: RoundVoteValue[] = ['APPROVE', 'APPROVE', 'NEUTRAL', 'REJECT'];
  return values[Math.floor(Math.random() * values.length)];
}

export function generateBotVoteComment(value: RoundVoteValue, scenario: RoundScenario): string | null {
  switch (value) {
    case 'APPROVE':
      return `Поддерживаю: решение поможет в ситуации "${scenario.title}".`;
    case 'REJECT':
      return `Не уверен, что это сработает для задачи "${scenario.title}".`;
    default:
      return null;
  }
}
