import { BACKEND_URL } from './identity';

export type ApiResult<T> =
  | { ok: true; data: T }
  | { ok: false; status: number; error: string };

/** REST call that never throws; failures carry a code for `useErrorText`. */
export async function api<T = unknown>(
  path: string,
  options: { method?: string; body?: unknown; token?: string | null } = {},
): Promise<ApiResult<T>> {
  const { method = 'GET', body, token } = options;
  try {
    const response = await fetch(`${BACKEND_URL}/api${path}`, {
      method,
      headers: {
        ...(body ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = response.status === 204 ? null : await response.json();
    return response.ok
      ? { ok: true, data: data as T }
      : {
          ok: false,
          status: response.status,
          error: (data as { error?: string })?.error ?? 'unknown',
        };
  } catch {
    return { ok: false, status: 0, error: 'network' };
  }
}
