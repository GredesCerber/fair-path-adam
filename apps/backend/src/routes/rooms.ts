import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();
const router = Router();

function makeCode(len = 6) {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let s = '';
  for (let i = 0; i < len; i++) s += chars[Math.floor(Math.random() * chars.length)];
  return s;
}

// Create a room
router.post('/', async (req, res, next) => {
  try {
    const { name, password, maxPlayers, hostId } = req.body as {
      name?: string;
      password?: string | null;
      maxPlayers?: number | null;
      hostId?: string | null;
    };

    if (!name) return res.status(400).json({ error: 'name required' });

    const code = makeCode();

    let passwordHash: string | undefined = undefined;
    if (password) {
      const rounds = Number(process.env.SALT_ROUNDS ?? 10);
      passwordHash = await bcrypt.hash(String(password), rounds);
    }

    const room = await prisma.room.create({
      data: {
        code,
        name,
        passwordHash: passwordHash ?? undefined,
        maxPlayers: typeof maxPlayers === 'number' ? maxPlayers : undefined,
        isPrivate: !!password,
        hostId: hostId ?? undefined
      }
    });

    return res.status(201).json({ room });
  } catch (err) {
    next(err);
  }
});

// List rooms (simple)
router.get('/', async (req, res, next) => {
  try {
    const rooms = await prisma.room.findMany({
      include: { players: true, host: { select: { id: true, displayName: true } } },
      orderBy: { createdAt: 'desc' }
    });

    // strip sensitive fields
    const out = rooms.map((r) => ({
      id: r.id,
      code: r.code,
      name: r.name,
      status: r.status,
      createdAt: r.createdAt,
      updatedAt: r.updatedAt,
      maxPlayers: r.maxPlayers,
      isPrivate: r.isPrivate,
      players: r.players.map((p) => ({ id: p.id, displayName: p.displayName })),
      host: r.host ? { id: r.host.id, displayName: r.host.displayName } : null
    }));

    return res.json({ rooms: out });
  } catch (err) {
    next(err);
  }
});

export default router;
