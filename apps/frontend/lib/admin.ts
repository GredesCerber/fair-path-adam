const ADMIN_FLAG_STORAGE_KEY = 'fairpath:isAdmin';

export function getStoredAdminFlag(): boolean | null {
  if (typeof window === 'undefined') {
    return null;
  }

  try {
    const value = window.localStorage.getItem(ADMIN_FLAG_STORAGE_KEY);
    if (value === '1') {
      return true;
    }
    if (value === '0') {
      return false;
    }
    return null;
  } catch {
    return null;
  }
}

export function setStoredAdminFlag(flag: boolean | null | undefined): void {
  if (typeof window === 'undefined') {
    return;
  }

  try {
    if (flag === null || flag === undefined) {
      window.localStorage.removeItem(ADMIN_FLAG_STORAGE_KEY);
      return;
    }

    window.localStorage.setItem(ADMIN_FLAG_STORAGE_KEY, flag ? '1' : '0');
  } catch {
    // ignore storage errors (private mode, etc.)
  }
}

export function clearStoredAdminFlag(): void {
  setStoredAdminFlag(null);
}

export { ADMIN_FLAG_STORAGE_KEY };
