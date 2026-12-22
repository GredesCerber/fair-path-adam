import jwt from 'jsonwebtoken';
import type { SignOptions } from 'jsonwebtoken';

const MIN_SECRET_LENGTH = 16;
/** Reserved for guest identities; accounts cannot be registered under it. */
export const GUEST_EMAIL_DOMAIN = '@guest.local';

/** There is no fallback: a built-in secret would let anyone forge tokens. */
export function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < MIN_SECRET_LENGTH) {
    throw new Error(
      `JWT_SECRET must be set to at least ${MIN_SECRET_LENGTH} characters`,
    );
  }
  return secret;
}

export function signAccessToken(payload: {
  sub: string;
  email: string;
}): string {
  const expiresIn = (process.env.JWT_EXPIRES_IN ??
    '7d') as SignOptions['expiresIn'];
  return jwt.sign(payload, getJwtSecret(), { expiresIn });
}

export interface AccessTokenClaims {
  userId: string;
  email: string;
  displayName?: string;
  sessionId?: string | null;
  roles: string[];
  exp?: number;
  iat?: number;
}

export function verifyAccessToken(token: string): AccessTokenClaims {
  if (!token || typeof token !== 'string') {
    throw unauthorizedError('token_missing');
  }

  const payload = jwt.verify(token, getJwtSecret(), { algorithms: ['HS256'] });

  if (!payload || typeof payload !== 'object') {
    throw unauthorizedError('invalid_token_payload');
  }

  const { sub, email, sessionId } = payload as {
    sub?: unknown;
    email?: unknown;
    sessionId?: unknown;
  };
  if (
    typeof sub !== 'string' ||
    sub.trim().length === 0 ||
    typeof email !== 'string' ||
    email.trim().length === 0
  ) {
    throw unauthorizedError('invalid_token_claims');
  }

  const displayName =
    typeof payload['displayName'] === 'string'
      ? payload['displayName']
      : undefined;
  const roles = Array.isArray(payload['roles'])
    ? payload['roles'].filter((value) => typeof value === 'string')
    : [];

  return {
    userId: sub,
    email,
    displayName,
    sessionId: typeof sessionId === 'string' ? sessionId : null,
    roles,
    exp: typeof payload['exp'] === 'number' ? payload['exp'] : undefined,
    iat: typeof payload['iat'] === 'number' ? payload['iat'] : undefined,
  };
}

export function extractAccessTokenFromHeaders(headers: {
  authorization?: string;
  cookie?: string;
}): string | null {
  const bearer = extractBearerToken(headers.authorization);
  if (bearer) {
    return bearer;
  }
  return extractTokenFromCookies(headers.cookie);
}

export function extractBearerToken(
  headerValue: string | undefined,
): string | null {
  if (!headerValue) {
    return null;
  }

  if (!headerValue.toLowerCase().startsWith('bearer ')) {
    return null;
  }

  const token = headerValue.slice('Bearer '.length);
  return token.trim().length > 0 ? token.trim() : null;
}

export function extractTokenFromCookies(
  cookieHeader: string | undefined,
): string | null {
  if (!cookieHeader || cookieHeader.trim().length === 0) {
    return null;
  }

  const cookies: Record<string, string> = {};

  for (const part of cookieHeader.split(';')) {
    const trimmed = part.trim();
    if (trimmed.length === 0) {
      continue;
    }
    const [key, ...valueParts] = trimmed.split('=');
    if (!key) {
      continue;
    }
    const value = valueParts.join('=');
    cookies[key] = value;
  }

  const rawToken = cookies.accessToken ?? cookies['access-token'];
  if (!rawToken) {
    return null;
  }

  try {
    const decoded = decodeURIComponent(rawToken);
    return decoded.length > 0 ? decoded : null;
  } catch {
    return rawToken.length > 0 ? rawToken : null;
  }
}

function unauthorizedError(code: string): Error {
  return Object.assign(new Error('unauthorized'), {
    statusCode: 401,
    code,
  });
}
