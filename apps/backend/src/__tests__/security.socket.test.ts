/**
 * @jest-environment node
 */
// Black-box tests of the real HTTP + Socket.IO server over a throwaway SQLite database.
import http from 'http';
import { execSync } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';
import type { AddressInfo } from 'net';
import jwt from 'jsonwebtoken';
import { io as connect, type Socket } from 'socket.io-client';

const root = path.resolve(__dirname, '../../../..');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'fairpath-test-'));
process.env.DATABASE_URL = `file:${path.join(tmp, 'test.db').replace(/\\/g, '/')}`;
process.env.JWT_SECRET = 'test-only-secret-0123456789';
process.env.ADMIN_EMAILS = 'admin@example.test';
process.env.SALT_ROUNDS = '4';

type Ack = { ok: boolean; data?: any; error?: { code: string } };
type Player = { socket: Socket; userId: string; token: string; flow: any[] };

let server: http.Server;
let io: any;
let base = '';
let prisma: any;
const sockets: Socket[] = [];

beforeAll(async () => {
  execSync(
    `pnpm exec prisma db push --skip-generate --schema "${path.join(root, 'prisma/schema.prisma')}"`,
    { cwd: root, stdio: 'pipe', env: { ...process.env } },
  );
  const { createApp } = require('../app');
  const { registerSocketServer } = require('../socket/server');
  prisma = require('../lib/prisma').prisma;
  for (let i = 0; i < 6; i += 1) {
    await prisma.card.create({
      data: {
        key: `test-card-${i}`,
        category: 'HONESTY',
        tags: '',
        payload: '{}',
        impactHonesty: 3,
        impactFairness: 2,
        impactResponsibility: 2,
        translations: {
          create: [{ locale: 'ru', title: `Card ${i}`, body: `Body ${i}` }],
        },
      },
    });
  }
  server = http.createServer(createApp());
  io = registerSocketServer(server);
  await new Promise<void>((resolve) => server.listen(0, resolve));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
}, 120_000);

afterAll(async () => {
  sockets.forEach((socket) => socket.disconnect());
  await new Promise((resolve) => setTimeout(resolve, 200));
  await new Promise<void>((resolve) => io.close(() => resolve()));
  await prisma.$disconnect();
  try {
    fs.rmSync(tmp, { recursive: true, force: true });
  } catch {
    // Windows may keep the SQLite file locked for a moment.
  }
});

async function api(method: string, url: string, body?: unknown, token?: string) {
  const response = await fetch(`${base}/api${url}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await response.text();
  let json: any = null;
  try {
    json = JSON.parse(text);
  } catch {
    json = null;
  }
  return { status: response.status, body: json };
}

async function open(auth: Record<string, string>): Promise<Socket> {
  const socket = connect(base, {
    auth,
    transports: ['websocket'],
    forceNew: true,
    reconnection: false,
  });
  sockets.push(socket);
  await new Promise<void>((resolve, reject) => {
    socket.on('connect', resolve);
    socket.on('connect_error', reject);
  });
  return socket;
}

function emit(socket: Socket, event: string, payload: unknown): Promise<Ack> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`no ack: ${event}`)), 8000);
    socket.emit(event, payload, (ack: Ack) => {
      clearTimeout(timer);
      resolve(ack);
    });
  });
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

let counter = 0;
async function player(): Promise<Player> {
  counter += 1;
  const res = await api('POST', '/auth/register', {
    email: `player${counter}@example.test`,
    password: 'correct-horse-battery',
    displayName: `Player ${counter}`,
  });
  const token = res.body.accessToken as string;
  const socket = await open({ token });
  const p: Player = { socket, userId: res.body.user.id, token, flow: [] };
  socket.on('game:flowState', (payload: any) => p.flow.push(payload.state));
  return p;
}

async function lobby(count: number, config: Record<string, unknown> = {}) {
  const players: Player[] = [];
  for (let i = 0; i < count; i += 1) players.push(await player());
  const created = await emit(players[0].socket, 'room:create', {
    name: 'Test room',
    config: { roundLimit: 1, ...config },
  });
  const roomId = created.data.room.id as string;
  for (const guest of players.slice(1)) {
    const joined = await emit(guest.socket, 'room:join', {
      roomId,
      password: config.password,
    });
    expect(joined.ok).toBe(true);
  }
  const state = await emit(players[0].socket, 'room:join', { roomId });
  const ids = players.map(
    (p) =>
      state.data.room.players.find((item: any) => item.userId === p.userId)
        .id as string,
  );
  return { players, roomId, ids };
}

async function flowOf(p: Player, roomId: string) {
  return (await emit(p.socket, 'game:syncFlow', { roomId })).data.state;
}

describe('identity', () => {
  it('ignores a user id claimed without a signed token', async () => {
    const victim = await player();
    for (const attacker of [
      await open({ userId: victim.userId }),
      await new Promise<Socket>((resolve) => {
        const s = connect(base, {
          query: { userId: victim.userId },
          transports: ['websocket'],
          forceNew: true,
        });
        sockets.push(s);
        s.on('connect', () => resolve(s));
      }),
    ]) {
      const ack = await emit(attacker, 'room:create', { name: 'x', config: {} });
      expect(ack.ok).toBe(false);
      expect(ack.error?.code).toBe('unauthorized');
    }
  });

  it('issues signed guest tokens that can create a room', async () => {
    const res = await api('POST', '/auth/guest');
    expect(res.status).toBe(201);
    const socket = await open({ token: res.body.accessToken });
    const ack = await emit(socket, 'room:create', { name: 'guest', config: {} });
    expect(ack.ok).toBe(true);
    expect(ack.data.room.hostId).toBe(res.body.userId);
  });

  it('never accepts tokens signed with the old built-in secret', async () => {
    const saved = process.env.JWT_SECRET;
    delete process.env.JWT_SECRET;
    try {
      const forged = jwt.sign(
        { sub: 'x', email: 'admin@example.test' },
        'dev-secret',
      );
      const res = await api('GET', '/auth/me', undefined, forged);
      expect(res.status).not.toBe(200);
    } finally {
      process.env.JWT_SECRET = saved;
    }
  });

  it('treats e-mail addresses as case-insensitive and reserves guest addresses', async () => {
    const first = await api('POST', '/auth/register', {
      email: 'admin@example.test',
      password: 'correct-horse-battery',
    });
    expect(first.status).toBe(201);
    const twin = await api('POST', '/auth/register', {
      email: 'Admin@Example.test',
      password: 'correct-horse-battery',
    });
    expect(twin.status).toBe(409);
    const reserved = await api('POST', '/auth/register', {
      email: 'guest_abc@guest.local',
      password: 'correct-horse-battery',
    });
    expect(reserved.status).toBe(400);
  });
});

describe('the bot account', () => {
  it('cannot be signed in to', async () => {
    await lobby(2, { botEnabled: true });
    const res = await api('POST', '/auth/login', {
      email: 'fairbot@system.local',
      password: 'play-fair',
    });
    expect(res.status).toBe(401);
  });
});

describe('robustness', () => {
  it('survives a client that sends a non-function acknowledgement', async () => {
    const p = await player();
    p.socket.emit('room:list', {}, 'not-a-function');
    await sleep(300);
    expect((await emit(p.socket, 'room:list', {})).ok).toBe(true);
  });

  it('survives a client that emits an "error" event', async () => {
    const p = await player();
    p.socket.emit('error', 'boom');
    await sleep(300);
    expect((await emit(p.socket, 'room:list', {})).ok).toBe(true);
  });

  it('lets a member of a full room back in', async () => {
    const { players, roomId } = await lobby(2, { maxPlayers: 2 });
    const ack = await emit(players[1].socket, 'room:join', { roomId });
    expect(ack.ok).toBe(true);
  });

  it('hands the host role to a person, never to the bot', async () => {
    const { players, roomId } = await lobby(2, { botEnabled: true });
    await emit(players[0].socket, 'room:leave', { roomId });
    const room = await prisma.room.findUnique({ where: { id: roomId } });
    expect(room.hostId).toBe(players[1].userId);
  });

  it('keeps room settings within bounds', async () => {
    const { players, roomId } = await lobby(2);
    await emit(players[0].socket, 'room:config:update', {
      roomId,
      patch: { turnTimerSec: 99_999_999, roundLimit: 1_000_000 },
    });
    const room = await prisma.room.findUnique({ where: { id: roomId } });
    expect(room.turnTimerSec).toBeLessThanOrEqual(600);
    expect(room.roundLimit).toBeLessThanOrEqual(20);
  });

  it('marks a player disconnected and active again on rejoin', async () => {
    const { players, roomId } = await lobby(2);
    const status = async () =>
      (
        await prisma.player.findFirst({
          where: { roomId, userId: players[1].userId },
        })
      ).status;
    const secondTab = await open({ token: players[1].token });
    await emit(secondTab, 'room:join', { roomId });
    players[1].socket.disconnect();
    await sleep(500);
    expect(await status()).toBe('ACTIVE');
    secondTab.disconnect();
    await sleep(500);
    expect(await status()).toBe('DISCONNECTED');
    const back = await open({ token: players[1].token });
    const ack = await emit(back, 'room:join', { roomId });
    expect(ack.ok).toBe(true);
    expect(await status()).toBe('ACTIVE');
  });
});

describe('access control', () => {
  it('does not let an outsider read or drive a private room', async () => {
    const { roomId } = await lobby(2, {
      privacy: 'PRIVATE',
      password: 'room-password',
    });
    const outsider = await player();
    for (const event of ['game:syncFlow', 'round:sync', 'sync:request']) {
      const ack = await emit(outsider.socket, event, { roomId });
      expect([event, ack.ok]).toEqual([event, false]);
    }
    for (const url of [`/rooms/${roomId}`, `/rooms/${roomId}/state`]) {
      const res = await api('GET', url, undefined, outsider.token);
      expect([url, res.status]).toEqual([url, 403]);
    }
    const snapshot = await api(
      'POST',
      `/rooms/${roomId}/snapshots`,
      { state: {} },
      outsider.token,
    );
    expect(snapshot.status).toBe(404);
  });

  it('lets only an administrator manage cards', async () => {
    const card = {
      key: 'admin-made',
      category: 'HONESTY',
      translations: [{ locale: 'ru', title: 't', body: 'b' }],
    };
    const login = await api('POST', '/auth/login', {
      email: 'admin@example.test',
      password: 'correct-horse-battery',
    });
    const other = await player();
    expect((await api('POST', '/cards', card, other.token)).status).toBe(403);
    expect(
      (await api('POST', '/cards', card, login.body.accessToken)).status,
    ).toBe(201);
    await prisma.card.delete({ where: { key: 'admin-made' } });
  });
});

describe('a round of the game', () => {
  it('runs from start to committed statistics without leaking answers', async () => {
    const { players, roomId, ids } = await lobby(3, { turnTimerSec: 200 });
    const [host, second, third] = players;

    expect((await emit(host.socket, 'room:start', { roomId })).ok).toBe(true);
    expect((await emit(host.socket, 'room:start', { roomId })).ok).toBe(false);

    expect((await flowOf(host, roomId)).config.answerDurationSec).toBe(200);

    for (const event of ['game:appeal:start', 'round:phase:advance']) {
      const ack = await emit(second.socket, event, {
        roomId,
        playerId: ids[1],
        roundNumber: 1,
      });
      expect([event, ack.ok]).toEqual([event, false]);
    }

    // One player cannot answer for another.
    const spoof = await emit(second.socket, 'game:submitAnswer', {
      roomId,
      playerId: ids[2],
      text: 'spoof',
    });
    expect(spoof.ok).toBe(false);

    for (const [index, p] of players.entries()) {
      const ack = await emit(p.socket, 'game:submitAnswer', {
        roomId,
        playerId: ids[index],
        text: `secret-answer-${index}`,
      });
      expect(ack.ok).toBe(true);
      if (index === 1) {
        const seen = JSON.stringify([ack.data, third.flow]);
        expect(seen).not.toContain('secret-answer-0');
      }
    }
    const answering = await flowOf(third, roomId);
    expect(answering.phase).toBe('answerPhase');
    expect(JSON.stringify(answering)).not.toContain('secret-answer-0');

    expect((await emit(second.socket, 'game:endRound', { roomId })).ok).toBe(false);
    expect((await emit(host.socket, 'game:endRound', { roomId })).ok).toBe(true);

    let flow = await flowOf(host, roomId);
    if (flow.phase === 'reviewPhase') {
      for (const item of flow.currentRound.reviewAssignments) {
        const index = ids.indexOf(item.reviewerId);
        const answer = flow.currentRound.answers.find(
          (a: any) => a.id === item.answerId,
        );
        expect(answer.playerId).not.toBe(item.reviewerId);
        const ack = await emit(players[index].socket, 'game:submitRating', {
          roomId,
          reviewerId: item.reviewerId,
          answerId: item.answerId,
          honesty: 99,
          justice: 1,
          responsibility: 1,
        });
        expect(ack.ok).toBe(true);
      }
      await emit(host.socket, 'game:endRound', { roomId });
      flow = await flowOf(host, roomId);
    }
    expect(flow.phase).toBe('finalPhase');
    expect(flow.finalResults.scoreboard).toHaveLength(3);
    await sleep(500);

    const played = async () =>
      (await prisma.user.findUnique({ where: { id: host.userId } })).gamesPlayed;
    await emit(host.socket, 'game:finalize', { roomId });
    expect((await emit(host.socket, 'game:nextRound', { roomId })).ok).toBe(false);
    await emit(host.socket, 'game:finalize', { roomId });
    expect(await played()).toBe(1);
    const stats = await prisma.user.findUnique({ where: { id: host.userId } });
    expect(stats.roundsPlayed).toBe(1);
    const room = await prisma.room.findUnique({ where: { id: roomId } });
    expect(room.status).toBe('FINISHED');
  }, 40_000);
});
