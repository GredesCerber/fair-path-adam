import { Router } from 'express';
import { requireAuth } from '../middleware/auth';
import {
  createSnapshot,
  listSnapshots,
  restoreSnapshot,
} from '../services/snapshotService';

const snapshotsRouter = Router({ mergeParams: true });

snapshotsRouter.get('/', requireAuth, async (req, res, next) => {
  try {
    const { roomId } = req.params as { roomId: string };
    const limit = req.query.limit ? Number(req.query.limit) : 10;
    const snapshots = await listSnapshots(
      roomId,
      Number.isNaN(limit) ? 10 : Math.min(limit, 50),
    );
    res.json({ snapshots });
  } catch (error) {
    next(error);
  }
});

snapshotsRouter.post('/', requireAuth, async (req, res, next) => {
  try {
    const { roomId } = req.params as { roomId: string };
    const { state, phase, roundIndex } = req.body as {
      state?: unknown;
      phase?: string | null;
      roundIndex?: number | null;
    };

    if (typeof state === 'undefined') {
      return res.status(400).json({ error: 'state required' });
    }

    const snapshot = await createSnapshot({
      roomId,
      state,
      phase: phase ?? null,
      roundIndex: typeof roundIndex === 'number' ? roundIndex : null,
      createdById: req.user?.id ?? null,
    });

    res.status(201).json({ snapshot });
  } catch (error) {
    next(error);
  }
});

snapshotsRouter.post(
  '/:snapshotId/restore',
  requireAuth,
  async (req, res, next) => {
    try {
      const { roomId, snapshotId } = req.params as {
        roomId: string;
        snapshotId: string;
      };
      const result = await restoreSnapshot({
        roomId,
        snapshotId,
        userId: req.user!.id,
      });
      res.status(200).json(result);
    } catch (error: any) {
      if (typeof error?.statusCode === 'number') {
        return res.status(error.statusCode).json({ error: error.message });
      }
      next(error);
    }
  },
);

export default snapshotsRouter;
