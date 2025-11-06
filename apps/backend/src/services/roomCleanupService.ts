import { purgeStaleRooms } from './roomService';

const CLEANUP_ENABLED = process.env.ROOM_AUTOCLEAN_ENABLED !== 'false';
const CLEANUP_INTERVAL_MS = Number(
  process.env.ROOM_AUTOCLEAN_INTERVAL_MS ?? 15 * 60_000,
);
const CLEANUP_IDLE_MINUTES = Number(
  process.env.ROOM_AUTOCLEAN_IDLE_MINUTES ?? 180,
);
const CLEANUP_BATCH_LIMIT = Number(
  process.env.ROOM_AUTOCLEAN_BATCH_LIMIT ?? 10,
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
