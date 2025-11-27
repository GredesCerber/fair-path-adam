import { loadAdminEmails } from '../middleware/requireAdmin';

export function isAdminEmail(email: string | null | undefined): boolean {
  if (!email) {
    return false;
  }

  const normalized = email.trim().toLowerCase();
  if (!normalized) {
    return false;
  }

  const adminEmails = loadAdminEmails();
  if (adminEmails.size === 0) {
    return false;
  }

  return adminEmails.has(normalized);
}

export function withAdminFlag<T extends { email: string }>(
  profile: T | null,
): (T & { isAdmin: boolean }) | null {
  if (!profile) {
    return null;
  }

  return {
    ...profile,
    isAdmin: isAdminEmail(profile.email),
  };
}
