import type { FeedbackEntry } from '@fairpath/shared';
import { prisma } from '../lib/prisma';

const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 50;

const feedbackInclude = {
  user: {
    select: {
      id: true,
      displayName: true,
      avatarUrl: true,
    },
  },
} as const;

type FeedbackRecord = {
  id: string;
  userId: string | null;
  authorName: string;
  message: string;
  rating: number | null;
  createdAt: Date;
  user?: {
    id: string;
    displayName: string | null;
    avatarUrl: string | null;
  } | null;
};

type FeedbackAggregateResult = {
  _count?: { _all?: number } | null;
  _avg?: { rating?: number | null } | null;
};

function toEntry(record: FeedbackRecord): FeedbackEntry {
  return {
    id: record.id,
    authorId: record.userId ?? null,
    authorName: record.authorName,
    authorAvatarUrl: record.user?.avatarUrl ?? null,
    message: record.message,
    rating: record.rating ?? null,
    createdAt: record.createdAt.toISOString(),
  };
}

function getDb() {
  return prisma as unknown as {
    feedback: {
      findMany: (args: unknown) => Promise<FeedbackRecord[]>;
      aggregate: (args: unknown) => Promise<FeedbackAggregateResult>;
      create: (args: unknown) => Promise<FeedbackRecord>;
    };
    user: {
      findUnique: (args: unknown) => Promise<{
        id: string;
        displayName: string | null;
      } | null>;
    };
  };
}

export async function listFeedback(options: {
  limit?: number;
  cursor?: string | null;
}): Promise<{
  items: FeedbackEntry[];
  nextCursor: string | null;
  totalCount: number;
  averageRating: number | null;
}> {
  const take = Math.min(Math.max(options.limit ?? DEFAULT_LIMIT, 1), MAX_LIMIT);
  const cursor = options.cursor ?? null;

  const db = getDb();

  const [records, aggregate] = await Promise.all([
    db.feedback.findMany({
      take: take + 1,
      skip: cursor ? 1 : 0,
      cursor: cursor ? { id: cursor } : undefined,
      orderBy: { createdAt: 'desc' },
      include: feedbackInclude,
    }),
    db.feedback.aggregate({
      _count: { _all: true },
      _avg: { rating: true },
    }),
  ]);

  const hasMore = records.length > take;
  const trimmed = hasMore ? records.slice(0, -1) : records;
  const items = trimmed.map(toEntry);
  const nextCursor = hasMore ? trimmed[trimmed.length - 1]?.id ?? null : null;

  const totalCount = aggregate._count?._all ?? 0;
  const average = aggregate._avg?.rating;
  const averageRating =
    typeof average === 'number'
      ? Number.parseFloat(average.toFixed(2))
      : null;

  return { items, nextCursor, totalCount, averageRating };
}

export async function createFeedback(input: {
  message: string;
  rating?: number | null;
  userId?: string | null;
  authorName?: string | null;
}): Promise<FeedbackEntry> {
  const trimmedMessage = input.message.trim();
  let normalizedRating: number | null = null;
  if (typeof input.rating === 'number' && Number.isFinite(input.rating)) {
    normalizedRating = Math.min(5, Math.max(1, Math.round(input.rating)));
  }

  let authorName =
    typeof input.authorName === 'string' ? input.authorName.trim() : '';
  let connectUserId: string | null = null;

  const db = getDb();

  if (input.userId) {
    const user = await db.user.findUnique({
      where: { id: input.userId },
      select: { id: true, displayName: true },
    });
    if (user) {
      connectUserId = user.id;
      authorName = user.displayName?.trim() || authorName;
    }
  }

  if (!authorName) {
    authorName = 'Гость';
  }

  const record = await db.feedback.create({
    data: {
      authorName,
      message: trimmedMessage,
      rating: normalizedRating,
      user: connectUserId ? { connect: { id: connectUserId } } : undefined,
    },
    include: feedbackInclude,
  });

  return toEntry(record);
}
