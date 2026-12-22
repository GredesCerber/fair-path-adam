import bcrypt from 'bcryptjs';
import { prisma } from '../lib/prisma';
import { withAdminFlag } from '../lib/admin';

export type CreateUserInput = {
  email: string;
  password: string;
  displayName?: string;
};

export const userProfileSelect = {
  id: true,
  email: true,
  displayName: true,
  nickname: true,
  avatarUrl: true,
  bio: true,
  ageCategory: true,
  level: true,
  experiencePoints: true,
  gamesPlayed: true,
  gamesWon: true,
  roundsPlayed: true,
  honestyPoints: true,
  fairnessPoints: true,
  responsibilityPoints: true,
  reputation: true,
  lastLoginAt: true,
  createdAt: true,
  updatedAt: true,
} as const;

export async function createUser(input: CreateUserInput) {
  const { password, displayName } = input;
  const email = input.email.trim().toLowerCase();

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    throw new Error('Email already in use');
  }

  const saltRounds = Number(process.env.SALT_ROUNDS ?? 10);
  const passwordHash = await bcrypt.hash(password, saltRounds);

  const resolvedDisplayName = (displayName?.trim() || email.split('@')[0]).slice(
    0,
    40,
  );

  const user = await prisma.user.create({
    data: {
      email,
      passwordHash,
      displayName: resolvedDisplayName,
      nickname: null,
    },
    select: userProfileSelect,
  });

  return withAdminFlag(user)!;
}

export async function authenticateUser(email: string, password: string) {
  const user = await prisma.user.findUnique({
    where: { email: email.trim().toLowerCase() },
  });
  if (!user) return null;

  const match = await bcrypt.compare(password, user.passwordHash || '');
  if (!match) return null;

  const updated = await prisma.user.update({
    where: { id: user.id },
    data: { lastLoginAt: new Date() },
    select: userProfileSelect,
  });

  return withAdminFlag(updated)!;
}
