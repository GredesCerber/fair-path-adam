import { Router } from 'express';
import type { RoomConfigPatch } from '@fairpath/shared';
import { requireAuth } from '../middleware/auth';
import {
  createRoom,
  endRound,
  getRoomById,
  getRoomState,
  joinRoom,
  leaveRoom,
  listRooms,
  pauseRoom,
  resumeRoom,
  startRoom,
  toggleReady,
  updateRoomConfig,
  type CreateRoomInput,
  type JoinRoomInput,
} from '../services/roomService';
import snapshotsRouter from './snapshots';

const router = Router();

router.get('/', async (_req, res, next) => {
  try {
    const rooms = await listRooms();
    res.json({ rooms });
  } catch (error) {
    next(error);
  }
});

router.get('/:roomId', requireAuth, async (req, res, next) => {
  try {
    const room = await getRoomById(req.params.roomId);
    if (!room) {
      return res.status(404).json({ error: 'room_not_found' });
    }
    res.json({ room });
  } catch (error) {
    next(error);
  }
});

router.get('/:roomId/state', requireAuth, async (req, res, next) => {
  try {
    const state = await getRoomState(req.params.roomId);
    if (!state) {
      return res.status(404).json({ error: 'room_not_found' });
    }
    res.json({ state });
  } catch (error) {
    next(error);
  }
});

router.post('/', requireAuth, async (req, res, next) => {
  try {
    const { name, config } = req.body as Partial<CreateRoomInput> & { config?: RoomConfigPatch };

    if (!name) {
      return res.status(400).json({ error: 'name required' });
    }

    const room = await createRoom({
      name,
      config,
      hostUserId: req.user?.id ?? null,
    });

    res.status(201).json({ room });
  } catch (error) {
    next(error);
  }
});

router.post('/:roomId/join', requireAuth, async (req, res, next) => {
  try {
    const { code, displayName, password, role } = req.body as Partial<JoinRoomInput>;

    if (!req.params.roomId && !code) {
      return res.status(400).json({ error: 'room identifier required' });
    }

    const room = await joinRoom({
      roomId: req.params.roomId,
      code,
      displayName: displayName ?? null,
      password: password ?? null,
      role: role ?? 'PLAYER',
      userId: req.user!.id,
    });

    res.status(200).json({ room });
  } catch (error: any) {
    if (typeof error.statusCode === 'number') {
      return res.status(error.statusCode).json({ error: error.message });
    }
    next(error);
  }
});

router.post('/:roomId/leave', requireAuth, async (req, res, next) => {
  try {
    const room = await leaveRoom({ roomId: req.params.roomId, userId: req.user!.id });
    res.status(200).json({ room });
  } catch (error) {
    next(error);
  }
});

router.post('/:roomId/ready', requireAuth, async (req, res, next) => {
  try {
    const { ready } = req.body as { ready?: boolean };
    if (typeof ready !== 'boolean') {
      return res.status(400).json({ error: 'ready flag required' });
    }

    const room = await toggleReady({ roomId: req.params.roomId, userId: req.user!.id, ready });
    res.status(200).json({ room });
  } catch (error: any) {
    if (typeof error.statusCode === 'number') {
      return res.status(error.statusCode).json({ error: error.message });
    }
    next(error);
  }
});

router.post('/:roomId/start', requireAuth, async (req, res, next) => {
  try {
    const room = await startRoom({ roomId: req.params.roomId, userId: req.user!.id });
    res.status(200).json({ room });
  } catch (error: any) {
    if (typeof error.statusCode === 'number') {
      return res.status(error.statusCode).json({ error: error.message });
    }
    next(error);
  }
});

router.post('/:roomId/end', requireAuth, async (req, res, next) => {
  try {
    const room = await endRound({ roomId: req.params.roomId, userId: req.user!.id });
    res.status(200).json({ room });
  } catch (error: any) {
    if (typeof error.statusCode === 'number') {
      return res.status(error.statusCode).json({ error: error.message });
    }
    next(error);
  }
});

router.post('/:roomId/pause', requireAuth, async (req, res, next) => {
  try {
    const room = await pauseRoom({ roomId: req.params.roomId, userId: req.user!.id });
    res.status(200).json({ room });
  } catch (error: any) {
    if (typeof error.statusCode === 'number') {
      return res.status(error.statusCode).json({ error: error.message });
    }
    next(error);
  }
});

router.post('/:roomId/resume', requireAuth, async (req, res, next) => {
  try {
    const room = await resumeRoom({ roomId: req.params.roomId, userId: req.user!.id });
    res.status(200).json({ room });
  } catch (error: any) {
    if (typeof error.statusCode === 'number') {
      return res.status(error.statusCode).json({ error: error.message });
    }
    next(error);
  }
});

router.post('/:roomId/config', requireAuth, async (req, res, next) => {
  try {
    const patch = req.body as RoomConfigPatch;
    const room = await updateRoomConfig({ roomId: req.params.roomId, userId: req.user!.id, patch });
    res.status(200).json({ room });
  } catch (error: any) {
    if (typeof error.statusCode === 'number') {
      return res.status(error.statusCode).json({ error: error.message });
    }
    next(error);
  }
});

router.use('/:roomId/snapshots', snapshotsRouter);

export default router;
