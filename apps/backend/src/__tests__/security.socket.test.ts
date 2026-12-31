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
// Many accounts are registered from one address here; the limit tests lower these.
process.env.RATE_LIMIT_REGISTER_IP = '1000';
process.env.HOST_GRACE_MS = '200';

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
        payload: JSON.stringify({ botAnswer: { ru: `Bot ${i}` } }),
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

describe('the profile', () => {
  it('limits the length of the profile name', async () => {
    const owner = await player();
    const save = async (displayName: string) =>
      (await api('PUT', '/profile', { displayName }, owner.token)).body.profile
        .displayName;
    expect(await save('Aigerim')).toBe('Aigerim');
    expect(await save('n'.repeat(60))).toBe('n'.repeat(40));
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

  it('plays with the rating time that the host has set', async () => {
    const { players, roomId } = await lobby(2);
    const saved = await emit(players[0].socket, 'room:config:update', {
      roomId,
      patch: { reviewTimerSec: 120 },
    });
    expect(saved.data.config.reviewTimerSec).toBe(120);
    await emit(players[0].socket, 'room:start', { roomId });
    expect((await flowOf(players[0], roomId)).config.reviewDurationSec).toBe(120);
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
    const admin = await player();
    await prisma.user.update({
      where: { id: admin.userId },
      data: { isAdmin: true },
    });
    const other = await player();
    expect((await api('POST', '/cards', card, other.token)).status).toBe(403);
    expect((await api('POST', '/cards', card, admin.token)).status).toBe(201);
    await prisma.card.delete({ where: { key: 'admin-made' } });
  });

  it('saves a card and its texts together or not at all', async () => {
    const admin = await player();
    await prisma.user.update({
      where: { id: admin.userId },
      data: { isAdmin: true },
    });
    const card = {
      key: 'edited-card',
      category: 'HONESTY',
      translations: [{ locale: 'ru', title: 'before', body: 'b' }],
    };
    const { id } = (await api('POST', '/cards', card, admin.token)).body.card;
    const save = (key: string, title: string) =>
      api(
        'PUT',
        `/cards/${id}`,
        { key, translations: [{ locale: 'ru', title, body: 'b' }] },
        admin.token,
      );
    const titles = async () =>
      (await prisma.cardTranslation.findMany({ where: { cardId: id } })).map(
        (item: { title: string }) => item.title,
      );

    // The key belongs to another card.
    expect((await save('test-card-0', 'after')).status).toBe(500);
    expect(await titles()).toEqual(['before']);
    expect((await save('edited-card', 'after')).status).toBe(200);
    expect(await titles()).toEqual(['after']);
    await prisma.card.delete({ where: { id } });
  });

  it('does not make an administrator of whoever registers a listed address', async () => {
    // 'admin@example.test' is in ADMIN_EMAILS and was registered without any
    // proof that the address belongs to the person.
    const login = await api('POST', '/auth/login', {
      email: 'admin@example.test',
      password: 'correct-horse-battery',
    });
    const me = await api('GET', '/auth/me', undefined, login.body.accessToken);
    expect(me.body.isAdmin).toBe(false);
    const res = await api(
      'POST',
      '/cards',
      {
        key: 'claimed-admin',
        category: 'HONESTY',
        translations: [{ locale: 'ru', title: 't', body: 'b' }],
      },
      login.body.accessToken,
    );
    expect(res.status).toBe(403);
  });
});

describe('attempt limits', () => {
  const lower = async (name: string, value: string, run: () => Promise<void>) => {
    const saved = process.env[name];
    process.env[name] = value;
    try {
      await run();
    } finally {
      process.env[name] = saved;
    }
  };

  it('stops password guessing on sign-in', async () => {
    const res = await api('POST', '/auth/register', {
      email: 'guessed@example.test',
      password: 'correct-horse-battery',
    });
    expect(res.status).toBe(201);
    await lower('RATE_LIMIT_LOGIN', '3', async () => {
      const attempt = (password: string) =>
        api('POST', '/auth/login', { email: 'guessed@example.test', password });
      for (let i = 0; i < 3; i += 1) {
        expect((await attempt(`wrong-${i}`)).status).toBe(401);
      }
      const blocked = await attempt('correct-horse-battery');
      expect(blocked.status).toBe(429);
      expect(blocked.body.error).toBe('too_many_attempts');
    });
  });

  it('stops password guessing on a private room', async () => {
    const { roomId } = await lobby(2, {
      privacy: 'PRIVATE',
      password: 'room-password',
    });
    const outsider = await player();
    await lower('RATE_LIMIT_ROOM_PASSWORD', '3', async () => {
      const attempt = (password: string) =>
        emit(outsider.socket, 'room:join', { roomId, password });
      for (let i = 0; i < 3; i += 1) {
        expect((await attempt(`wrong-${i}`)).error?.code).toBe('invalid_password');
      }
      expect((await attempt('room-password')).error?.code).toBe(
        'too_many_attempts',
      );
    });
  });

  it('counts a room code in any letter case as the same room', async () => {
    const { roomId } = await lobby(2, {
      privacy: 'PRIVATE',
      password: 'room-password',
    });
    const { code } = await prisma.room.findUnique({ where: { id: roomId } });
    const outsider = await player();
    await lower('RATE_LIMIT_ROOM_PASSWORD', '2', async () => {
      const attempt = (value: string) =>
        emit(outsider.socket, 'room:join', { code: value, password: 'wrong' });
      await attempt(code.toUpperCase());
      await attempt(code.toUpperCase());
      expect((await attempt(code.toLowerCase())).error?.code).toBe(
        'too_many_attempts',
      );
    });
  });

  it('limits guessing the current password in the profile', async () => {
    const owner = await player();
    await lower('RATE_LIMIT_LOGIN', '2', async () => {
      const attempt = () =>
        api(
          'PUT',
          '/profile/password',
          { currentPassword: 'wrong', newPassword: 'another-long-one' },
          owner.token,
        );
      await attempt();
      await attempt();
      expect((await attempt()).status).toBe(429);
    });
  });

  it('answers with stable codes', async () => {
    const { roomId } = await lobby(2, {
      privacy: 'PRIVATE',
      password: 'room-password',
    });
    const outsider = await player();
    const ack = await emit(outsider.socket, 'room:join', { roomId });
    expect(ack.error?.code).toBe('password_required');
  });
});

describe('a host who loses the connection', () => {
  const hostOf = async (roomId: string) =>
    (await prisma.room.findUnique({ where: { id: roomId } })).hostId;

  it('passes the role to a connected player, who can continue the game', async () => {
    const { players, roomId, ids } = await lobby(3, { roundLimit: 2 });
    const [host, second, third] = players;
    await emit(host.socket, 'room:start', { roomId });
    for (const [index, p] of players.entries()) {
      await emit(p.socket, 'game:submitAnswer', {
        roomId,
        playerId: ids[index],
        text: 'answer',
      });
    }
    host.socket.disconnect();
    await sleep(900);
    expect(await hostOf(roomId)).toBe(second.userId);
    expect((await emit(second.socket, 'game:endRound', { roomId })).ok).toBe(true);
    expect((await emit(second.socket, 'game:nextRound', { roomId })).ok).toBe(true);
    expect((await flowOf(third, roomId)).currentRound.roundNumber).toBe(2);

    // Coming back does not take the role away again.
    const back = await open({ token: host.token });
    expect((await emit(back, 'room:join', { roomId })).ok).toBe(true);
    await sleep(500);
    expect(await hostOf(roomId)).toBe(second.userId);
  }, 20_000);

  it('passes the role when the host opens another page of the app', async () => {
    const { players, roomId } = await lobby(2);
    const [host, second] = players;
    const hostStatus = async () =>
      (
        await prisma.player.findFirst({
          where: { roomId, userId: host.userId },
        })
      ).status;
    expect((await emit(host.socket, 'room:away', { roomId })).ok).toBe(true);
    expect(await hostStatus()).toBe('DISCONNECTED');
    await sleep(600);
    expect(host.socket.connected).toBe(true);
    expect(await hostOf(roomId)).toBe(second.userId);

    expect((await emit(host.socket, 'room:join', { roomId })).ok).toBe(true);
    expect(await hostStatus()).toBe('ACTIVE');
  });

  it('keeps the role for a host who comes back to the page at once', async () => {
    const { players, roomId } = await lobby(2);
    const [host] = players;
    // Not awaited one by one: a quick player does not wait for the answers.
    await Promise.all([
      emit(host.socket, 'room:join', { roomId }),
      emit(host.socket, 'room:away', { roomId }),
      emit(host.socket, 'room:join', { roomId }),
    ]);
    await sleep(600);
    expect(await hostOf(roomId)).toBe(host.userId);
    const record = await prisma.player.findFirst({
      where: { roomId, userId: host.userId },
    });
    expect(record.status).toBe('ACTIVE');
  });

  it('keeps the role for a host who only reloads the page', async () => {
    const { players, roomId } = await lobby(2);
    players[0].socket.disconnect();
    const back = await open({ token: players[0].token });
    await emit(back, 'room:join', { roomId });
    await sleep(600);
    expect(await hostOf(roomId)).toBe(players[0].userId);
  });
});

describe('two tabs of one player', () => {
  const statusOf = async (roomId: string, { userId }: Player) =>
    (await prisma.player.findFirst({ where: { roomId, userId } })).status;
  // Holds the next join back after it has been stored, before the tab is in.
  const slowNextJoin = (wait: () => Promise<unknown>) => {
    const service = require('../services/roomService');
    const { joinRoom } = service;
    jest.spyOn(service, 'joinRoom').mockImplementationOnce(async (input) => {
      const room = await joinRoom(input);
      await wait();
      return room;
    });
  };
  afterEach(() => jest.restoreAllMocks());

  it.each(['closes the page', 'disconnects'])(
    'shows a player as present when one tab joins while the other %s',
    async (exit) => {
      const { players, roomId } = await lobby(2);
      const [, second] = players;
      const otherTab = await open({ token: second.token });
      slowNextJoin(() => sleep(300));
      const joined = emit(otherTab, 'room:join', { roomId });
      await sleep(100);
      if (exit === 'disconnects') second.socket.disconnect();
      else second.socket.emit('room:away', { roomId });
      expect((await joined).ok).toBe(true);
      await sleep(300);
      expect(await statusOf(roomId, second)).toBe('ACTIVE');
    },
  );

  it('does not show a player whose connection closed during the join', async () => {
    const { players, roomId } = await lobby(2);
    const [, second] = players;
    second.socket.disconnect();
    await sleep(200);
    const back = await open({ token: second.token });
    slowNextJoin(() => sleep(300));
    back.emit('room:join', { roomId });
    await sleep(100);
    back.disconnect();
    await sleep(600);
    expect(await statusOf(roomId, second)).toBe('DISCONNECTED');
  });

  it('does not wait for a join that never ends', async () => {
    process.env.TURN_LIMIT_MS = '300';
    try {
      const { players, roomId } = await lobby(2);
      const [, second] = players;
      slowNextJoin(() => new Promise(() => undefined));
      second.socket.emit('room:join', { roomId });
      const ack = await emit(second.socket, 'room:join', { roomId });
      expect(ack.ok).toBe(true);
    } finally {
      delete process.env.TURN_LIMIT_MS;
    }
  }, 20_000);
});

describe('the cleanup of idle rooms', () => {
  const exists = async (roomId: string) =>
    Boolean(await prisma.room.findUnique({ where: { id: roomId } }));
  // Runs the cleanup as if nothing had happened in the room for ten minutes.
  const cleanUpLater = async (roomId: string) => {
    const { purgeStaleRooms } = require('../services/roomService');
    const past = new Date(Date.now() - 10 * 60_000);
    await prisma.player.updateMany({
      where: { roomId },
      data: { lastActiveAt: past },
    });
    await prisma.room.update({
      where: { id: roomId },
      data: { updatedAt: past },
    });
    await purgeStaleRooms();
  };

  it('keeps the room of a player who is on another page of the app', async () => {
    const { players, roomId } = await lobby(1);
    const [host] = players;
    await emit(host.socket, 'room:away', { roomId });
    await cleanUpLater(roomId);
    expect(await exists(roomId)).toBe(true);
    expect((await emit(host.socket, 'room:join', { roomId })).ok).toBe(true);

    // Closing the tab there starts the usual idle time, not less.
    await emit(host.socket, 'room:away', { roomId });
    await cleanUpLater(roomId);
    host.socket.disconnect();
    await sleep(300);
    const { purgeStaleRooms } = require('../services/roomService');
    await purgeStaleRooms();
    expect(await exists(roomId)).toBe(true);
    await cleanUpLater(roomId);
    expect(await exists(roomId)).toBe(false);
  });

  it('does not keep it for a player who has left in another tab', async () => {
    const { players, roomId } = await lobby(2);
    const [host, second] = players;
    const otherTab = await open({ token: second.token });
    await emit(second.socket, 'room:away', { roomId });
    await emit(otherTab, 'room:leave', { roomId });
    host.socket.disconnect();
    await sleep(300);
    await cleanUpLater(roomId);
    expect(await exists(roomId)).toBe(false);
  });
});

describe('the bot answer stays on the server', () => {
  it('is not part of the public card list', async () => {
    await prisma.card.create({
      data: {
        key: 'with-bot-answer',
        category: 'HONESTY',
        tags: '',
        payload: JSON.stringify({ botAnswer: { en: 'secret-bot-answer' } }),
        translations: { create: [{ locale: 'ru', title: 't', body: 'b' }] },
      },
    });
    for (const url of ['/cards', '/cards/by-key/with-bot-answer']) {
      const res = await api('GET', url);
      expect(res.status).toBe(200);
      expect(JSON.stringify(res.body)).not.toContain('secret-bot-answer');
    }
    await prisma.card.delete({ where: { key: 'with-bot-answer' } });
  });

  it('is not sent with finished rounds either', async () => {
    const { players, roomId } = await lobby(2, { roundLimit: 2 });
    await emit(players[0].socket, 'room:start', { roomId });
    await emit(players[0].socket, 'game:endRound', { roomId });
    await emit(players[0].socket, 'game:endRound', { roomId });
    await emit(players[0].socket, 'game:nextRound', { roomId });
    const flow = await flowOf(players[0], roomId);
    expect(flow.completedRounds).toHaveLength(1);
    for (const { card } of flow.completedRounds[0].assignments) {
      expect(card).not.toHaveProperty('botAnswer');
    }
  }, 20_000);
});

describe('what a player is sent', () => {
  it('marks the bot answer in every language and hides it in the card', async () => {
    const { players, roomId, ids } = await lobby(2, { botEnabled: true });
    await emit(players[0].socket, 'room:start', { roomId });
    for (const [index, p] of players.entries()) {
      await emit(p.socket, 'game:submitAnswer', {
        roomId,
        playerId: ids[index],
        text: 'answer',
      });
    }
    await emit(players[0].socket, 'game:endRound', { roomId });
    const flow = await flowOf(players[0], roomId);
    const bot = flow.currentRound.answers.find(
      (answer: any) => answer.translations,
    );
    expect(Object.keys(bot.translations).sort()).toEqual(['en', 'kk', 'ru']);
    for (const { card } of flow.currentRound.assignments) {
      expect(card.botAnswer).toBeUndefined();
      expect(card.guidance).toBeUndefined();
    }
  }, 20_000);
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

  it('has no winner when nobody scored', async () => {
    const { players, roomId } = await lobby(2);
    await emit(players[0].socket, 'room:start', { roomId });
    await emit(players[0].socket, 'game:endRound', { roomId });
    await sleep(500);
    for (const { userId } of players) {
      const stats = await prisma.user.findUnique({ where: { id: userId } });
      expect([stats.gamesPlayed, stats.gamesWon]).toEqual([1, 0]);
    }
  }, 20_000);
});

describe('a round that could not be started', () => {
  const cards = () => jest.spyOn(require('../services/cardService'), 'listCards');
  beforeEach(() => {
    jest.spyOn(console, 'warn').mockImplementation(() => undefined);
  });
  afterEach(() => jest.restoreAllMocks());

  it('leaves the room in the lobby when it is the first one', async () => {
    const { players, roomId } = await lobby(2);
    const [host, second] = players;
    const start = () => emit(host.socket, 'room:start', { roomId });
    const room = () => prisma.room.findUnique({ where: { id: roomId } });

    cards().mockResolvedValueOnce([]);
    expect((await start()).error?.code).toBe('not_enough_cards');
    expect((await room()).status).toBe('LOBBY');

    // The round is ready, but the room could not be saved.
    jest
      .spyOn(prisma, '$transaction')
      .mockRejectedValueOnce(new Error('database is locked'));
    expect((await start()).error?.code).toBe('start_failed');
    expect((await room()).status).toBe('LOBBY');

    // Two quick presses start one round.
    second.flow.length = 0;
    const acks = await Promise.all([start(), start()]);
    expect(acks.map((ack) => ack.ok)).toEqual([true, true]);
    expect((await room()).status).toBe('IN_GAME');
    const flow = await flowOf(second, roomId);
    expect([flow.phase, flow.currentRound.roundNumber]).toEqual(['answerPhase', 1]);
    const started = new Set(
      second.flow.map((state: any) => state.currentRound.startedAt),
    );
    expect(started.size).toBe(1);
  }, 20_000);

  it.each([1, 2])(
    'gives two quick presses one result when write %i fails',
    async (failing) => {
      const { players, roomId } = await lobby(2);
      const [host, second] = players;
      const start = () => emit(host.socket, 'room:start', { roomId });
      const status = async () =>
        (await prisma.room.findUnique({ where: { id: roomId } })).status;

      const save = prisma.$transaction.bind(prisma);
      let writes = 0;
      const spy = jest
        .spyOn(prisma, '$transaction')
        .mockImplementation(async (...args: unknown[]) => {
          writes += 1;
          const write = writes;
          // Long enough for the second press to get here, if it were to.
          await sleep(200 * write);
          if (write === failing) throw new Error('database is locked');
          return save(...args);
        });
      const acks = await Promise.all([start(), start()]);
      spy.mockRestore();

      const saved = failing !== 1;
      expect(acks.map((ack) => ack.ok)).toEqual([saved, saved]);
      expect(await status()).toBe(saved ? 'IN_GAME' : 'LOBBY');
      if (!saved) expect((await start()).ok).toBe(true);

      expect(await status()).toBe('IN_GAME');
      const flow = await flowOf(second, roomId);
      expect([flow.phase, flow.currentRound?.roundNumber]).toEqual([
        'answerPhase',
        1,
      ]);
    },
    20_000,
  );

  it('sends the state of a running room when the host presses Start again', async () => {
    const { players, roomId } = await lobby(2);
    const [host, second] = players;
    const start = () => emit(host.socket, 'room:start', { roomId });
    const shown: string[] = [];
    second.socket.on('room:state', ({ room }: any) => shown.push(room.status));

    // The start is saved, but reading the room back fails.
    const save = prisma.$transaction.bind(prisma);
    jest
      .spyOn(prisma, '$transaction')
      .mockImplementationOnce(async (...args: unknown[]) => {
        const result = await save(...args);
        jest
          .spyOn(prisma.room, 'findUnique')
          .mockRejectedValueOnce(new Error('database is locked'));
        return result;
      });
    expect((await start()).error?.code).toBe('start_failed');
    expect(shown).not.toContain('IN_PROGRESS');

    expect((await start()).error?.code).toBe('room_already_started');
    await sleep(100);
    expect(shown.at(-1)).toBe('IN_PROGRESS');
    expect((await flowOf(second, roomId)).phase).toBe('answerPhase');
  }, 20_000);

  it('can be started again by the host, and the game keeps its results', async () => {
    const { players, roomId } = await lobby(2, { roundLimit: 2 });
    const [host, second] = players;
    const next = () => emit(host.socket, 'game:nextRound', { roomId });
    await emit(host.socket, 'room:start', { roomId });
    await emit(host.socket, 'game:endRound', { roomId });

    cards().mockRejectedValueOnce(new Error('database is locked'));
    expect((await next()).error?.code).toBe('game_next_round_failed');
    const flow = await flowOf(second, roomId);
    expect([flow.phase, flow.currentRound?.roundNumber]).toEqual(['resultsPhase', 1]);

    expect((await next()).data.round.roundNumber).toBe(2);
    await emit(host.socket, 'game:endRound', { roomId });
    await sleep(500);
    const stats = await prisma.user.findUnique({ where: { id: second.userId } });
    expect([stats.gamesPlayed, stats.roundsPlayed]).toEqual([1, 2]);
  }, 20_000);
});

describe('the statistics of a finished game', () => {
  const service = () => require('../services/roomService');

  it.each([
    ['only the best total wins', [6.5, 7.4, 7], [0, 1, 0]],
    ['players with the same best total share the win', [7.4, 7.4, 7], [1, 1, 0]],
    ['a total below half a point wins', [0.4, 0.2, 0], [1, 0, 0]],
  ])('%s', async (_rule, totals, wins) => {
    const { players, roomId, ids } = await lobby(totals.length);
    const scoreboard = ids.map((playerId: string, index: number) => ({
      playerId,
      displayName: playerId,
      totalPoints: totals[index],
      honestyTotal: totals[index],
      justiceTotal: 0,
      responsibilityTotal: 0,
      rounds: [],
    }));
    await service().commitFinalScoreboard(
      roomId,
      scoreboard,
      new Date().toISOString(),
    );
    const won = await Promise.all(
      players.map(
        async ({ userId }) =>
          (await prisma.user.findUnique({ where: { id: userId } })).gamesWon,
      ),
    );
    expect(won).toEqual(wins);
  }, 20_000);

  const finishGame = async () => {
    const { players, roomId } = await lobby(2);
    await emit(players[0].socket, 'room:start', { roomId });
    await emit(players[0].socket, 'game:endRound', { roomId });
    await sleep(500);
    const played = async () =>
      (await prisma.user.findUnique({ where: { id: players[1].userId } }))
        .gamesPlayed;
    return { host: players[0], roomId, played };
  };
  beforeEach(() => {
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
  });
  afterEach(() => jest.restoreAllMocks());

  it('can be saved again by the host when saving them failed', async () => {
    jest
      .spyOn(service(), 'commitFinalScoreboard')
      .mockRejectedValueOnce(new Error('database is locked'));
    const { host, roomId, played } = await finishGame();
    expect(await played()).toBe(0);
    expect((await flowOf(host, roomId)).statsCommittedAt).toBeNull();

    expect((await emit(host.socket, 'game:finalize', { roomId })).ok).toBe(true);
    expect(await played()).toBe(1);
    const again = await emit(host.socket, 'game:finalize', { roomId });
    expect(again.error?.code).toBe('stats_already_committed');
    expect(await played()).toBe(1);
  }, 20_000);

  it('keep the duration of the game when they are saved again', async () => {
    jest
      .spyOn(service(), 'commitFinalScoreboard')
      .mockRejectedValueOnce(new Error('database is locked'));
    const { host, roomId } = await finishGame();
    const { updatedAt } = await flowOf(host, roomId);
    expect((await emit(host.socket, 'game:finalize', { roomId })).ok).toBe(true);
    const flow = await flowOf(host, roomId);
    expect(flow.statsCommittedAt).not.toBeNull();
    expect(flow.updatedAt).toBe(updatedAt);
  }, 20_000);

  it('give a request during a running save the result of that save', async () => {
    const { commitFinalScoreboard } = service();
    let finish: (error?: Error) => void = () => undefined;
    const save = jest
      .spyOn(service(), 'commitFinalScoreboard')
      .mockRejectedValueOnce(new Error('database is locked'))
      .mockImplementation(async (...args) => {
        await new Promise<void>((resolve, reject) => {
          finish = (error) => (error ? reject(error) : resolve());
        });
        return commitFinalScoreboard(...args);
      });
    const { host, roomId, played } = await finishGame();
    const finalizeTwice = async (error?: Error) => {
      const acks = [1, 2].map(() => emit(host.socket, 'game:finalize', { roomId }));
      await sleep(300);
      finish(error);
      return Promise.all(acks);
    };

    const failed = await finalizeTwice(new Error('database is locked'));
    expect(failed.map((ack) => ack.ok)).toEqual([false, false]);
    expect(failed[1].error).toEqual(failed[0].error);
    expect(save).toHaveBeenCalledTimes(2);

    const saved = await finalizeTwice();
    expect(saved.map((ack) => ack.ok)).toEqual([true, true]);
    expect(save).toHaveBeenCalledTimes(3);
    expect(await played()).toBe(1);
  }, 20_000);

  it('are counted once when only the steps after saving failed', async () => {
    const { commitFinalScoreboard } = service();
    jest
      .spyOn(service(), 'commitFinalScoreboard')
      .mockImplementationOnce(async (...args) => {
        await commitFinalScoreboard(...args);
        throw new Error('snapshot failed');
      });
    const { host, roomId, played } = await finishGame();
    expect(await played()).toBe(1);
    expect((await emit(host.socket, 'game:finalize', { roomId })).ok).toBe(true);
    expect(await played()).toBe(1);
  }, 20_000);
});

describe('the reviewers of a round', () => {
  it('count only while they are connected', async () => {
    const { getFlowState } = require('../services/gameFlowService');
    // By chance alone the silent player gets this answer in half of the rounds.
    for (let attempt = 0; attempt < 8; attempt += 1) {
      const { players, roomId, ids } = await lobby(3, { roundLimit: 2 });
      const [host, second] = players;
      await emit(host.socket, 'room:start', { roomId });
      for (const [index, p] of [host, second].entries()) {
        await emit(p.socket, 'game:submitAnswer', {
          roomId,
          playerId: ids[index],
          text: 'answer',
        });
      }
      await emit(second.socket, 'room:away', { roomId });
      await emit(host.socket, 'game:endRound', { roomId });
      const { answers, reviewAssignments } = getFlowState(roomId).currentRound;
      const ratedBySilentPlayer = reviewAssignments.find(
        (item: any) => item.reviewerId === ids[2],
      ).answerId;
      expect(
        answers.find((item: any) => item.id === ratedBySilentPlayer).playerId,
      ).toBe(ids[0]);
    }
  }, 30_000);
});

describe('the list of players', () => {
  it('tells the bot from the people', async () => {
    const { players, roomId } = await lobby(2, { botEnabled: true });
    const { data } = await emit(players[0].socket, 'room:join', { roomId });
    const roles = data.room.players.map((item: { role: string }) => item.role);
    expect(roles.sort()).toEqual(['BOT', 'HOST', 'PLAYER']);
  });
});

describe('a restart of the server', () => {
  it('counts nobody as present until they join again', async () => {
    const { markEveryoneDisconnected } = require('../services/roomService');
    const { players, roomId } = await lobby(2, { botEnabled: true });
    const absent = async () =>
      (
        await prisma.player.findMany({
          where: { roomId, status: 'DISCONNECTED' },
        })
      )
        .map((item: { userId: string }) => item.userId)
        .sort();
    await markEveryoneDisconnected();
    expect(await absent()).toEqual(players.map((p) => p.userId).sort());
    await emit(players[0].socket, 'room:join', { roomId });
    expect(await absent()).toEqual([players[1].userId]);
  });
});
