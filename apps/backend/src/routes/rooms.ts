import { Router } from 'express';
import type { Request, Response, NextFunction } from 'express';
import { requireAuth } from '../middleware/auth';
import { getRoomById, getRoomState, listRooms } from '../services/roomService';

// Read-only: rooms are created and driven over Socket.IO (see socket/server.ts).
const router = Router();

router.get('/', async (_req, res, next) => {
  try {
    res.json({ rooms: await listRooms() });
  } catch (error) {
    next(error);
  }
});

async function requireMember(req: Request, res: Response, next: NextFunction) {
  try {
    const room = await getRoomById(req.params.roomId);
    if (!room) {
      return res.status(404).json({ error: 'room_not_found' });
    }
    const member = room.players.some(
      (player) => player.userId === req.user!.id && player.status !== 'LEFT',
    );
    if (!member) {
      return res.status(403).json({ error: 'forbidden' });
    }
    res.locals.room = room;
    return next();
  } catch (error) {
    return next(error);
  }
}

router.get('/:roomId', requireAuth, requireMember, (_req, res) => {
  res.json({ room: res.locals.room });
});

router.get(
  '/:roomId/state',
  requireAuth,
  requireMember,
  async (req, res, next) => {
    try {
      res.json({ state: await getRoomState(req.params.roomId) });
    } catch (error) {
      next(error);
    }
  },
);

export default router;
