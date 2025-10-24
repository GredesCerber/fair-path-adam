import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

export type CreateUserInput = {
  email: string;
  password: string;
  displayName?: string;
};

export async function createUser(input: CreateUserInput) {
  const { email, password, displayName } = input;

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    throw new Error('Email already in use');
  }

  const saltRounds = Number(process.env.SALT_ROUNDS ?? 10);
  const passwordHash = await bcrypt.hash(password, saltRounds);

  const user = await prisma.user.create({
    data: {
      email,
      passwordHash,
      displayName: displayName ?? email.split('@')[0],
    },
    select: {
      id: true,
      email: true,
      displayName: true,
      honestyPoints: true,
      reputation: true,
      createdAt: true,
    },
  });

  return user;
}

export async function authenticateUser(email: string, password: string) {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) return null;

  const match = await bcrypt.compare(password, user.passwordHash || '');
  if (!match) return null;

  // return a minimal user view (no passwordHash)
  return {
    id: user.id,
    email: user.email,
    displayName: user.displayName,
    honestyPoints: user.honestyPoints,
    reputation: user.reputation,
    createdAt: user.createdAt
  };
}
