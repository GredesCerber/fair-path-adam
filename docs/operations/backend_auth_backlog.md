# Backend — Auth backlog

## POST /api/auth/register

- Description: Register new user, hash password with bcrypt, return access token and refresh token.
- Acceptance criteria:
  - Request: { email, password, displayName }
  - Response: 201 Created with { userId, accessToken }
  - Passwords hashed using bcrypt (salt rounds configurable via env)

## POST /api/auth/login

- Description: Validate credentials and return JWT access token + refresh token.
- Acceptance criteria:
  - Request: { email, password }
  - Response: 200 OK with { accessToken, refreshToken }

## POST /api/auth/refresh

- Description: Exchange refresh token for new access token.
