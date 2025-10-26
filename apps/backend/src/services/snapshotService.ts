import { prisma } from '../lib/prisma';

export type CreateSnapshotInput = {
  roomId: string;
  state: unknown;
  phase?: string | null;
  roundIndex?: number | null;
  createdById?: string | null;
};

export async function listSnapshots(roomId: string, limit = 10) {
  const entries = await prisma.gameSnapshot.findMany({
    where: { roomId },
    orderBy: { createdAt: 'desc' },
    take: limit,
  });

  type SnapshotRow = (typeof entries)[number];

  return entries.map((entry: SnapshotRow) => ({
    ...entry,
    state: safeParseJson(entry.state),
  }));
}

export async function createSnapshot(input: CreateSnapshotInput) {
  const { roomId, state, phase, roundIndex, createdById } = input;
  const normalizedPhase = phase ? String(phase).toUpperCase() : null;

  const created = await prisma.gameSnapshot.create({
    data: {
      roomId,
      state: JSON.stringify(state ?? {}),
      phase: normalizedPhase,
  roundIndex: typeof roundIndex === 'number' ? roundIndex : null,
      createdById: createdById ?? null,
    },
  });

  return {
    ...created,
    state: safeParseJson(created.state),
  };
}

function safeParseJson(raw: string) {
  try {
    return JSON.parse(raw);
  } catch (error) {
    return raw;
  }
}
