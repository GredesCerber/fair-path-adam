import { prisma } from '../apps/backend/src/lib/prisma';
import { BOT_USER_ID } from '../apps/backend/src/services/botService';

const ZERO = 0;

type PlayerAggregate = {
  userId: string;
  roomId: string;
  honesty: number;
  fairness: number;
  responsibility: number;
  reputation: number;
};

type UserAccumulator = {
  gamesPlayed: number;
  gamesWon: number;
  roundsPlayed: number;
  honestyPoints: number;
  fairnessPoints: number;
  responsibilityPoints: number;
  reputation: number;
};

function ensureAccumulator(map: Map<string, UserAccumulator>, userId: string): UserAccumulator {
  const existing = map.get(userId);
  if (existing) {
    return existing;
  }
  const created: UserAccumulator = {
    gamesPlayed: ZERO,
    gamesWon: ZERO,
    roundsPlayed: ZERO,
    honestyPoints: ZERO,
    fairnessPoints: ZERO,
    responsibilityPoints: ZERO,
    reputation: ZERO,
  };
  map.set(userId, created);
  return created;
}

async function main() {
  const players = await prisma.player.findMany({
    select: {
      userId: true,
      roomId: true,
      honesty: true,
      fairness: true,
      responsibility: true,
      reputation: true,
    },
  });

  const filteredPlayers = players.filter((player) => player.userId !== BOT_USER_ID);
  if (filteredPlayers.length === 0) {
    console.log('[backfill-user-stats] No player records found for real users.');
    return;
  }

  const rooms = await prisma.room.findMany({
    select: {
      id: true,
      roundLimit: true,
      currentRound: true,
    },
  });
  const roomRoundCounts = new Map<string, number>(
    rooms.map((room) => [room.id, Math.max(room.roundLimit ?? ZERO, room.currentRound ?? ZERO, ZERO)]),
  );

  const playersByRoom = new Map<string, PlayerAggregate[]>();
  const userStats = new Map<string, UserAccumulator>();

  for (const player of filteredPlayers) {
    const roundsPlayed = roomRoundCounts.get(player.roomId) ?? ZERO;
    const accumulator = ensureAccumulator(userStats, player.userId);

    accumulator.gamesPlayed += 1;
    accumulator.roundsPlayed += roundsPlayed;
    accumulator.honestyPoints += player.honesty ?? ZERO;
    accumulator.fairnessPoints += player.fairness ?? ZERO;
    accumulator.responsibilityPoints += player.responsibility ?? ZERO;
    accumulator.reputation += player.reputation ?? ZERO;

    const roomEntries = playersByRoom.get(player.roomId) ?? [];
    roomEntries.push({
      userId: player.userId,
      roomId: player.roomId,
      honesty: player.honesty ?? ZERO,
      fairness: player.fairness ?? ZERO,
      responsibility: player.responsibility ?? ZERO,
      reputation: player.reputation ?? ZERO,
    });
    playersByRoom.set(player.roomId, roomEntries);
  }

  for (const [_roomId, entries] of playersByRoom.entries()) {
    if (entries.length === 0) {
      continue;
    }
    const maxScore = entries.reduce((acc, entry) => Math.max(acc, entry.reputation ?? ZERO), Number.NEGATIVE_INFINITY);
    if (!Number.isFinite(maxScore)) {
      continue;
    }
    for (const entry of entries) {
      if ((entry.reputation ?? ZERO) === maxScore) {
        const accumulator = ensureAccumulator(userStats, entry.userId);
        accumulator.gamesWon += 1;
      }
    }
  }

  const updates = Array.from(userStats.entries()).map(([userId, stats]) =>
    prisma.user.update({
      where: { id: userId },
      data: {
        gamesPlayed: stats.gamesPlayed,
        gamesWon: stats.gamesWon,
        roundsPlayed: stats.roundsPlayed,
        honestyPoints: stats.honestyPoints,
        fairnessPoints: stats.fairnessPoints,
        responsibilityPoints: stats.responsibilityPoints,
        reputation: stats.reputation,
      },
    }),
  );

  if (updates.length === 0) {
    console.log('[backfill-user-stats] Nothing to update.');
    return;
  }

  await prisma.$transaction(updates);
  console.log(`[backfill-user-stats] Updated ${updates.length} user profiles.`);
}

main()
  .catch((error) => {
    console.error('[backfill-user-stats] Failed to update user stats', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
