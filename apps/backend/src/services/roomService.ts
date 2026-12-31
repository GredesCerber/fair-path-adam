import bcrypt from 'bcryptjs';
import { randomUUID } from 'crypto';
import type { Prisma } from '@prisma/client';
import type {
  GameScoreboardEntry,
  PlayerState,
  Room as SharedRoom,
  RoomConfig,
  RoomConfigPatch,
  RoomListItem,
  RoomParticipantRole,
  RoomPhase,
  RoomStatus,
  RoomStatePayload,
  RoomTimelineEvent,
  RoomTimelineEventType,
  RoomCleanupSnapshot,
  RoomDeletedPayload,
  RoomDeletionReason,
  RoundResultsPayload,
  RoundState,
  RoundSummary,
  VirtueWeights,
} from '@fairpath/shared';
import { prisma } from '../lib/prisma';
import {
  getRoomCleanupSettings,
  getRoomIdleTimeoutMinutes,
} from '../config/roomCleanup';
import { roomManager } from './roomManager';
import { BOT_DISPLAY_NAME, BOT_USER_ID, ensureBotUser } from './botService';

const ROOM_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const ROOM_CODE_LENGTH = Number(process.env.ROOM_CODE_LENGTH ?? 6);
const SALT_ROUNDS = Number(process.env.SALT_ROUNDS ?? 10);

/**
 * Ensures a guest user exists in the database.
 * If userId doesn't exist as a User, creates a minimal guest user record.
 * Returns the userId that should be used.
 */
async function ensureGuestUser(
  userId: string,
  displayName?: string | null,
): Promise<string> {
  const existingUser = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true },
  });

  if (existingUser) {
    return existingUser.id;
  }

  // Create a guest user with minimal data
  const guestDisplayName = displayName ?? `Guest_${userId.slice(0, 6)}`;
  const guestEmail = `guest_${userId}@guest.local`;

  await prisma.user.create({
    data: {
      id: userId,
      email: guestEmail,
      passwordHash: '', // Guest users can't login with password
      displayName: guestDisplayName,
    },
  });

  return userId;
}

const DEFAULT_VIRTUE_WEIGHTS: VirtueWeights = {
  honesty: 1,
  fairness: 1,
  responsibility: 1,
};

const DEFAULT_CONFIG: RoomConfig = {
  minPlayers: 1,
  maxPlayers: 6,
  roundLimit: 6,
  collectTimerSec: 60,
  reviewTimerSec: 90,
  readyTimerSec: 60,
  gracePeriodSec: 30,
  breakTimerSec: 60,
  privacy: 'PUBLIC',
  allowSpectators: false,
  cardPackIds: [],
  locale: 'ru',
  virtueWeights: DEFAULT_VIRTUE_WEIGHTS,
  modifiers: [],
  autoAdvance: true,
  botEnabled: false,
  turnTimerSec: 60,
};

function getReviewTimerSec(config: Partial<RoomConfig>): number | undefined {
  return (config as { reviewTimerSec?: number | undefined }).reviewTimerSec;
}

export type CreateRoomInput = {
  name: string;
  hostUserId?: string | null;
  config?: RoomConfigPatch;
};

export type JoinRoomInput = {
  roomId?: string;
  code?: string;
  userId: string;
  displayName?: string | null;
  password?: string | null;
  role?: RoomParticipantRole;
};

export type LeaveRoomInput = {
  roomId: string;
  userId: string;
};

export type LeaveRoomResult = {
  room: SharedRoom | null;
  deleted: RoomDeletedPayload | null;
};

export type DeleteRoomInput = {
  roomId: string;
  userId: string;
};

export type ToggleReadyInput = {
  roomId: string;
  userId: string;
  ready: boolean;
};

export type StartRoomInput = {
  roomId: string;
  userId: string;
};

export type EndRoundInput = {
  roomId: string;
  userId: string;
};

export type PauseRoomInput = {
  roomId: string;
  userId: string;
};

export type ResumeRoomInput = {
  roomId: string;
  userId: string;
};

export type UpdateRoomConfigInput = {
  roomId: string;
  userId: string;
  patch: RoomConfigPatch;
};

type PlayerSnapshot = {
  id: string;
  userId: string;
  displayName: string;
  position: number;
  honesty: number;
  fairness: number;
  responsibility: number;
  reputation: number;
  status: string;
  isReady: boolean;
  joinedAt: Date;
  lastActiveAt: Date | null;
};

type HostSummary = { id: string; displayName: string };

type PrismaRoomRecord = {
  id: string;
  code: string;
  name: string;
  status: string;
  currentPhase: string | null;
  currentRound: number;
  roundLimit: number;
  currentPlayerId: string | null;
  minPlayers: number | null;
  maxPlayers: number | null;
  turnTimerSec: number | null;
  voteTimerSec: number | null;
  readyTimerSec: number | null;
  allowSpectators: boolean;
  autoAdvance: boolean;
  cardPackIds: string;
  modifiers: string;
  virtueWeights: string;
  config: string;
  isPrivate: boolean;
  passwordHash: string | null;
  createdAt: Date;
  updatedAt: Date;
  hostId: string | null;
};

type RoomWithRelations = PrismaRoomRecord & {
  players: PlayerSnapshot[];
  host: HostSummary | null;
};

const playerSelect = {
  select: {
    id: true,
    userId: true,
    displayName: true,
    position: true,
    honesty: true,
    fairness: true,
    responsibility: true,
    reputation: true,
    status: true,
    isReady: true,
    joinedAt: true,
    lastActiveAt: true,
  },
} as const;

const roomInclude = {
  players: playerSelect,
  host: { select: { id: true, displayName: true } },
} as const;

async function fetchRoomWithRelations(
  roomId: string,
): Promise<RoomWithRelations | null> {
  const room = await prisma.room.findUnique({
    where: { id: roomId },
    include: roomInclude,
  });

  return (room as unknown as RoomWithRelations) ?? null;
}

export async function listRooms(): Promise<RoomListItem[]> {
  const rooms = (await prisma.room.findMany({
    where: { isPrivate: false },
    include: roomInclude,
    orderBy: { createdAt: 'desc' },
  })) as unknown as RoomWithRelations[];

  return rooms.map((room) => serializeRoomListItem(room));
}

export async function getRoomById(roomId: string): Promise<SharedRoom | null> {
  const room = await fetchRoomWithRelations(roomId);
  if (!room) return null;
  return serializeRoom(room);
}

export async function getRoomState(
  roomId: string,
): Promise<RoomStatePayload | null> {
  const snapshot = await roomManager.getSnapshot(roomId);
  if (snapshot) {
    return snapshot.state;
  }

  const state = await refreshRoomSnapshot(roomId);
  return state;
}

export async function createRoom(input: CreateRoomInput): Promise<SharedRoom> {
  const { name, config: configPatch } = input;
  let { hostUserId } = input;
  const code = generateRoomCode();

  // Ensure guest user exists if hostUserId is provided
  if (hostUserId) {
    hostUserId = await ensureGuestUser(hostUserId);
  }

  const baseConfig = mergeConfig(DEFAULT_CONFIG, configPatch ?? {});
  const password = configPatch?.password ?? null;
  const passwordHash = password
    ? await bcrypt.hash(password, SALT_ROUNDS)
    : null;
  const reviewTimerSec =
    getReviewTimerSec(baseConfig) ??
    getReviewTimerSec(DEFAULT_CONFIG) ??
    Math.max(
      60,
      Math.round(
        (baseConfig.collectTimerSec ?? DEFAULT_CONFIG.collectTimerSec ?? 120) *
          0.75,
      ),
    );

  let hostDisplayName: string | undefined;
  if (hostUserId) {
    const hostUser = await prisma.user.findUnique({
      where: { id: hostUserId },
      select: { displayName: true },
    });
    hostDisplayName = hostUser?.displayName ?? fallbackHostName(hostUserId);
  }

  const room = await prisma.room.create({
    data: {
      code,
      name,
      status: 'LOBBY',
      currentPhase: 'LOBBY',
      minPlayers: baseConfig.minPlayers,
      maxPlayers: baseConfig.maxPlayers,
      roundLimit: baseConfig.roundLimit,
      turnTimerSec: baseConfig.turnTimerSec,
      voteTimerSec: reviewTimerSec,
      readyTimerSec: baseConfig.readyTimerSec,
      allowSpectators: baseConfig.allowSpectators,
      autoAdvance: baseConfig.autoAdvance,
      cardPackIds: JSON.stringify(baseConfig.cardPackIds),
      modifiers: JSON.stringify(baseConfig.modifiers),
      virtueWeights: JSON.stringify(baseConfig.virtueWeights),
      config: JSON.stringify(buildConfigOverrides(baseConfig)),
      isPrivate: baseConfig.privacy === 'PRIVATE',
      passwordHash,
      host: hostUserId ? { connect: { id: hostUserId } } : undefined,
      players: hostUserId
        ? {
            create: {
              user: { connect: { id: hostUserId } },
              displayName: hostDisplayName ?? fallbackHostName(hostUserId),
              status: 'ACTIVE',
              isReady: true,
            },
          }
        : undefined,
    },
    include: roomInclude,
  });

  let typed = room as unknown as RoomWithRelations;

  typed = await syncBotParticipant(typed, baseConfig);

  await persistRoomSnapshot(typed);
  await recordRoomTimelineEvent(typed.id, 'room_created', {
    createdBy: hostUserId ?? null,
    hostPlayerId: hostUserId
      ? (typed.players.find((player) => player.userId === hostUserId)?.id ??
        null)
      : null,
    name: typed.name,
    code: typed.code,
  });

  return serializeRoom(typed);
}

export async function joinRoom(input: JoinRoomInput): Promise<SharedRoom> {
  const {
    roomId,
    code,
    displayName,
    password,
    role: requestedRole = 'PLAYER',
  } = input;

  // Ensure guest user exists in database
  const userId = await ensureGuestUser(input.userId, displayName);

  const room = await lookupRoom({ roomId, code });
  if (!room) {
    throw withStatus(new Error('room_not_found'), 404);
  }

  const existingPlayer = room.players.find(
    (player: PlayerSnapshot) => player.userId === userId,
  );
  const existingPlayerStatus = existingPlayer
    ? mapPlayerStatus(existingPlayer.status)
    : null;
  const hasActiveRecord =
    existingPlayerStatus !== null && existingPlayerStatus !== 'LEFT';

  const providedPassword =
    typeof password === 'string' && password.trim().length > 0
      ? password.trim()
      : null;

  if (room.passwordHash) {
    if (providedPassword) {
      const match = await bcrypt.compare(providedPassword, room.passwordHash);
      if (!match) {
        throw withStatus(new Error('invalid_password'), 403);
      }
    } else if (!hasActiveRecord) {
      throw withStatus(new Error('password_required'), 403);
    }
  }

  const config = buildRoomConfig(room);
  const hasPlayerRecord = Boolean(existingPlayer);
  const isExistingActivePlayer =
    existingPlayerStatus !== null && existingPlayerStatus !== 'LEFT';

  const roomStatus = mapRoomStatus(room.status);
  const roomPhase = mapRoomPhase(room.currentPhase);
  const gameOngoing = roomStatus === 'IN_PROGRESS' || roomStatus === 'PAUSED';
  const roundLive =
    roomPhase === 'ROUND_SETUP' ||
    roomPhase === 'ROUND_ACTIVE' ||
    roomPhase === 'BREAK';

  let effectiveRole: RoomParticipantRole = requestedRole;

  if (isExistingActivePlayer && requestedRole === 'SPECTATOR') {
    effectiveRole = 'PLAYER';
  }

  if (
    !hasPlayerRecord &&
    effectiveRole !== 'SPECTATOR' &&
    (gameOngoing || roundLive)
  ) {
    if (!config.allowSpectators) {
      throw withStatus(new Error('room_in_progress'), 409);
    }
    effectiveRole = 'SPECTATOR';
  }

  if (effectiveRole === 'SPECTATOR') {
    if (!config.allowSpectators) {
      throw withStatus(new Error('spectators_not_allowed'), 403);
    }

    await ensureSpectatorEntry(room, userId, displayName);
    await persistRoomSnapshot(room);
    return serializeRoom(room);
  }

  const activePlayers = room.players.filter(
    (player: PlayerSnapshot) => player.status !== 'LEFT',
  );
  const isJoiningAnew = !existingPlayer || existingPlayerStatus === 'LEFT';
  if (
    isJoiningAnew &&
    config.maxPlayers &&
    activePlayers.length >= config.maxPlayers
  ) {
    throw withStatus(new Error('room_full'), 409);
  }

  let playerJustCreated = false;

  if (!existingPlayer) {
    const resolvedDisplayName = await resolveParticipantDisplayName(
      userId,
      displayName,
    );

    await prisma.player.create({
      data: {
        room: { connect: { id: room.id } },
        user: { connect: { id: userId } },
        displayName: resolvedDisplayName,
        status: 'ACTIVE',
        isReady: false,
      },
    });
    playerJustCreated = true;
  } else if (existingPlayerStatus === 'DISCONNECTED') {
    await prisma.player.update({
      where: { id: existingPlayer.id },
      data: { status: 'ACTIVE', lastActiveAt: new Date() },
    });
  } else if (existingPlayerStatus === 'LEFT') {
    await prisma.player.update({
      where: { id: existingPlayer.id },
      data: {
        status: 'ACTIVE',
        isReady: false,
      },
    });
  }

  const refreshed = await prisma.room.findUnique({
    where: { id: room.id },
    include: roomInclude,
  });

  if (!refreshed) {
    await roomManager.deleteSnapshot(room.id);
    throw withStatus(new Error('room_not_found'), 404);
  }

  roomManager.removeSpectator(room.id, userId);

  let typed = refreshed as unknown as RoomWithRelations;

  if (!typed.hostId) {
    const joinedPlayer = typed.players.find(
      (player: PlayerSnapshot) => player.userId === userId,
    );

    if (joinedPlayer) {
      await prisma.$transaction(async (tx) => {
        const current = await tx.room.findUnique({
          where: { id: typed.id },
          select: { hostId: true },
        });

        if (!current?.hostId) {
          await tx.room.update({
            where: { id: typed.id },
            data: { host: { connect: { id: userId } } },
          });
        }
      });

      const promoted = await prisma.room.findUnique({
        where: { id: typed.id },
        include: roomInclude,
      });

      if (promoted) {
        typed = promoted as unknown as RoomWithRelations;
      }
    }
  }

  await persistRoomSnapshot(typed);

  if (playerJustCreated) {
    const joinedPlayer = typed.players.find(
      (player) => player.userId === userId,
    );
    if (joinedPlayer) {
      await recordRoomTimelineEvent(typed.id, 'player_joined', {
        playerId: joinedPlayer.id,
        userId,
        displayName: joinedPlayer.displayName,
      });
    }
  }

  return serializeRoom(typed);
}

export async function leaveRoom(
  input: LeaveRoomInput,
): Promise<LeaveRoomResult> {
  const { roomId, userId } = input;

  const spectatorRemoved = roomManager.removeSpectator(roomId, userId);

  const player = await prisma.player.findFirst({ where: { roomId, userId } });
  if (!player) {
    const roomRecord = await fetchRoomWithRelations(roomId);
    if (!roomRecord) {
      await roomManager.deleteSnapshot(roomId);
      return { room: null, deleted: null };
    }

    if (spectatorRemoved) {
      await persistRoomSnapshot(roomRecord);
    }

    return { room: serializeRoom(roomRecord), deleted: null };
  }

  await prisma.player.update({
    where: { id: player.id },
    data: {
      status: 'LEFT',
      isReady: false,
      lastActiveAt: new Date(),
    },
  });

  const room = await prisma.room.findUnique({ where: { id: roomId } });
  if (room && room.hostId === userId) {
    const candidates = await prisma.player.findMany({
      where: {
        roomId,
        status: { not: 'LEFT' },
        userId: { not: BOT_USER_ID },
      },
      orderBy: { joinedAt: 'asc' },
    });
    const nextHost =
      candidates.find((entry) => entry.status === 'ACTIVE') ?? candidates[0];
    await prisma.room.update({
      where: { id: roomId },
      data: {
        host: nextHost
          ? { connect: { id: nextHost.userId } }
          : { disconnect: true },
      },
    });
  }

  const refreshed = await fetchRoomWithRelations(roomId);
  if (!refreshed) {
    await roomManager.deleteSnapshot(roomId);
    return { room: null, deleted: null };
  }

  await persistRoomSnapshot(refreshed);
  await recordRoomTimelineEvent(roomId, 'player_left', {
    playerId: player.id,
    userId: player.userId,
    displayName: player.displayName,
  });

  const activePlayers = refreshed.players.filter(
    (entry) => entry.status !== 'LEFT',
  );
  const hasHumanPlayers = activePlayers.some(
    (entry) => entry.userId !== BOT_USER_ID,
  );

  if (!hasHumanPlayers) {
    const deleted = await performRoomDeletion(roomId, 'system', userId);
    return { room: null, deleted };
  }

  return { room: serializeRoom(refreshed), deleted: null };
}

export async function deleteRoom(
  input: DeleteRoomInput,
): Promise<RoomDeletedPayload> {
  const { roomId, userId } = input;

  const room = await prisma.room.findUnique({
    where: { id: roomId },
    select: { id: true, hostId: true },
  });

  if (!room) {
    throw withStatus(new Error('room_not_found'), 404);
  }

  if (room.hostId !== userId) {
    throw withStatus(new Error('forbidden'), 403);
  }

  return performRoomDeletion(roomId, 'host_deleted', userId);
}

type PurgeStaleRoomsOptions = {
  olderThanMinutes?: number;
  limit?: number;
  statuses?: string[];
};

type RoomDeletionExecutor = (
  roomId: string,
  reason: RoomDeletionReason,
  deletedBy: string | null,
) => Promise<RoomDeletedPayload>;

let purgeRoomDeletionExecutor: RoomDeletionExecutor = performRoomDeletion;

type AwayCheck = (roomId: string, userId: string) => boolean;

let isAway: AwayCheck = () => false;

/**
 * Tells the cleanup who has only closed the page of a room, for example to
 * read the rules, and is still connected. Such a player keeps the room.
 */
export function setAwayCheck(check: AwayCheck): void {
  isAway = check;
}

export async function purgeStaleRooms(
  options: PurgeStaleRoomsOptions = {},
): Promise<{
  inspected: number;
  deleted: number;
  roomIds: string[];
}> {
  const defaultIdleMinutes = getRoomIdleTimeoutMinutes();
  const {
    olderThanMinutes = defaultIdleMinutes,
    limit = Number(process.env.ROOM_AUTOCLEAN_BATCH_LIMIT ?? 50),
    // include IN_GAME/IN_PROGRESS so rooms with only bots (or disconnected humans) can be considered
    statuses = ['LOBBY', 'PAUSED', 'FINISHED', 'ARCHIVED', 'IN_GAME', 'IN_PROGRESS'],
  } = options;

  if (olderThanMinutes <= 0 || limit <= 0 || statuses.length === 0) {
    return { inspected: 0, deleted: 0, roomIds: [] };
  }

  const cutoff = new Date(Date.now() - olderThanMinutes * 60_000);
  const cutoffMs = cutoff.getTime();

  // Find candidate rooms either updated before the cutoff or where at least one
  // human player's lastActiveAt is already older than the cutoff (so we can
  // detect rooms where humans disconnected but the room row wasn't updated).
  const candidates = await prisma.room.findMany({
    where: {
      status: { in: statuses },
      OR: [
        { updatedAt: { lt: cutoff } },
        {
          players: {
            some: {
              userId: { not: BOT_USER_ID },
              lastActiveAt: { lt: cutoff },
            },
          },
        },
      ],
    },
    include: {
      players: {
        select: {
          id: true,
          userId: true,
          status: true,
          lastActiveAt: true,
        },
      },
    },
    orderBy: { updatedAt: 'asc' },
    take: limit,
  });

  let deleted = 0;
  const removedIds: string[] = [];

  for (const candidate of candidates) {
    const normalizedStatus = String(candidate.status ?? '').toUpperCase();
    const humanPlayers = candidate.players.filter(
      (p) => p.userId !== BOT_USER_ID,
    );
    const hasHumanPlayers = humanPlayers.length > 0;
    const anyHumanActive = humanPlayers.some(
      (p) =>
        p.status !== 'LEFT' &&
        (p.status !== 'DISCONNECTED' || isAway(candidate.id, p.userId)),
    );
    const anyHumanRecent = humanPlayers.some((p) => {
      if (!p.lastActiveAt) return false;
      return new Date(p.lastActiveAt).getTime() >= cutoffMs;
    });
    const humanActivityStale = !anyHumanRecent;
    const updatedStale = candidate.updatedAt.getTime() < cutoffMs;
    const isFinishedStatus =
      normalizedStatus === 'FINISHED' || normalizedStatus === 'ARCHIVED';
    const isLobbyStatus = normalizedStatus === 'LOBBY';

    const shouldDelete = (() => {
      if (!hasHumanPlayers) {
        return true;
      }
      if (!anyHumanActive && humanActivityStale) {
        return true;
      }
      if (isFinishedStatus && updatedStale && humanActivityStale) {
        return true;
      }
      if (isLobbyStatus && updatedStale && !anyHumanActive && humanActivityStale) {
        return true;
      }
      return false;
    })();

    if (!shouldDelete) {
      continue;
    }

    try {
      await purgeRoomDeletionExecutor(candidate.id, 'expired', null);
      deleted += 1;
      removedIds.push(candidate.id);
    } catch (error) {
      if (process.env.NODE_ENV !== 'production') {
        console.warn('[roomService] failed to purge stale room', candidate.id, error);
      }
    }
  }

  return { inspected: candidates.length, deleted, roomIds: removedIds };
}

async function performRoomDeletion(
  roomId: string,
  reason: RoomDeletionReason,
  deletedBy: string | null,
): Promise<RoomDeletedPayload> {
  const room = await prisma.room.findUnique({
    where: { id: roomId },
    select: { id: true, code: true, name: true },
  });

  if (!room) {
    throw withStatus(new Error('room_not_found'), 404);
  }

  const deletedAt = new Date().toISOString();

  await prisma.$transaction(async (tx) => {
    const games = await tx.game.findMany({
      where: { roomId },
      select: { id: true },
    });
    const gameIds = games.map((game) => game.id);

    if (gameIds.length > 0) {
      await tx.answer.deleteMany({ where: { gameId: { in: gameIds } } });
      await tx.choice.deleteMany({ where: { gameId: { in: gameIds } } });
      await tx.game.deleteMany({ where: { id: { in: gameIds } } });
    }

    await tx.vote.deleteMany({ where: { roomId } });
    await tx.message.deleteMany({ where: { roomId } });
    await tx.gameSnapshot.deleteMany({ where: { roomId } });
    await tx.player.deleteMany({ where: { roomId } });
    await tx.room.delete({ where: { id: roomId } });
  });

  await recordRoomTimelineEvent(roomId, 'room_deleted', {
    reason,
    deletedBy: deletedBy ?? null,
    deletedAt,
  });

  await disposeRoomSessions(roomId);
  await roomManager.deleteSnapshot(roomId);

  return {
    roomId,
    code: room.code,
    name: room.name,
    reason,
    deletedAt,
    deletedBy,
  };
}

export function __setRoomDeletionExecutor(
  executor?: RoomDeletionExecutor,
): void {
  purgeRoomDeletionExecutor = executor ?? performRoomDeletion;
}

async function disposeRoomSessions(roomId: string): Promise<void> {
  try {
    const { disposeRoundSession } = await import('./roundSessionService');
    if (typeof disposeRoundSession === 'function') {
      disposeRoundSession(roomId);
    }
  } catch (error) {
    if (process.env.NODE_ENV !== 'production') {
      console.error(
        `[roomService] failed to dispose round session for room ${roomId}`,
        error,
      );
    }
  }

  try {
    const { disposeGameSession } = await import('./gameSessionService');
    if (typeof disposeGameSession === 'function') {
      disposeGameSession(roomId);
    }
  } catch (error) {
    if (process.env.NODE_ENV !== 'production') {
      console.error(
        `[roomService] failed to dispose game session for room ${roomId}`,
        error,
      );
    }
  }

  try {
    const { disposeGameFlow } = await import('./gameFlowService');
    if (typeof disposeGameFlow === 'function') {
      disposeGameFlow(roomId);
    }
  } catch (error) {
    if (process.env.NODE_ENV !== 'production') {
      console.error(
        `[roomService] failed to dispose game flow for room ${roomId}`,
        error,
      );
    }
  }
}

export async function toggleReady(
  input: ToggleReadyInput,
): Promise<SharedRoom> {
  const { roomId, userId, ready } = input;
  const player = await prisma.player.findFirst({ where: { roomId, userId } });

  if (!player) {
    throw withStatus(new Error('player_not_found'), 404);
  }

  await prisma.player.update({
    where: { id: player.id },
    data: { isReady: ready },
  });
  const room = await fetchRoomWithRelations(roomId);
  if (!room) {
    await roomManager.deleteSnapshot(roomId);
    throw withStatus(new Error('room_not_found'), 404);
  }

  await persistRoomSnapshot(room);
  return serializeRoom(room);
}

/** The running start of each room: a second press gets the result of the first. */
const startingRooms = new Map<string, Promise<SharedRoom>>();

export async function startRoom(input: StartRoomInput): Promise<SharedRoom> {
  const { roomId, userId } = input;

  const roomRecord = await prisma.room.findUnique({
    where: { id: roomId },
    include: roomInclude,
  });

  if (!roomRecord) {
    throw withStatus(new Error('room_not_found'), 404);
  }

  if (roomRecord.hostId !== userId) {
    throw withStatus(new Error('forbidden'), 403);
  }

  const running = startingRooms.get(roomId);
  if (running) {
    return running;
  }

  const start = openRoom(
    roomRecord as unknown as RoomWithRelations,
    userId,
  ).finally(() => {
    startingRooms.delete(roomId);
  });
  startingRooms.set(roomId, start);
  return start;
}

async function openRoom(
  room: RoomWithRelations,
  userId: string,
): Promise<SharedRoom> {
  const roomId = room.id;
  let typedRoom = room;

  if (mapRoomStatus(typedRoom.status) !== 'LOBBY') {
    // The snapshot may still show the lobby if saving it failed after the start.
    await persistRoomSnapshot(typedRoom);
    throw withStatus(new Error('room_already_started'), 409);
  }

  const previousPhase = mapRoomPhase(typedRoom.currentPhase);
  const config = buildRoomConfig(typedRoom);

  typedRoom = await syncBotParticipant(typedRoom, config);

  const readyPlayers = typedRoom.players.filter(
    (player: PlayerSnapshot) =>
      player.isReady || player.userId === typedRoom.hostId,
  );

  if (readyPlayers.length < config.minPlayers) {
    throw withStatus(new Error('not_enough_ready_players'), 409);
  }

  const nextPlayerId = readyPlayers[0]?.id ?? typedRoom.players[0]?.id ?? null;

  // The room leaves the lobby only together with a running first round, so a
  // start that fails can be repeated from there.
  const { startGameFlowRound, disposeGameFlow } = await import(
    './gameFlowService'
  );
  await startGameFlowRound(roomId);
  try {
    await prisma.$transaction([
      prisma.room.update({
        where: { id: roomId },
        data: {
          status: 'IN_GAME',
          currentPhase: 'PROMPT',
          currentRound: 1,
          currentPlayerId: nextPlayerId,
        },
      }),
      prisma.player.updateMany({
        where: { roomId },
        data: { isReady: false },
      }),
    ]);
  } catch (error) {
    disposeGameFlow(roomId);
    throw error;
  }

  const refreshed = await fetchRoomWithRelations(roomId);
  if (!refreshed) {
    await roomManager.deleteSnapshot(roomId);
    throw withStatus(new Error('room_not_found'), 404);
  }

  await persistRoomSnapshot(refreshed);
  await recordRoomTimelineEvent(roomId, 'phase_changed', {
    from: previousPhase,
    to: 'PROMPT',
    triggeredBy: userId,
    round: 1,
    nextPlayerId,
  });
  return serializeRoom(refreshed);
}

export async function endRound(input: EndRoundInput): Promise<SharedRoom> {
  const { roomId, userId } = input;

  const room = await prisma.room.findUnique({
    where: { id: roomId },
    include: roomInclude,
  });
  if (!room) {
    throw withStatus(new Error('room_not_found'), 404);
  }

  if (room.hostId !== userId) {
    throw withStatus(new Error('forbidden'), 403);
  }

  const status = mapRoomStatus(room.status);
  if (status === 'LOBBY') {
    throw withStatus(new Error('round_not_started'), 409);
  }

  const previousPhase = mapRoomPhase(room.currentPhase);
  const previousRound = room.currentRound ?? 1;
  const config = buildRoomConfig(room);

  const activePlayers = room.players
    .filter((player: PlayerSnapshot) => player.status !== 'LEFT')
    .sort((a, b) => {
      if (a.position !== b.position) {
        return a.position - b.position;
      }
      return a.joinedAt.getTime() - b.joinedAt.getTime();
    });

  let nextPlayerId: string | null = null;
  if (activePlayers.length > 0) {
    const currentIndex = room.currentPlayerId
      ? activePlayers.findIndex((player) => player.id === room.currentPlayerId)
      : -1;
    const nextIndex =
      currentIndex >= 0 ? (currentIndex + 1) % activePlayers.length : 0;
    nextPlayerId = activePlayers[nextIndex]?.id ?? null;
  }

  const nextRoundNumber = previousRound + 1;
  const willFinish = nextRoundNumber > config.roundLimit;

  await prisma.room.update({
    where: { id: roomId },
    data: {
      status: willFinish ? 'FINISHED' : 'IN_GAME',
      currentPhase: willFinish ? 'FINISHED' : 'PROMPT',
      currentRound: willFinish ? config.roundLimit : nextRoundNumber,
      currentPlayerId: willFinish ? null : nextPlayerId,
    },
  });

  roomManager.clearAllTimers(roomId);

  const refreshed = await fetchRoomWithRelations(roomId);
  if (!refreshed) {
    await roomManager.deleteSnapshot(roomId);
    throw withStatus(new Error('room_not_found'), 404);
  }

  await persistRoomSnapshot(refreshed);

  await recordRoomTimelineEvent(roomId, 'round_finished', {
    round: previousRound,
    triggeredBy: userId,
    nextRound: willFinish ? null : nextRoundNumber,
    nextPlayerId: willFinish ? null : nextPlayerId,
  });

  if (willFinish) {
    await recordRoomTimelineEvent(roomId, 'room_finished', {
      triggeredBy: userId,
      roundsPlayed: config.roundLimit,
    });
  } else {
    await recordRoomTimelineEvent(roomId, 'phase_changed', {
      from: previousPhase,
      to: 'PROMPT',
      triggeredBy: userId,
      round: nextRoundNumber,
      nextPlayerId,
    });
  }

  return serializeRoom(refreshed);
}

export async function prepareRoomForNextRound(
  roomId: string,
  input: {
    nextRoundNumber: number;
    nextPlayerId: string | null;
    reason?: string | null;
  },
): Promise<SharedRoom | null> {
  const { nextRoundNumber, nextPlayerId, reason } = input;

  return roomManager.withLock(roomId, async () => {
    const current = await fetchRoomWithRelations(roomId);
    if (!current) {
      await roomManager.deleteSnapshot(roomId);
      throw withStatus(new Error('room_not_found'), 404);
    }

    const config = buildRoomConfig(current);

    if (nextRoundNumber > config.roundLimit) {
      const alreadyFinished =
        current.status === 'FINISHED' && current.currentPhase === 'FINISHED';

      if (!alreadyFinished) {
        await prisma.room.update({
          where: { id: roomId },
          data: {
            status: 'FINISHED',
            currentPhase: 'FINISHED',
            currentPlayerId: null,
          },
        });
      }

      const finished = await fetchRoomWithRelations(roomId);
      if (!finished) {
        await roomManager.deleteSnapshot(roomId);
        return null;
      }

      await persistRoomSnapshot(finished);
      if (!alreadyFinished) {
        await recordRoomTimelineEvent(roomId, 'room_finished', {
          triggeredBy: null,
          roundsPlayed: config.roundLimit,
        });
      }

      return serializeRoom(finished);
    }

    const previousPhase = mapRoomPhase(current.currentPhase);

    await prisma.room.update({
      where: { id: roomId },
      data: {
        status: 'IN_GAME',
        currentPhase: 'PROMPT',
        currentRound: nextRoundNumber,
        currentPlayerId: nextPlayerId,
      },
    });

    const refreshed = await fetchRoomWithRelations(roomId);
    if (!refreshed) {
      await roomManager.deleteSnapshot(roomId);
      throw withStatus(new Error('room_not_found'), 404);
    }

    await persistRoomSnapshot(refreshed);

    await recordRoomTimelineEvent(roomId, 'phase_changed', {
      from: previousPhase,
      to: 'PROMPT',
      triggeredBy: null,
      round: nextRoundNumber,
      nextPlayerId,
      reason: reason ?? null,
    });

    return serializeRoom(refreshed);
  });
}

export async function pauseRoom(input: PauseRoomInput): Promise<SharedRoom> {
  const { roomId, userId } = input;

  const room = await prisma.room.findUnique({
    where: { id: roomId },
    include: roomInclude,
  });
  if (!room) {
    throw withStatus(new Error('room_not_found'), 404);
  }

  if (room.hostId !== userId) {
    throw withStatus(new Error('forbidden'), 403);
  }

  const status = mapRoomStatus(room.status);
  if (status === 'PAUSED') {
    const typed = room as unknown as RoomWithRelations;
    await persistRoomSnapshot(typed);
    return serializeRoom(typed);
  }

  if (status !== 'IN_PROGRESS') {
    throw withStatus(new Error('room_not_active'), 409);
  }

  await prisma.room.update({
    where: { id: roomId },
    data: { status: 'PAUSED' },
  });
  roomManager.clearAllTimers(roomId);

  const refreshed = await fetchRoomWithRelations(roomId);
  if (!refreshed) {
    await roomManager.deleteSnapshot(roomId);
    throw withStatus(new Error('room_not_found'), 404);
  }

  await persistRoomSnapshot(refreshed);
  await recordRoomTimelineEvent(roomId, 'room_paused', {
    triggeredBy: userId,
    phase: mapRoomPhase(refreshed.currentPhase),
    round: refreshed.currentRound,
  });

  return serializeRoom(refreshed);
}

export async function resumeRoom(input: ResumeRoomInput): Promise<SharedRoom> {
  const { roomId, userId } = input;

  const room = await prisma.room.findUnique({
    where: { id: roomId },
    include: roomInclude,
  });
  if (!room) {
    throw withStatus(new Error('room_not_found'), 404);
  }

  if (room.hostId !== userId) {
    throw withStatus(new Error('forbidden'), 403);
  }

  const status = mapRoomStatus(room.status);
  if (status !== 'PAUSED') {
    throw withStatus(new Error('room_not_paused'), 409);
  }

  await prisma.room.update({
    where: { id: roomId },
    data: { status: 'IN_GAME' },
  });

  const refreshed = await fetchRoomWithRelations(roomId);
  if (!refreshed) {
    await roomManager.deleteSnapshot(roomId);
    throw withStatus(new Error('room_not_found'), 404);
  }

  await persistRoomSnapshot(refreshed);
  await recordRoomTimelineEvent(roomId, 'room_resumed', {
    triggeredBy: userId,
    phase: mapRoomPhase(refreshed.currentPhase),
    round: refreshed.currentRound,
  });

  return serializeRoom(refreshed);
}

export async function updateRoomConfig(
  input: UpdateRoomConfigInput,
): Promise<SharedRoom> {
  const { roomId, userId, patch } = input;

  const room = await prisma.room.findUnique({
    where: { id: roomId },
    include: roomInclude,
  });
  if (!room) {
    throw withStatus(new Error('room_not_found'), 404);
  }

  if (room.hostId !== userId) {
    throw withStatus(new Error('forbidden'), 403);
  }

  const baseConfig = buildRoomConfig(room);
  const merged = mergeConfig(baseConfig, patch);

  if (merged.minPlayers > merged.maxPlayers) {
    throw withStatus(new Error('invalid_player_limits'), 422);
  }

  const reviewTimerSec =
    getReviewTimerSec(merged) ??
    getReviewTimerSec(DEFAULT_CONFIG) ??
    Math.max(
      60,
      Math.round(
        (merged.collectTimerSec ?? DEFAULT_CONFIG.collectTimerSec ?? 120) *
          0.75,
      ),
    );

  const updateData: {
    minPlayers: number;
    maxPlayers: number;
    roundLimit: number;
    turnTimerSec: number;
    voteTimerSec: number;
    readyTimerSec: number;
    allowSpectators: boolean;
    autoAdvance: boolean;
    cardPackIds: string;
    modifiers: string;
    virtueWeights: string;
    isPrivate: boolean;
    config: string;
    passwordHash?: string | null;
  } = {
    minPlayers: merged.minPlayers,
    maxPlayers: merged.maxPlayers,
    roundLimit: merged.roundLimit,
    turnTimerSec:
      merged.turnTimerSec ??
      DEFAULT_CONFIG.turnTimerSec ??
      DEFAULT_CONFIG.collectTimerSec ??
      120,
    voteTimerSec: reviewTimerSec,
    readyTimerSec: merged.readyTimerSec ?? DEFAULT_CONFIG.readyTimerSec ?? 60,
    allowSpectators: merged.allowSpectators,
    autoAdvance: merged.autoAdvance,
    cardPackIds: JSON.stringify(merged.cardPackIds),
    modifiers: JSON.stringify(merged.modifiers),
    virtueWeights: JSON.stringify(merged.virtueWeights),
    isPrivate: merged.privacy === 'PRIVATE',
    config: JSON.stringify(buildConfigOverrides(merged)),
  };

  if (patch && Object.prototype.hasOwnProperty.call(patch, 'password')) {
    updateData.passwordHash = patch.password
      ? await bcrypt.hash(patch.password, SALT_ROUNDS)
      : null;
  }

  const metaUpdate: { name?: string } = {};
  if (patch && typeof patch.name === 'string' && patch.name.trim().length > 0) {
    metaUpdate.name = patch.name.trim().slice(0, 64);
  }

  await prisma.room.update({
    where: { id: roomId },
    data: { ...metaUpdate, ...updateData },
  });
  let refreshed = await fetchRoomWithRelations(roomId);
  if (!refreshed) {
    await roomManager.deleteSnapshot(roomId);
    throw withStatus(new Error('room_not_found'), 404);
  }

  refreshed = await syncBotParticipant(refreshed, merged);

  try {
    const { updateRoundSessionAutoAdvance } = await import(
      './roundSessionService'
    );
    updateRoundSessionAutoAdvance(
      roomId,
      merged.autoAdvance ?? DEFAULT_CONFIG.autoAdvance,
    );
  } catch (sessionError) {
    if (process.env.NODE_ENV !== 'production') {
      console.warn(
        '[roomService] failed to update round session auto-advance settings',
        sessionError,
      );
    }
  }

  await persistRoomSnapshot(refreshed);
  await recordRoomTimelineEvent(roomId, 'config_updated', {
    updatedBy: userId,
    patch: sanitizeConfigPatchForTimeline(patch),
  });
  return serializeRoom(refreshed);
}

export async function syncRoomRoundPhase(
  roomId: string,
  roundState: RoundState,
  reason: string | null = null,
): Promise<RoomStatePayload> {
  return roomManager.withLock(roomId, async () => {
    const current = await fetchRoomWithRelations(roomId);
    if (!current) {
      await roomManager.deleteSnapshot(roomId);
      throw withStatus(new Error('room_not_found'), 404);
    }

    const previousPhase = mapRoomPhase(current.currentPhase);
    const nextPhase = mapRoundPhaseToRoomPhase(roundState.phase);
    const nextPlayerId = roundState.activePlayerId ?? null;

    await prisma.room.update({
      where: { id: roomId },
      data: {
        currentPhase: nextPhase,
        currentPlayerId: nextPlayerId,
      },
    });

    const refreshed = await fetchRoomWithRelations(roomId);
    if (!refreshed) {
      await roomManager.deleteSnapshot(roomId);
      throw withStatus(new Error('room_not_found'), 404);
    }

    await persistRoomSnapshot(refreshed);

    if (previousPhase !== nextPhase) {
      await recordRoomTimelineEvent(roomId, 'phase_changed', {
        from: previousPhase,
        to: nextPhase,
        round: roundState.roundNumber,
        roundPhase: roundState.phase,
        reason,
      });
    }

    return buildRoomState(refreshed);
  });
}

export async function applyRoundOutcome(
  roomId: string,
  summary: RoundSummary,
  results: RoundResultsPayload | null,
): Promise<RoomStatePayload> {
  return roomManager.withLock(roomId, async () => {
    const current = await fetchRoomWithRelations(roomId);
    if (!current) {
      await roomManager.deleteSnapshot(roomId);
      throw withStatus(new Error('room_not_found'), 404);
    }

    const refreshed = await fetchRoomWithRelations(roomId);
    if (!refreshed) {
      await roomManager.deleteSnapshot(roomId);
      throw withStatus(new Error('room_not_found'), 404);
    }

    await persistRoomSnapshot(refreshed);

    await recordRoomTimelineEvent(roomId, 'score_applied', {
      roundId: summary.roundId,
      roundNumber: summary.roundNumber,
      topAnswerId: summary.topAnswerId ?? null,
      scores: summary.scores,
      answersCount: results?.answers?.length ?? 0,
      committed: false,
    });

    return buildRoomState(refreshed);
  });
}

export async function commitFinalScoreboard(
  roomId: string,
  scoreboard: GameScoreboardEntry[],
  committedAt: string,
): Promise<RoomStatePayload> {
  return roomManager.withLock(roomId, async () => {
    const current = await fetchRoomWithRelations(roomId);
    if (!current) {
      await roomManager.deleteSnapshot(roomId);
      throw withStatus(new Error('room_not_found'), 404);
    }
    // Build updates for both Player and User aggregates.
    // First, resolve player -> user mapping for the provided player ids.
    const playerIds = scoreboard.map((s) => s.playerId);
    const players = await prisma.player.findMany({
      where: { id: { in: playerIds } },
      select: { id: true, userId: true },
    });
    const playerMap = new Map(players.map((p) => [p.id, p.userId]));

    // The highest total marks the winners. It is compared as it was scored: the
    // rounded points could make the second place equal to the first.
    const maxTotal = Math.max(...scoreboard.map((entry) => entry.totalPoints));

    const txOps: Prisma.PrismaPromise<unknown>[] = [];

    for (const entry of scoreboard) {
      const honestyDelta = normalizeScoreDelta(entry.honestyTotal);
      const fairnessDelta = normalizeScoreDelta(entry.justiceTotal);
      const responsibilityDelta = normalizeScoreDelta(entry.responsibilityTotal);
      const reputationDelta = normalizeScoreDelta(entry.totalPoints);

      const playerUpdateNeeded =
        honestyDelta !== 0 || fairnessDelta !== 0 || responsibilityDelta !== 0 || reputationDelta !== 0;

      if (playerUpdateNeeded) {
        txOps.push(
          prisma.player.update({
            where: { id: entry.playerId },
            data: {
              honesty: { increment: honestyDelta },
              fairness: { increment: fairnessDelta },
              responsibility: { increment: responsibilityDelta },
              reputation: { increment: reputationDelta },
            },
          }),
        );
      }

      const userId = playerMap.get(entry.playerId) ?? null;
      if (userId && userId !== BOT_USER_ID) {
        const userData: Prisma.UserUpdateInput = {};
        if (honestyDelta !== 0) {
          userData.honestyPoints = { increment: honestyDelta };
        }
        if (fairnessDelta !== 0) {
          userData.fairnessPoints = { increment: fairnessDelta };
        }
        if (responsibilityDelta !== 0) {
          userData.responsibilityPoints = { increment: responsibilityDelta };
        }
        if (reputationDelta !== 0) {
          userData.reputation = { increment: reputationDelta };
        }

        userData.gamesPlayed = { increment: 1 };
        const roundsToAdd = entry.rounds?.length ?? 0;
        if (roundsToAdd > 0) {
          userData.roundsPlayed = { increment: roundsToAdd };
        }

        // Nobody wins a game in which nobody scored.
        if (maxTotal > 0 && entry.totalPoints === maxTotal) {
          userData.gamesWon = { increment: 1 };
        }

        txOps.push(
          prisma.user.update({
            where: { id: userId },
            data: userData,
          }),
        );
      }
    }

    txOps.push(
      prisma.room.update({
        where: { id: roomId },
        data: {
          status: 'FINISHED',
          currentPhase: 'FINISHED',
          currentPlayerId: null,
        },
      }),
    );
    // A finished room already has its statistics: a repeat adds nothing.
    if (current.status !== 'FINISHED') {
      await prisma.$transaction(txOps);
    }

    const refreshed = await fetchRoomWithRelations(roomId);
    if (!refreshed) {
      await roomManager.deleteSnapshot(roomId);
      throw withStatus(new Error('room_not_found'), 404);
    }

    await persistRoomSnapshot(refreshed);

    await recordRoomTimelineEvent(roomId, 'score_committed', {
      committedAt,
      scoreboard: scoreboard.map((entry) => ({
        playerId: entry.playerId,
        honesty: entry.honestyTotal,
        fairness: entry.justiceTotal,
        responsibility: entry.responsibilityTotal,
        total: entry.totalPoints,
      })),
    });

    return buildRoomState(refreshed);
  });
}

/** Records that a player's last connection to a room closed. */
export async function markPlayerDisconnected(
  roomId: string,
  userId: string,
): Promise<boolean> {
  const { count } = await prisma.player.updateMany({
    where: { roomId, userId, status: { in: ['ACTIVE'] } },
    data: { status: 'DISCONNECTED', lastActiveAt: new Date() },
  });
  if (count === 0) {
    return false;
  }
  const room = await fetchRoomWithRelations(roomId);
  if (room) {
    await persistRoomSnapshot(room);
  }
  return true;
}

/** Restarts the idle time of a room when a player who was away disconnects. */
export async function touchDisconnectedPlayer(
  roomId: string,
  userId: string,
): Promise<void> {
  await prisma.player.updateMany({
    where: { roomId, userId, status: 'DISCONNECTED' },
    data: { lastActiveAt: new Date() },
  });
}

/**
 * Nobody is connected to a server that has just started, whatever the previous
 * run left in the database; players become active again when they rejoin.
 */
export async function markEveryoneDisconnected(): Promise<void> {
  await prisma.player.updateMany({
    where: { status: 'ACTIVE', userId: { not: BOT_USER_ID } },
    data: { status: 'DISCONNECTED', lastActiveAt: new Date() },
  });
}

/**
 * Passes the host role to a connected person when the host is not connected.
 * Returns whether the host changed.
 */
export async function transferHost(
  roomId: string,
  connectedUserIds: Set<string>,
): Promise<boolean> {
  const room = await prisma.room.findUnique({ where: { id: roomId } });
  if (!room?.hostId || connectedUserIds.has(room.hostId)) return false;
  const candidates = await prisma.player.findMany({
    where: {
      roomId,
      status: 'ACTIVE',
      userId: { in: [...connectedUserIds], not: BOT_USER_ID },
    },
    orderBy: { joinedAt: 'asc' },
  });
  if (!candidates.length) return false;
  await prisma.room.update({
    where: { id: roomId },
    data: { host: { connect: { id: candidates[0].userId } } },
  });
  const refreshed = await fetchRoomWithRelations(roomId);
  if (refreshed) await persistRoomSnapshot(refreshed);
  return true;
}

async function syncBotParticipant(
  room: RoomWithRelations,
  config: RoomConfig,
): Promise<RoomWithRelations> {
  if (config.botEnabled) {
    return ensureBotParticipant(room);
  }
  return removeBotParticipant(room);
}

async function ensureBotParticipant(
  room: RoomWithRelations,
): Promise<RoomWithRelations> {
  await ensureBotUser();

  const existing = room.players.find((player) => player.userId === BOT_USER_ID);
  const joinPosition = computeNextPosition(room.players);
  let shouldRecordJoin = false;

  if (existing) {
    const needsReactivation = existing.status === 'LEFT';
    const needsDisplayNameUpdate = existing.displayName !== BOT_DISPLAY_NAME;
    const needsReadyUpdate = !existing.isReady;

    if (needsReactivation || needsDisplayNameUpdate || needsReadyUpdate) {
      await prisma.player.update({
        where: { id: existing.id },
        data: {
          status: 'ACTIVE',
          isReady: true,
          displayName: BOT_DISPLAY_NAME,
          position: existing.position ?? joinPosition,
        },
      });
      shouldRecordJoin = needsReactivation;
    }
  } else {
    await prisma.player.create({
      data: {
        room: { connect: { id: room.id } },
        user: { connect: { id: BOT_USER_ID } },
        displayName: BOT_DISPLAY_NAME,
        status: 'ACTIVE',
        isReady: true,
        position: joinPosition,
      },
    });
    shouldRecordJoin = true;
  }

  const refreshed = await fetchRoomWithRelations(room.id);
  if (!refreshed) {
    return room;
  }

  if (shouldRecordJoin) {
    const botPlayer = refreshed.players.find(
      (player) => player.userId === BOT_USER_ID,
    );
    if (botPlayer) {
      await recordRoomTimelineEvent(room.id, 'player_joined', {
        playerId: botPlayer.id,
        userId: BOT_USER_ID,
        displayName: BOT_DISPLAY_NAME,
        isBot: true,
      });
    }
  }

  return refreshed;
}

async function removeBotParticipant(
  room: RoomWithRelations,
): Promise<RoomWithRelations> {
  const existing = room.players.find(
    (player) => player.userId === BOT_USER_ID && player.status !== 'LEFT',
  );
  if (!existing) {
    return room;
  }

  await prisma.player.update({
    where: { id: existing.id },
    data: {
      status: 'LEFT',
      isReady: false,
    },
  });

  const refreshed = await fetchRoomWithRelations(room.id);
  if (!refreshed) {
    return room;
  }

  await recordRoomTimelineEvent(room.id, 'player_left', {
    playerId: existing.id,
    userId: BOT_USER_ID,
    displayName: BOT_DISPLAY_NAME,
    isBot: true,
  });

  return refreshed;
}

function computeNextPosition(players: PlayerSnapshot[]): number {
  if (players.length === 0) {
    return 1;
  }
  const highest = players.reduce(
    (acc, player) => Math.max(acc, player.position ?? 0),
    0,
  );
  return highest + 1;
}

async function resolveParticipantDisplayName(
  userId: string,
  preferred?: string | null,
): Promise<string> {
  const trimmedPreferred = preferred?.trim();
  if (trimmedPreferred) {
    return trimmedPreferred;
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { displayName: true },
  });
  if (user?.displayName) {
    return user.displayName;
  }

  return `Player-${userId.slice(0, 6)}`;
}

function computeSpectatorPosition(
  room: RoomWithRelations,
  currentSpectators: PlayerState[],
): number {
  const base = room.players.length + 1;
  return base + currentSpectators.length;
}

async function ensureSpectatorEntry(
  room: RoomWithRelations,
  userId: string,
  displayName?: string | null,
): Promise<PlayerState> {
  const nowIso = new Date().toISOString();
  const existingSpectators = roomManager.getSpectators(room.id);
  const existing = existingSpectators.find(
    (spectator) => spectator.userId === userId,
  );

  if (existing) {
    const updated: PlayerState = {
      ...existing,
      displayName: displayName?.trim()
        ? displayName.trim()
        : existing.displayName,
      lastActiveAt: nowIso,
    };
    roomManager.upsertSpectator(room.id, updated);
    return updated;
  }

  const resolvedDisplayName = await resolveParticipantDisplayName(
    userId,
    displayName,
  );
  const spectatorState: PlayerState = {
    id: `spectator:${room.id}:${userId}`,
    userId,
    displayName: resolvedDisplayName,
    position: computeSpectatorPosition(room, existingSpectators),
    honestyPoints: 0,
    fairnessPoints: 0,
    responsibilityPoints: 0,
    reputationPoints: 0,
    status: 'ACTIVE',
    role: 'SPECTATOR',
    isReady: false,
    isHost: false,
    joinedAt: nowIso,
    lastActiveAt: nowIso,
  };

  roomManager.upsertSpectator(room.id, spectatorState);
  return spectatorState;
}

function buildConfigOverrides(config: RoomConfig): Record<string, unknown> {
  return {
    botEnabled: Boolean(config.botEnabled),
    locale: config.locale ?? undefined,
  };
}

function serializeRoomListItem(room: RoomWithRelations): RoomListItem {
  const config = buildRoomConfig(room);
  const status = mapRoomStatus(room.status);
  const activePlayers = room.players.filter(
    (player: PlayerSnapshot) => player.status !== 'LEFT',
  );
  const readyPlayers = activePlayers.filter(
    (player: PlayerSnapshot) =>
      player.isReady || (room.hostId && player.userId === room.hostId),
  );
  const readyThreshold = config.minPlayers ?? activePlayers.length;
  return {
    id: room.id,
    code: room.code,
    name: room.name,
    status,
    phase: mapRoomPhase(room.currentPhase),
    playersCount: activePlayers.length,
    maxPlayers: room.maxPlayers,
    minPlayers: config.minPlayers,
    isPrivate: config.privacy === 'PRIVATE',
    hostId: room.hostId ?? '',
    hostDisplayName: room.host?.displayName ?? '',
    readyCount: readyPlayers.length,
    readyThreshold,
    isReadyToStart:
      status === 'LOBBY' &&
      readyPlayers.length >= readyThreshold &&
      activePlayers.length >= readyThreshold,
    updatedAt: room.updatedAt.toISOString(),
  };
}

function serializeRoom(room: RoomWithRelations): SharedRoom {
  const config = buildRoomConfig(room);
  const spectators = roomManager.getSpectators(room.id);

  const serialized = {
    id: room.id,
    code: room.code,
    name: room.name,
    hostId: room.hostId ?? '',
    host: room.host
      ? { id: room.host.id, displayName: room.host.displayName }
      : null,
    status: mapRoomStatus(room.status),
    phase: mapRoomPhase(room.currentPhase),
    createdAt: room.createdAt.toISOString(),
    updatedAt: room.updatedAt.toISOString(),
    currentRound: room.currentRound,
    roundLimit: room.roundLimit,
    currentPlayerId: room.currentPlayerId,
    maxPlayers: room.maxPlayers,
    minPlayers: room.minPlayers,
    isPrivate: config.privacy === 'PRIVATE',
    allowSpectators: config.allowSpectators,
    autoAdvance: config.autoAdvance,
    config,
    players: room.players.map((player: PlayerSnapshot) =>
      serializePlayer(player, room.hostId),
    ),
    spectators,
  } as unknown as SharedRoom;

  return serialized;
}

function mapRoundPhaseToRoomPhase(phase: RoundState['phase']): RoomPhase {
  switch (phase) {
    case 'SETUP':
    case 'PROMPT':
      return 'ROUND_SETUP';
    case 'COLLECTING':
    case 'REVIEW':
    case 'SCORING':
      return 'ROUND_ACTIVE';
    case 'COMPLETE':
      return 'BREAK';
    default:
      return 'LOBBY';
  }
}

function normalizeScoreDelta(value: number | undefined): number {
  if (
    typeof value !== 'number' ||
    Number.isNaN(value) ||
    !Number.isFinite(value)
  ) {
    return 0;
  }
  return Math.round(value);
}

async function persistRoomSnapshot(room: RoomWithRelations): Promise<void> {
  const state = buildRoomState(room);
  await roomManager.saveSnapshot(room.id, state);
}

async function refreshRoomSnapshot(
  roomId: string,
): Promise<RoomStatePayload | null> {
  const room = await fetchRoomWithRelations(roomId);
  if (!room) {
    await roomManager.deleteSnapshot(roomId);
    return null;
  }

  const state = buildRoomState(room);
  await roomManager.saveSnapshot(room.id, state);
  return state;
}

function buildRoomState(room: RoomWithRelations): RoomStatePayload {
  const timeline = roomManager.getTimeline(room.id);
  const lastEventId =
    timeline.length > 0
      ? timeline[timeline.length - 1].id
      : `${room.updatedAt.getTime()}`;

  return {
    room: serializeRoom(room),
    timers: roomManager.getTimerState(room.id),
    timeline,
    lastEventId,
    phaseVersion: room.updatedAt.getTime(),
    cleanup: buildRoomCleanupSnapshot(room),
  };
}

function buildRoomCleanupSnapshot(
  room: RoomWithRelations,
): RoomCleanupSnapshot {
  const settings = getRoomCleanupSettings();
  const humanPlayers = room.players.filter(
    (player) => player.userId !== BOT_USER_ID,
  );
  const activeHumanPlayers = humanPlayers.filter(
    (player) => player.status !== 'LEFT' && player.status !== 'DISCONNECTED',
  );

  let lastHumanActivityMs = 0;
  for (const player of humanPlayers) {
    if (player.lastActiveAt) {
      lastHumanActivityMs = Math.max(
        lastHumanActivityMs,
        player.lastActiveAt.getTime(),
      );
    }
  }

  const referenceMs =
    lastHumanActivityMs > 0 ? lastHumanActivityMs : room.updatedAt.getTime();

  const inactiveSince =
    settings.enabled && activeHumanPlayers.length === 0
      ? new Date(referenceMs).toISOString()
      : null;

  const expiresAt =
    inactiveSince && settings.enabled
      ? new Date(referenceMs + settings.idleTimeoutMs).toISOString()
      : null;

  return {
    enabled: settings.enabled,
    idleTimeoutMs: settings.idleTimeoutMs,
    idleTimeoutMinutes: settings.idleTimeoutMinutes,
    humanCount: humanPlayers.length,
    activeHumanCount: activeHumanPlayers.length,
    lastHumanActivityAt:
      lastHumanActivityMs > 0
        ? new Date(lastHumanActivityMs).toISOString()
        : null,
    inactiveSince,
    expiresAt,
  };
}

function serializePlayer(
  player: PlayerSnapshot,
  hostId?: string | null,
): PlayerState {
  const isHost = Boolean(hostId && player.userId === hostId);
  return {
    id: player.id,
    userId: player.userId,
    displayName: player.displayName,
    position: player.position ?? 0,
    honestyPoints: player.honesty ?? 0,
    fairnessPoints: player.fairness ?? 0,
    responsibilityPoints: player.responsibility ?? 0,
    reputationPoints: player.reputation ?? 0,
    status: mapPlayerStatus(player.status),
    role: isHost ? 'HOST' : player.userId === BOT_USER_ID ? 'BOT' : 'PLAYER',
    isHost,
    isReady: player.isReady,
    joinedAt: player.joinedAt.toISOString(),
    lastActiveAt: player.lastActiveAt?.toISOString() ?? null,
    socketId: undefined,
  };
}

function buildRoomConfig(room: PrismaRoomRecord): RoomConfig {
  const parsedVirtueWeights = safeParseJSON<VirtueWeights>(
    room.virtueWeights,
    DEFAULT_VIRTUE_WEIGHTS,
  );
  const cardPackIds = safeParseJSON<string[]>(room.cardPackIds, []);
  const modifiers = safeParseJSON<string[]>(room.modifiers, []);
  const collectTimerSec =
    room.turnTimerSec ?? DEFAULT_CONFIG.collectTimerSec ?? 120;
  const reviewTimerSec =
    room.voteTimerSec ??
    getReviewTimerSec(DEFAULT_CONFIG) ??
    Math.max(60, Math.round(collectTimerSec * 0.75));
  const readyTimerSec = room.readyTimerSec ?? DEFAULT_CONFIG.readyTimerSec;
  const breakTimerSec = DEFAULT_CONFIG.breakTimerSec;
  const base: RoomConfig = {
    minPlayers: room.minPlayers ?? DEFAULT_CONFIG.minPlayers,
    maxPlayers: room.maxPlayers ?? DEFAULT_CONFIG.maxPlayers,
    roundLimit: room.roundLimit ?? DEFAULT_CONFIG.roundLimit,
    collectTimerSec,
    reviewTimerSec,
    readyTimerSec,
    gracePeriodSec: DEFAULT_CONFIG.gracePeriodSec,
    breakTimerSec,
    privacy: room.isPrivate ? 'PRIVATE' : 'PUBLIC',
    allowSpectators: room.allowSpectators,
    cardPackIds,
    locale: undefined,
    virtueWeights: parsedVirtueWeights,
    modifiers,
    autoAdvance: room.autoAdvance ?? DEFAULT_CONFIG.autoAdvance,
    botEnabled: DEFAULT_CONFIG.botEnabled,
    turnTimerSec: collectTimerSec,
  };

  const configOverrides = safeParseJSON<Partial<RoomConfig>>(room.config, {});
  return mergeConfig(base, configOverrides);
}

const CONFIG_BOUNDS: Array<[keyof RoomConfig, number, number]> = [
  ['roundLimit', 1, 20],
  ['minPlayers', 1, 16],
  ['maxPlayers', 2, 16],
  ['turnTimerSec', 10, 600],
  ['collectTimerSec', 10, 600],
  ['reviewTimerSec' as keyof RoomConfig, 10, 600],
  ['voteTimerSec', 10, 600],
  ['readyTimerSec', 10, 600],
  ['breakTimerSec', 10, 600],
];

/** Settings come from the client: keep numbers sane (huge timers overflow). */
function clampConfig(config: RoomConfig): RoomConfig {
  const values = config as unknown as Record<string, unknown>;
  for (const [key, min, max] of CONFIG_BOUNDS) {
    const value = values[key];
    if (value === undefined || value === null) continue;
    const numeric = Math.round(Number(value));
    values[key] = Number.isFinite(numeric)
      ? Math.min(max, Math.max(min, numeric))
      : min;
  }
  return config;
}

function mergeConfig(
  base: RoomConfig,
  patch: Partial<RoomConfigPatch | RoomConfig>,
): RoomConfig {
  if (!patch || typeof patch !== 'object') {
    return { ...base };
  }

  type ExtendedRoomConfig = RoomConfig & {
    reviewTimerSec?: number;
    voteTimerSec?: number;
    showcaseTimerSec?: number;
  };

  const {
    password: _password,
    name: _name,
    collectTimerSec: collectOverride,
    turnTimerSec: turnOverride,
    reviewTimerSec: reviewOverride,
    voteTimerSec: legacyVoteOverride,
    showcaseTimerSec: legacyShowcaseOverride,
    ...rest
  } = patch as (Partial<RoomConfigPatch> & Partial<RoomConfig>) & {
    reviewTimerSec?: number;
    voteTimerSec?: number;
    showcaseTimerSec?: number;
  };

  const next: ExtendedRoomConfig = {
    ...(base as ExtendedRoomConfig),
    ...(rest as Partial<RoomConfig>),
  } as ExtendedRoomConfig;

  if (rest.cardPackIds) {
    next.cardPackIds = [...new Set(rest.cardPackIds)];
  }

  if (rest.virtueWeights) {
    next.virtueWeights = {
      honesty: rest.virtueWeights.honesty ?? base.virtueWeights.honesty,
      fairness: rest.virtueWeights.fairness ?? base.virtueWeights.fairness,
      responsibility:
        rest.virtueWeights.responsibility ?? base.virtueWeights.responsibility,
    };
  }

  if (rest.modifiers) {
    next.modifiers = [...new Set(rest.modifiers)];
  }

  if (typeof rest.privacy !== 'undefined') {
    next.privacy = rest.privacy;
  }

  if (
    Object.prototype.hasOwnProperty.call(rest, 'botEnabled') &&
    typeof (rest as Partial<RoomConfig>).botEnabled === 'boolean'
  ) {
    next.botEnabled = Boolean((rest as Partial<RoomConfig>).botEnabled);
  }

  const resolvedCollect = (() => {
    if (
      typeof collectOverride === 'number' &&
      !Number.isNaN(collectOverride) &&
      collectOverride > 0
    ) {
      return collectOverride;
    }
    if (
      typeof turnOverride === 'number' &&
      !Number.isNaN(turnOverride) &&
      turnOverride > 0
    ) {
      return turnOverride;
    }
    if (
      typeof next.collectTimerSec === 'number' &&
      !Number.isNaN(next.collectTimerSec) &&
      next.collectTimerSec > 0
    ) {
      return next.collectTimerSec;
    }
    if (
      typeof base.collectTimerSec === 'number' &&
      !Number.isNaN(base.collectTimerSec) &&
      base.collectTimerSec > 0
    ) {
      return base.collectTimerSec;
    }
    if (
      typeof base.turnTimerSec === 'number' &&
      !Number.isNaN(base.turnTimerSec) &&
      base.turnTimerSec > 0
    ) {
      return base.turnTimerSec;
    }
    return 120;
  })();

  next.collectTimerSec = resolvedCollect;
  next.turnTimerSec = resolvedCollect;

  const resolvedReview = (() => {
    if (
      typeof reviewOverride === 'number' &&
      !Number.isNaN(reviewOverride) &&
      reviewOverride > 0
    ) {
      return reviewOverride;
    }
    const legacySegments: number[] = [];
    if (
      typeof legacyVoteOverride === 'number' &&
      !Number.isNaN(legacyVoteOverride) &&
      legacyVoteOverride > 0
    ) {
      legacySegments.push(legacyVoteOverride);
    }
    if (
      typeof legacyShowcaseOverride === 'number' &&
      !Number.isNaN(legacyShowcaseOverride) &&
      legacyShowcaseOverride > 0
    ) {
      legacySegments.push(legacyShowcaseOverride);
    }
    if (legacySegments.length > 0) {
      return legacySegments.reduce((total, value) => total + value, 0);
    }
    const nextReview = getReviewTimerSec(next);
    if (
      typeof nextReview === 'number' &&
      !Number.isNaN(nextReview) &&
      nextReview > 0
    ) {
      return nextReview;
    }
    const baseReview = getReviewTimerSec(base);
    if (
      typeof baseReview === 'number' &&
      !Number.isNaN(baseReview) &&
      baseReview > 0
    ) {
      return baseReview;
    }
    return Math.max(60, Math.round(resolvedCollect * 0.75));
  })();

  next.reviewTimerSec = resolvedReview;
  if ('voteTimerSec' in next) {
    delete (next as Partial<ExtendedRoomConfig>).voteTimerSec;
  }
  if ('showcaseTimerSec' in next) {
    delete (next as Partial<ExtendedRoomConfig>).showcaseTimerSec;
  }

  return clampConfig(next as RoomConfig);
}

function mapRoomStatus(status: string): RoomStatus {
  switch (status) {
    case 'IN_GAME':
    case 'IN_PROGRESS':
      return 'IN_PROGRESS';
    case 'PAUSED':
      return 'PAUSED';
    case 'FINISHED':
    case 'ARCHIVED':
      return 'FINISHED';
    default:
      return 'LOBBY';
  }
}

function mapRoomPhase(phase: string | null | undefined): RoomPhase {
  switch (phase) {
    case 'MATCHMAKING':
    case 'SETUP':
    case 'PROMPT':
      return 'ROUND_SETUP';
    case 'COLLECTING':
    case 'REVIEW':
    case 'SCORING':
    case 'RESPONSE_REVIEW':
      return 'ROUND_ACTIVE';
    case 'BREAK':
    case 'ADVANCE':
      return 'BREAK';
    case 'FINISHED':
      return 'FINISHED';
    default:
      return 'LOBBY';
  }
}

function mapPlayerStatus(
  status: string | null | undefined,
): PlayerState['status'] {
  if (status === 'DISCONNECTED' || status === 'LEFT') {
    return status;
  }
  return 'ACTIVE';
}

function safeParseJSON<T>(value: string | null | undefined, fallback: T): T {
  if (!value) return fallback;
  try {
    const parsed = JSON.parse(value);
    return parsed ?? fallback;
  } catch (error) {
    return fallback;
  }
}

async function lookupRoom({
  roomId,
  code,
}: {
  roomId?: string;
  code?: string | null;
}): Promise<RoomWithRelations | null> {
  if (roomId) {
    const result = await prisma.room.findUnique({
      where: { id: roomId },
      include: roomInclude,
    });
    return (result as unknown as RoomWithRelations) ?? null;
  }
  if (code) {
    const result = await prisma.room.findUnique({
      where: { code: code.toUpperCase() },
      include: roomInclude,
    });
    return (result as unknown as RoomWithRelations) ?? null;
  }
  return null;
}

function generateRoomCode(): string {
  let code = '';
  for (let i = 0; i < ROOM_CODE_LENGTH; i += 1) {
    code +=
      ROOM_CODE_ALPHABET[Math.floor(Math.random() * ROOM_CODE_ALPHABET.length)];
  }
  return code;
}

function fallbackHostName(hostUserId: string) {
  return `Host-${hostUserId.slice(0, 5)}`;
}

function withStatus<T extends Error>(error: T, statusCode: number) {
  return Object.assign(error, { statusCode });
}

async function recordRoomTimelineEvent(
  roomId: string,
  type: RoomTimelineEventType,
  payload: Record<string, unknown>,
): Promise<void> {
  try {
    const event = createTimelineEvent(type, payload);
    await roomManager.appendTimelineEvent(roomId, event);
  } catch (error) {
    if (process.env.NODE_ENV !== 'production') {
      console.error(
        `[roomService] failed to append timeline event for room ${roomId}`,
        error,
      );
    }
  }
}

function createTimelineEvent(
  type: RoomTimelineEventType,
  payload: Record<string, unknown>,
): RoomTimelineEvent {
  return {
    id: `${Date.now()}-${randomUUID()}`,
    type,
    createdAt: new Date().toISOString(),
    payload,
  };
}

function sanitizeConfigPatchForTimeline(
  patch: RoomConfigPatch,
): Record<string, unknown> {
  if (!patch || typeof patch !== 'object') {
    return {};
  }

  const { password, ...rest } = patch;
  return { ...rest };
}
