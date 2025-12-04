/** @jest-environment node */
import type { RoomDeletedPayload } from '@fairpath/shared';
import { BOT_USER_ID } from '../botService';
import { prisma } from '../../lib/prisma';
import { purgeStaleRooms, __setRoomDeletionExecutor } from '../roomService';

describe('purgeStaleRooms', () => {
  const findManySpy = jest.spyOn(prisma.room, 'findMany');

  function makeDeletionPayload(roomId: string): RoomDeletedPayload {
    return {
      roomId,
      code: 'ABCD',
      name: 'Test Room',
      reason: 'expired',
      deletedAt: new Date().toISOString(),
      deletedBy: null,
    };
  }

  afterEach(() => {
    __setRoomDeletionExecutor();
    findManySpy.mockReset();
    jest.useRealTimers();
  });

  it('removes rooms that only contain bot players', async () => {
    jest.useFakeTimers().setSystemTime(new Date('2025-01-01T12:00:00.000Z'));

    findManySpy.mockResolvedValue([
      {
        id: 'room-bot-only',
        status: 'IN_GAME',
        updatedAt: new Date('2025-01-01T10:00:00.000Z'),
        players: [
          {
            id: 'bot-player',
            userId: BOT_USER_ID,
            status: 'ACTIVE',
            lastActiveAt: null,
          },
        ],
      },
    ] as any);

    const deletionSpy = jest
      .fn()
      .mockResolvedValue(makeDeletionPayload('room-bot-only'));
    __setRoomDeletionExecutor(deletionSpy);

    const result = await purgeStaleRooms({
      olderThanMinutes: 5,
      limit: 5,
      statuses: ['IN_GAME'],
    });

    expect(deletionSpy).toHaveBeenCalledWith('room-bot-only', 'expired', null);
    expect(result.deleted).toBe(1);
    expect(result.roomIds).toEqual(['room-bot-only']);
  });

  it('removes rooms where all humans are disconnected and stale', async () => {
    const now = new Date('2025-01-01T12:00:00.000Z');
    jest.useFakeTimers().setSystemTime(now);

    findManySpy.mockResolvedValue([
      {
        id: 'room-stale-humans',
        status: 'PAUSED',
        updatedAt: new Date(now.getTime() - 40 * 60_000),
        players: [
          {
            id: 'human-1',
            userId: 'user-1',
            status: 'DISCONNECTED',
            lastActiveAt: new Date(now.getTime() - 15 * 60_000),
          },
          {
            id: 'bot-player',
            userId: BOT_USER_ID,
            status: 'ACTIVE',
            lastActiveAt: null,
          },
        ],
      },
    ] as any);

    const deletionSpy = jest
      .fn()
      .mockResolvedValue(makeDeletionPayload('room-stale-humans'));
    __setRoomDeletionExecutor(deletionSpy);

    const result = await purgeStaleRooms({
      olderThanMinutes: 5,
      limit: 5,
      statuses: ['PAUSED'],
    });

    expect(deletionSpy).toHaveBeenCalledTimes(1);
    expect(result.deleted).toBe(1);
  });

  it('keeps rooms when a human was recently active', async () => {
    const now = new Date('2025-01-01T12:00:00.000Z');
    jest.useFakeTimers().setSystemTime(now);

    findManySpy.mockResolvedValue([
      {
        id: 'room-active-human',
        status: 'IN_GAME',
        updatedAt: new Date(now.getTime() - 10 * 60_000),
        players: [
          {
            id: 'human-1',
            userId: 'user-1',
            status: 'DISCONNECTED',
            lastActiveAt: new Date(now.getTime() - 2 * 60_000),
          },
          {
            id: 'bot-player',
            userId: BOT_USER_ID,
            status: 'ACTIVE',
            lastActiveAt: null,
          },
        ],
      },
    ] as any);

    const deletionSpy = jest
      .fn()
      .mockResolvedValue(makeDeletionPayload('room-active-human'));
    __setRoomDeletionExecutor(deletionSpy);

    const result = await purgeStaleRooms({
      olderThanMinutes: 5,
      limit: 5,
      statuses: ['IN_GAME'],
    });

    expect(deletionSpy).not.toHaveBeenCalled();
    expect(result.deleted).toBe(0);
    expect(result.roomIds).toHaveLength(0);
  });

  it('removes finished rooms even if humans never updated their status', async () => {
    const now = new Date('2025-01-01T12:00:00.000Z');
    jest.useFakeTimers().setSystemTime(now);

    findManySpy.mockResolvedValue([
      {
        id: 'room-finished-stale',
        status: 'FINISHED',
        updatedAt: new Date(now.getTime() - 30 * 60_000),
        players: [
          {
            id: 'human-1',
            userId: 'user-1',
            status: 'ACTIVE',
            lastActiveAt: null,
          },
        ],
      },
    ] as any);

    const deletionSpy = jest
      .fn()
      .mockResolvedValue(makeDeletionPayload('room-finished-stale'));
    __setRoomDeletionExecutor(deletionSpy);

    const result = await purgeStaleRooms({
      olderThanMinutes: 5,
      limit: 5,
      statuses: ['FINISHED'],
    });

    expect(deletionSpy).toHaveBeenCalledTimes(1);
    expect(result.deleted).toBe(1);
    expect(result.roomIds).toEqual(['room-finished-stale']);
  });

  it('does not delete lobby rooms that still have active humans', async () => {
    const now = new Date('2025-01-01T12:00:00.000Z');
    jest.useFakeTimers().setSystemTime(now);

    findManySpy.mockResolvedValue([
      {
        id: 'room-active-lobby',
        status: 'LOBBY',
        updatedAt: new Date(now.getTime() - 20 * 60_000),
        players: [
          {
            id: 'human-1',
            userId: 'user-1',
            status: 'ACTIVE',
            lastActiveAt: new Date(now.getTime() - 2 * 60_000),
          },
        ],
      },
    ] as any);

    const deletionSpy = jest
      .fn()
      .mockResolvedValue(makeDeletionPayload('room-active-lobby'));
    __setRoomDeletionExecutor(deletionSpy);

    const result = await purgeStaleRooms({
      olderThanMinutes: 5,
      limit: 5,
      statuses: ['LOBBY'],
    });

    expect(deletionSpy).not.toHaveBeenCalled();
    expect(result.deleted).toBe(0);
    expect(result.roomIds).toHaveLength(0);
  });
});
