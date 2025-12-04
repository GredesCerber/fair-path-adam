const PROFILE_REFRESH_EVENT = 'fairpath:profile-refresh';
const PROFILE_REFRESH_STORAGE_KEY = 'fairpath:profile-refresh';

// Lightweight broadcast so different screens refresh profile stats once a game is finalized.
export function emitProfileRefreshSignal() {
  if (typeof window === 'undefined') {
    return;
  }

  const token = `${Date.now()}:${Math.random().toString(36).slice(2)}`;

  window.dispatchEvent(new CustomEvent(PROFILE_REFRESH_EVENT));

  try {
    localStorage.setItem(PROFILE_REFRESH_STORAGE_KEY, token);
    window.setTimeout(() => {
      if (localStorage.getItem(PROFILE_REFRESH_STORAGE_KEY) === token) {
        localStorage.removeItem(PROFILE_REFRESH_STORAGE_KEY);
      }
    }, 0);
  } catch {
    // Ignore storage failures (Safari private mode, etc.).
  }
}

export function subscribeProfileRefresh(handler: () => void) {
  if (typeof window === 'undefined') {
    return () => {};
  }

  const handleEvent = () => {
    handler();
  };

  const handleStorage = (event: StorageEvent) => {
    if (event.key === PROFILE_REFRESH_STORAGE_KEY && event.newValue) {
      handler();
    }
  };

  window.addEventListener(PROFILE_REFRESH_EVENT, handleEvent);
  window.addEventListener('storage', handleStorage);

  return () => {
    window.removeEventListener(PROFILE_REFRESH_EVENT, handleEvent);
    window.removeEventListener('storage', handleStorage);
  };
}
