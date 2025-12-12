const SKIP_ROOM_LEAVE_KEY = 'fairpath.skipRoomLeave';

export function enableSkipRoomLeave() {
  if (typeof window === 'undefined') {
    return;
  }
  try {
    window.sessionStorage.setItem(SKIP_ROOM_LEAVE_KEY, '1');
  } catch {
    /* ignore */
  }
}

export function disableSkipRoomLeave() {
  if (typeof window === 'undefined') {
    return;
  }
  try {
    window.sessionStorage.removeItem(SKIP_ROOM_LEAVE_KEY);
  } catch {
    /* ignore */
  }
}

export function isSkipRoomLeaveEnabled(): boolean {
  if (typeof window === 'undefined') {
    return false;
  }
  try {
    return window.sessionStorage.getItem(SKIP_ROOM_LEAVE_KEY) === '1';
  } catch {
    return false;
  }
}
