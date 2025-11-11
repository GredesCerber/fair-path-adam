import { Router } from 'express';
import type {
  RoundPhase,
  RoundVoteAllocations,
  RoundVoteValue,
  RoomConfigPatch,
} from '@fairpath/shared';
import { attachAuthUser, requireAuth } from '../middleware/auth';
import { prisma } from '../lib/prisma';
import {
  createRoom,
  endRound,
  getRoomById,
  getRoomState,
  joinRoom,
  leaveRoom,
  listRooms,
  pauseRoom,
  deleteRoom,
  resumeRoom,
  startRoom,
  syncRoomRoundPhase,
  toggleReady,
  updateRoomConfig,
  applyRoundOutcome,
  type CreateRoomInput,
  type JoinRoomInput,
} from '../services/roomService';
import {
  ensureRoundSession,
  submitAnswer as submitRoundAnswer,
  submitVote as submitRoundVote,
  advanceRoundPhase as advanceRoundPhaseSession,
  getRoundState as getRoundSessionState,
} from '../services/roundSessionService';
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

router.post('/', attachAuthUser, async (req, res, next) => {
  try {
    const { name, config } = req.body as Partial<CreateRoomInput> & {
      config?: RoomConfigPatch;
    };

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
    const { code, displayName, password, role } =
      req.body as Partial<JoinRoomInput>;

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
    const result = await leaveRoom({
      roomId: req.params.roomId,
      userId: req.user!.id,
    });
    res.status(200).json({ room: result.room, deleted: result.deleted });
  } catch (error) {
    next(error);
  }
});

router.delete('/:roomId', requireAuth, async (req, res, next) => {
  try {
    const deleted = await deleteRoom({
      roomId: req.params.roomId,
      userId: req.user!.id,
    });
    res.status(200).json({ deleted });
  } catch (error: any) {
    if (typeof error.statusCode === 'number') {
      return res.status(error.statusCode).json({ error: error.message });
    }
    next(error);
  }
});

router.post('/:roomId/ready', requireAuth, async (req, res, next) => {
  try {
    const { ready } = req.body as { ready?: boolean };
    if (typeof ready !== 'boolean') {
      return res.status(400).json({ error: 'ready flag required' });
    }

    const room = await toggleReady({
      roomId: req.params.roomId,
      userId: req.user!.id,
      ready,
    });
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
    const room = await startRoom({
      roomId: req.params.roomId,
      userId: req.user!.id,
    });
    const { getRoundState: getRoundSessionState } = await import(
      '../services/roundSessionService'
    );
    const round = getRoundSessionState(req.params.roomId);
    res.status(200).json({ room, round });
  } catch (error: any) {
    if (typeof error.statusCode === 'number') {
      return res.status(error.statusCode).json({ error: error.message });
    }
    next(error);
  }
});

router.post('/:roomId/end', requireAuth, async (req, res, next) => {
  try {
    const room = await endRound({
      roomId: req.params.roomId,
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

router.post('/:roomId/pause', requireAuth, async (req, res, next) => {
  try {
    const room = await pauseRoom({
      roomId: req.params.roomId,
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

router.post('/:roomId/resume', requireAuth, async (req, res, next) => {
  try {
    const room = await resumeRoom({
      roomId: req.params.roomId,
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

router.post('/:roomId/config', requireAuth, async (req, res, next) => {
  try {
    const patch = req.body as RoomConfigPatch;
    const room = await updateRoomConfig({
      roomId: req.params.roomId,
      userId: req.user!.id,
      patch,
    });
    res.status(200).json({ room });
  } catch (error: any) {
    if (typeof error.statusCode === 'number') {
      return res.status(error.statusCode).json({ error: error.message });
    }
    next(error);
  }
});

router.post('/:roomId/round/ensure', requireAuth, async (req, res, next) => {
  try {
    await requireRoomHost(req.params.roomId, req.user!.id);
    const round = await ensureRoundSession(req.params.roomId);
    res.status(200).json({ round });
  } catch (error: any) {
    if (typeof error.statusCode === 'number') {
      return res.status(error.statusCode).json({ error: error.message });
    }
    next(error);
  }
});

router.post('/:roomId/round/answer', requireAuth, async (req, res, next) => {
  try {
    const { text, attachments } = req.body as {
      text?: string;
      attachments?: string[];
    };
    if (typeof text !== 'string' || text.trim().length === 0) {
      return res.status(400).json({ error: 'text_required' });
    }

    const player = await requireRoomPlayer(req.params.roomId, req.user!.id);
    const round = await ensureRoundSession(req.params.roomId);
    const { submission, automation } = submitRoundAnswer(req.params.roomId, {
      roomId: req.params.roomId,
      roundId: round.roundId,
      playerId: player.id,
      text,
      attachments,
    });

    const updatedRound = getRoundSessionState(req.params.roomId) ?? round;
    res.status(200).json({ submission, automation, round: updatedRound });
  } catch (error: any) {
    if (typeof error.statusCode === 'number') {
      return res.status(error.statusCode).json({ error: error.message });
    }
    next(error);
  }
});

router.post('/:roomId/round/vote', requireAuth, async (req, res, next) => {
  try {
    const { answerId, value, comment, weight, allocations } = req.body as {
      answerId?: string;
      value?: RoundVoteValue;
      comment?: string | null;
      weight?: number;
      allocations?: RoundVoteAllocations | null;
    };

    if (typeof answerId !== 'string' || answerId.trim().length === 0) {
      return res.status(400).json({ error: 'answer_id_required' });
    }

    if (!isRoundVoteValue(value)) {
      return res.status(400).json({ error: 'invalid_vote_value' });
    }

    const player = await requireRoomPlayer(req.params.roomId, req.user!.id);
    const round =
      getRoundSessionState(req.params.roomId) ??
      (await ensureRoundSession(req.params.roomId));

    const { update, automation } = submitRoundVote(req.params.roomId, {
      roomId: req.params.roomId,
      roundId: round.roundId,
      playerId: player.id,
      answerId,
      value,
      comment: typeof comment === 'string' ? comment : null,
      weight,
      allocations,
    });

    const updatedRound = getRoundSessionState(req.params.roomId) ?? round;
    res.status(200).json({ update, automation, round: updatedRound });
  } catch (error: any) {
    if (typeof error.statusCode === 'number') {
      return res.status(error.statusCode).json({ error: error.message });
    }
    next(error);
  }
});

router.post('/:roomId/round/phase', requireAuth, async (req, res, next) => {
  try {
    const { targetPhase, reason, force } = req.body as {
      targetPhase?: RoundPhase;
      reason?: string | null;
      force?: boolean;
    };

    if (!isRoundPhase(targetPhase)) {
      return res.status(400).json({ error: 'invalid_target_phase' });
    }

    await requireRoomHost(req.params.roomId, req.user!.id);
    const round =
      getRoundSessionState(req.params.roomId) ??
      (await ensureRoundSession(req.params.roomId));

    const result = advanceRoundPhaseSession(req.params.roomId, {
      roomId: req.params.roomId,
      roundId: round.roundId,
      targetPhase,
      reason: typeof reason === 'string' ? reason : null,
      force: Boolean(force),
    });

    await syncRoomRoundPhase(
      req.params.roomId,
      result.state,
      result.phase.reason ?? null,
    );
    if (result.summary) {
      await applyRoundOutcome(
        req.params.roomId,
        result.summary,
        result.results ?? null,
      );
    }

    const updatedRound =
      getRoundSessionState(req.params.roomId) ?? result.state;
    const roomState = await getRoomState(req.params.roomId);

    res.status(200).json({
      phase: result.phase,
      votes: result.votes ?? null,
      results: result.results ?? null,
      automation: result.automation,
      round: updatedRound,
      room: roomState,
    });
  } catch (error: any) {
    if (typeof error.statusCode === 'number') {
      return res.status(error.statusCode).json({ error: error.message });
    }
    next(error);
  }
});

router.use('/:roomId/snapshots', snapshotsRouter);

export default router;

async function requireRoomHost(roomId: string, userId: string) {
  const room = await prisma.room.findUnique({
    where: { id: roomId },
    select: { id: true, hostId: true },
  });
  if (!room) {
    throw httpError('room_not_found', 404);
  }
  if (room.hostId !== userId) {
    throw httpError('forbidden', 403);
  }
  return room;
}

async function requireRoomPlayer(roomId: string, userId: string) {
  const player = await prisma.player.findFirst({ where: { roomId, userId } });
  if (!player) {
    throw httpError('player_not_in_room', 403);
  }
  if (player.status === 'LEFT') {
    throw httpError('player_inactive', 409);
  }
  return player;
}

function httpError(message: string, statusCode: number) {
  return Object.assign(new Error(message), { statusCode });
}

function isRoundVoteValue(value: unknown): value is RoundVoteValue {
  return value === 'APPROVE' || value === 'NEUTRAL' || value === 'REJECT';
}

function isRoundPhase(value: unknown): value is RoundPhase {
  return (
    value === 'PREPARE' ||
    value === 'COLLECTING' ||
    value === 'REVIEW' ||
    value === 'SCORING' ||
    value === 'COMPLETE'
  );
}
