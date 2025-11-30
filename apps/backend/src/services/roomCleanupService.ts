import { getRoomCleanupSettings } from '../config/roomCleanup';
import { purgeStaleRooms } from './roomService';

const CLEANUP_SETTINGS = getRoomCleanupSettings();
const CLEANUP_ENABLED = CLEANUP_SETTINGS.enabled;
const CLEANUP_INTERVAL_MS = CLEANUP_SETTINGS.intervalMs;
const CLEANUP_IDLE_MINUTES = CLEANUP_SETTINGS.idleTimeoutMinutes;
const CLEANUP_BATCH_LIMIT = CLEANUP_SETTINGS.batchLimit;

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
