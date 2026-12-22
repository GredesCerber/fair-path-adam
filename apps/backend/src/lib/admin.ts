import { prisma } from './prisma';

// The role lives in the database and is granted by whoever operates the server
// (scripts/grant-admin.mjs). An e-mail address proves nothing: it is not verified.
export async function isAdminUser(userId: string): Promise<boolean> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { isAdmin: true },
  });
  return Boolean(user?.isAdmin);
}
