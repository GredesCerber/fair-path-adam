import Redis from 'ioredis';

export type RedisClient = Redis;

let cached: RedisClient | null = null;

export function getRedisClient(): RedisClient | null {
  if (cached) {
    return cached;
  }

  const url = process.env.REDIS_URL ?? process.env.REDIS_TLS_URL;
  if (!url) {
    return null;
  }

  cached = new Redis(url, {
    lazyConnect: true,
    maxRetriesPerRequest: 3,
    enableReadyCheck: false
  });

  cached.on('error', (err) => {
    if (process.env.NODE_ENV !== 'production') {
      console.warn('[redis] connection error', err);
    }
  });

  return cached;
}

export async function disconnectRedis() {
  if (cached) {
    await cached.quit();
    cached = null;
  }
}
