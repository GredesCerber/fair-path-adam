import bcrypt from 'bcryptjs';
import type {
<<<<<<< HEAD
  RoundAssignmentsMap,
  RoundState,
  RoundVoteValue,
  RoundScenario,
  VirtueCategory
=======
  RoundState,
  RoundVoteValue,
  RoundScenario,
>>>>>>> origin/copilot/cleanup-docs-structure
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

function resolveAssignments(state: RoundState): RoundAssignmentsMap | null {
  const assignments = state.metadata?.assignments;
  if (!assignments || typeof assignments !== 'object') {
    return null;
  }
  return assignments as RoundAssignmentsMap;
}

function normalizeGuidance(value: unknown): string | null {
  if (typeof value !== 'string') {
    return null;
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function normalizeFollowUps(value: unknown): string[] | undefined {
  if (!Array.isArray(value)) {
    return undefined;
  }
  const items = value
    .map((entry) => (typeof entry === 'string' ? entry.trim() : String(entry)))
    .filter((entry) => entry.length > 0);
  return items.length > 0 ? items : undefined;
}

function categoryPrefix(category: VirtueCategory, locale: string): string {
  const lower = locale.toLowerCase();
  const isKz = lower.startsWith('kz');
  const ruMap: Record<VirtueCategory, string> = {
    HONESTY: 'Чтобы сохранить честность,',
    FAIRNESS: 'Для справедливости и доверия,',
    RESPONSIBILITY: 'Чтобы проявить ответственность,'
  };
  const kzMap: Record<VirtueCategory, string> = {
    HONESTY: 'Шындықты сақтау үшін',
    FAIRNESS: 'Әділдік үшін',
    RESPONSIBILITY: 'Жауапкершілікті көрсету үшін'
  };
  return (isKz ? kzMap : ruMap)[category] ?? '';
}

function followUpLabel(locale: string): string {
  const lower = locale.toLowerCase();
  return lower.startsWith('kz') ? 'Қосымша талқылаймыз:' : 'Дополнительно обсудим:';
}

function normalizeSentence(text: string): string {
  const compact = text.replace(/\s+/g, ' ').trim();
  if (!compact) {
    return compact;
  }
  return /[.!?]$/.test(compact) ? compact : `${compact}.`;
}

export function generateBotAnswer(state: RoundState, botPlayerId: string): string {
  const assignments = resolveAssignments(state);
  const assignment = assignments?.[botPlayerId];

  const locale = (assignment?.locale ?? state.scenario.locale ?? 'ru').toLowerCase();
  const category = assignment?.category ?? state.scenario.category;

  const assignmentGuidance = normalizeGuidance(assignment?.guidance);
  const scenarioGuidance = normalizeGuidance(state.scenario.metadata?.guidance);
  const guidance = assignmentGuidance ?? scenarioGuidance;

  const prompt = normalizeSentence(assignment?.prompt ?? state.scenario.prompt);
  const base = guidance ? normalizeSentence(guidance) : prompt;

  const prefix = categoryPrefix(category, locale);
  const prefixed = prefix ? `${prefix} ${base}`.trim() : base;

  const followUpQuestions = normalizeFollowUps(assignment?.followUpQuestions);
  if (followUpQuestions && followUpQuestions.length > 0) {
    const tail = followUpQuestions.slice(0, 2).map(normalizeSentence).join(' ');
    return `${prefixed} ${followUpLabel(locale)} ${tail}`.trim();
  }

  return prefixed;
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
