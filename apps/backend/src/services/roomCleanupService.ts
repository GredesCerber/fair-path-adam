import { getRoomIdleTimeoutMinutes } from '../config/roomCleanup';
import { purgeStaleRooms } from './roomService';

const CLEANUP_ENABLED = process.env.ROOM_AUTOCLEAN_ENABLED !== 'false';
// Run cleanup every minute by default so we can react quickly to idle rooms
const CLEANUP_INTERVAL_MS = Number(
  process.env.ROOM_AUTOCLEAN_INTERVAL_MS ?? 60_000,
);
// Default idle threshold is 5 minutes (user-requested); configurable via env
const CLEANUP_IDLE_MINUTES = getRoomIdleTimeoutMinutes();
const CLEANUP_BATCH_LIMIT = Number(
  process.env.ROOM_AUTOCLEAN_BATCH_LIMIT ?? 50,
);

let cleanupTimer: NodeJS.Timeout | null = null;
let isRunning = false;

async function runCleanupCycle() {
  if (isRunning) {
    return;
  }

  isRunning = true;
  try {
    const { inspected, deleted } = await purgeStaleRooms({
      olderThanMinutes: CLEANUP_IDLE_MINUTES,
      limit: CLEANUP_BATCH_LIMIT,
    });

    if (deleted > 0 && process.env.NODE_ENV !== 'production') {
      const summary = JSON.stringify({ inspected, deleted });
      process.stdout.write(`[roomCleanup] purged inactive rooms ${summary}\n`);
    }
  } catch (error) {
    if (process.env.NODE_ENV !== 'production') {
      console.error('[roomCleanup] cleanup cycle failed', error);
    }
  } finally {
    isRunning = false;
  }
}

export function startRoomCleanupService(): void {
  if (!CLEANUP_ENABLED || cleanupTimer) {
    return;
  }

  void runCleanupCycle();

  cleanupTimer = setInterval(() => {
    void runCleanupCycle();
  }, CLEANUP_INTERVAL_MS);

  if (typeof cleanupTimer.unref === 'function') {
    cleanupTimer.unref();
  }
}

export function stopRoomCleanupService(): void {
  if (cleanupTimer) {
    clearInterval(cleanupTimer);
    cleanupTimer = null;
  }
}
