import { GUEST_EMAIL_DOMAIN } from '../lib/jwt';
import bcrypt from 'bcryptjs';
import { PrismaClientKnownRequestError } from '@prisma/client/runtime/library';
import { prisma } from '../lib/prisma';
import { userProfileSelect } from './authService';

type AgeCategoryValue = 'CHILD' | 'TEEN' | 'YOUNG_ADULT' | 'ADULT' | 'SENIOR';

const ALLOWED_AGE_CATEGORIES = new Set<AgeCategoryValue>([
  'CHILD',
  'TEEN',
  'YOUNG_ADULT',
  'ADULT',
  'SENIOR',
]);

const BIO_LIMIT = 600;
// The same as at registration and when joining a room.
const NAME_LIMIT = 40;

function normalizeOptionalString(value: unknown): string | null | undefined {
  if (value === undefined) return undefined;
  if (value === null) return null;
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  return trimmed.length === 0 ? null : trimmed;
}

export async function getUserProfile(userId: string) {
  const profile = await prisma.user.findUnique({
    where: { id: userId },
    select: userProfileSelect,
  });

  return profile;
}

export type UpdateProfilePayload = {
  displayName?: string;
  nickname?: string | null;
  avatarUrl?: string | null;
  bio?: string | null;
  ageCategory?: string | null;
};

type UserUpdateData = Parameters<typeof prisma.user.update>[0]['data'];

export async function updateUserProfile(
  userId: string,
  payload: UpdateProfilePayload,
) {
  const data: UserUpdateData = {};

  if (payload.displayName !== undefined) {
    const trimmed = (payload.displayName ?? '').trim();
    if (!trimmed) {
      throw Object.assign(new Error('display_name_required'), {
        statusCode: 400,
      });
    }
    data.displayName = trimmed.slice(0, NAME_LIMIT);
  }

  if (payload.nickname !== undefined) {
    const normalized = normalizeOptionalString(payload.nickname);
    if (normalized && normalized.length < 3) {
      throw Object.assign(new Error('nickname_too_short'), { statusCode: 400 });
    }
    if (normalized !== undefined) {
      data.nickname = normalized;
    }
  }

  if (payload.avatarUrl !== undefined) {
    const normalizedAvatar = normalizeOptionalString(payload.avatarUrl);
    if (normalizedAvatar !== undefined) {
      data.avatarUrl = normalizedAvatar;
    }
  }

  if (payload.bio !== undefined) {
    const normalizedBio = normalizeOptionalString(payload.bio);
    if (normalizedBio && normalizedBio.length > BIO_LIMIT) {
      throw Object.assign(new Error('bio_too_long'), { statusCode: 400 });
    }
    if (normalizedBio !== undefined) {
      data.bio = normalizedBio;
    }
  }

  if (payload.ageCategory !== undefined) {
    if (payload.ageCategory === null) {
      data.ageCategory = null;
    } else if (
      typeof payload.ageCategory === 'string' &&
      ALLOWED_AGE_CATEGORIES.has(payload.ageCategory as AgeCategoryValue)
    ) {
      data.ageCategory = payload.ageCategory as AgeCategoryValue;
    } else {
      throw Object.assign(new Error('invalid_age_category'), {
        statusCode: 400,
      });
    }
  }

  if (Object.keys(data).length === 0) {
    return getUserProfile(userId);
  }

  try {
    const updated = await prisma.user.update({
      where: { id: userId },
      data,
      select: userProfileSelect,
    });
    return updated;
  } catch (error: unknown) {
    if (
      error instanceof PrismaClientKnownRequestError &&
      error.code === 'P2002'
    ) {
      if (
        error.meta?.target &&
        Array.isArray(error.meta.target) &&
        error.meta.target.includes('nickname')
      ) {
        throw Object.assign(new Error('nickname_taken'), { statusCode: 409 });
      }
      if (
        error.meta?.target &&
        Array.isArray(error.meta.target) &&
        error.meta.target.includes('email')
      ) {
        throw Object.assign(new Error('email_in_use'), { statusCode: 409 });
      }
    }
    throw error;
  }
}

export async function updateUserEmail(
  userId: string,
  email: string,
  currentPassword: string,
) {
  const normalizedEmail = email.trim().toLowerCase();
  if (normalizedEmail.endsWith(GUEST_EMAIL_DOMAIN)) {
    throw Object.assign(new Error('reserved_email'), { statusCode: 400 });
  }
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) {
    throw Object.assign(new Error('user_not_found'), { statusCode: 404 });
  }

  const match = await bcrypt.compare(currentPassword, user.passwordHash ?? '');
  if (!match) {
    throw Object.assign(new Error('invalid_password'), { statusCode: 401 });
  }

  if (user.email === normalizedEmail) {
    throw Object.assign(new Error('same_email'), { statusCode: 400 });
  }

  try {
    const updated = await prisma.user.update({
      where: { id: userId },
      data: { email: normalizedEmail },
      select: userProfileSelect,
    });
    return updated;
  } catch (error: unknown) {
    if (
      error instanceof PrismaClientKnownRequestError &&
      error.code === 'P2002'
    ) {
      throw Object.assign(new Error('email_in_use'), { statusCode: 409 });
    }
    throw error;
  }
}

export async function updateUserPassword(
  userId: string,
  currentPassword: string,
  newPassword: string,
) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, passwordHash: true },
  });
  if (!user) {
    throw Object.assign(new Error('user_not_found'), { statusCode: 404 });
  }

  const match = await bcrypt.compare(currentPassword, user.passwordHash ?? '');
  if (!match) {
    throw Object.assign(new Error('invalid_password'), { statusCode: 401 });
  }

  if (newPassword.length < 8) {
    throw Object.assign(new Error('password_too_short'), { statusCode: 400 });
  }

  const saltRounds = Number(process.env.SALT_ROUNDS ?? 10);
  const passwordHash = await bcrypt.hash(newPassword, saltRounds);

  await prisma.user.update({ where: { id: userId }, data: { passwordHash } });
}
