// Plays a real three-player game in three browser contexts and records it from
// the host's screen: docs/demo/demo-ru.gif and docs/screenshots/*.png.
// It is also the end-to-end check of the game: any broken step fails the run.
//
// Needs ffmpeg on PATH and Playwright installed outside the repository:
//   npm install --prefix ../demo-tools playwright
//   npx --prefix ../demo-tools playwright install chromium
//   node scripts/record-demo.mjs --playwright ../demo-tools
// Options: --skip-build (the frontend was already built for BACKEND below),
//          --keep (keep the temporary folder with logs and frames).
//
// Uses its own temporary database, so your local data is not touched.
import { spawn, spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BACKEND_PORT = Number(process.env.DEMO_BACKEND_PORT ?? 4341);
const WEB_PORT = Number(process.env.DEMO_WEB_PORT ?? 3341);
const BACKEND = `http://localhost:${BACKEND_PORT}`;
const WEB = `http://localhost:${WEB_PORT}`;
const SIZE = { width: 1280, height: 800 };
const SPEED = 1.5;

// Fictional players and answers.
const PLAYERS = ['Аружан', 'Данияр', 'Мадина'];
const ANSWERS = [
  [
    'Честно расскажу об ошибке сразу и предложу, как её исправить.',
    'Поговорю с командой и признаю свою часть вины.',
    'Сначала проверю факты, а потом сообщу всем, кого это касается.',
  ],
  [
    'Разделю задачу поровну и объясню, почему так справедливее.',
    'Спрошу каждого, что он думает, и только потом решу.',
    'Выполню обещание, даже если это займёт вечер.',
  ],
];

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const argValue = (name) => {
  const index = process.argv.indexOf(name);
  return index > -1 ? process.argv[index + 1] : undefined;
};

async function loadPlaywright() {
  const dir = argValue('--playwright') || process.env.PLAYWRIGHT_DIR;
  if (!dir) return import('playwright');
  const require = createRequire(path.resolve(dir, 'package.json'));
  const mod = await import(pathToFileURL(require.resolve('playwright')).href);
  return mod.default ?? mod;
}

const portBusy = (port) =>
  Promise.all(
    ['127.0.0.1', '::1'].map(
      (host) =>
        new Promise((resolve) => {
          const socket = net.connect({ port, host });
          socket.once('connect', () => {
            socket.destroy();
            resolve(true);
          });
          socket.once('error', () => resolve(false));
        }),
    ),
  ).then((results) => results.includes(true));

const children = new Set();
process.on('exit', () => children.forEach((child) => child.kill()));
process.on('SIGINT', () => process.exit(130));

function start(args, cwd, env, logFile) {
  const log = fs.openSync(logFile, 'w');
  const child = spawn(process.execPath, args, {
    cwd,
    env,
    stdio: ['ignore', log, log],
  });
  children.add(child);
  child.once('exit', () => children.delete(child));
  fs.closeSync(log);
  return child;
}

function run(args, cwd, env) {
  const result = spawnSync(process.execPath, args, {
    cwd,
    env,
    stdio: 'inherit',
  });
  if (result.status !== 0) throw new Error(`failed: node ${args.join(' ')}`);
}

async function waitFor(url, child) {
  for (let attempt = 0; attempt < 240; attempt += 1) {
    if (child.exitCode !== null) throw new Error(`process for ${url} exited`);
    try {
      if ((await fetch(url)).ok) return;
    } catch {
      // not listening yet
    }
    await sleep(500);
  }
  throw new Error(`not reachable: ${url}`);
}

// Headless browsers draw no pointer, so add a visible one.
function showCursor() {
  window.addEventListener('DOMContentLoaded', () => {
    const cursor = document.createElement('div');
    cursor.innerHTML =
      '<svg width="26" height="26" viewBox="0 0 24 24"><path d="M5 2l14 12h-8l-3 8z" fill="#111827" stroke="#fff" stroke-width="1.6"/></svg>';
    cursor.style.cssText =
      'position:fixed;left:-50px;top:-50px;z-index:2147483647;pointer-events:none';
    document.documentElement.appendChild(cursor);
    window.addEventListener(
      'mousemove',
      (event) => {
        cursor.style.left = `${event.clientX - 5}px`;
        cursor.style.top = `${event.clientY - 2}px`;
      },
      true,
    );
  });
}

// Frames with timestamps through the DevTools screencast. Waiting is cut out.
async function startRecording(page, dir) {
  const session = await page.context().newCDPSession(page);
  const frames = [];
  let paused = false;
  let skipped = 0;
  session.on('Page.screencastFrame', ({ data, metadata, sessionId }) => {
    session.send('Page.screencastFrameAck', { sessionId }).catch(() => {});
    if (paused) return;
    const file = `frame-${String(frames.length).padStart(5, '0')}.png`;
    fs.writeFileSync(path.join(dir, file), Buffer.from(data, 'base64'));
    frames.push({ file, time: metadata.timestamp - skipped });
  });
  await session.send('Page.startScreencast', {
    format: 'png',
    maxWidth: SIZE.width,
    maxHeight: SIZE.height,
  });
  return {
    async cut(step) {
      paused = true;
      const from = Date.now();
      await step();
      skipped += (Date.now() - from) / 1000;
      paused = false;
      await page.mouse.move(SIZE.width / 2 + Math.random() * 4, 4);
    },
    async stop() {
      const end = Date.now() / 1000 - skipped;
      await session.send('Page.stopScreencast');
      const list = frames.map((frame, index) => {
        const duration = Math.max(
          (frames[index + 1]?.time ?? end) - frame.time,
          0.01,
        );
        return `file '${frame.file}'\nduration ${duration.toFixed(3)}`;
      });
      list.push(`file '${frames.at(-1).file}'`);
      fs.writeFileSync(path.join(dir, 'frames.txt'), list.join('\n'));
    },
  };
}

function toGif(dir, gif) {
  fs.mkdirSync(path.dirname(gif), { recursive: true });
  const filter = `setpts=PTS/${SPEED},fps=10,scale=900:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=128:stats_mode=diff[p];[b][p]paletteuse=dither=none:diff_mode=rectangle`;
  const result = spawnSync(
    'ffmpeg',
    [
      '-y',
      '-v',
      'error',
      '-f',
      'concat',
      '-safe',
      '0',
      '-i',
      path.join(dir, 'frames.txt'),
      '-filter_complex',
      filter,
      '-loop',
      '0',
      gif,
    ],
    { stdio: 'inherit' },
  );
  if (result.status !== 0) throw new Error('ffmpeg failed or is not on PATH');
  console.log(
    `[demo] ${path.relative(REPO, gif)}: ${(fs.statSync(gif).size / 1024 / 1024).toFixed(2)} MB`,
  );
}

async function register(name, index) {
  const response = await fetch(`${BACKEND}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: `player${index + 1}@example.com`,
      password: randomBytes(12).toString('base64url'),
      displayName: name,
    }),
  });
  if (!response.ok) throw new Error(`register: ${response.status}`);
  return (await response.json()).accessToken;
}

async function main() {
  const { chromium } = await loadPlaywright();
  for (const port of [BACKEND_PORT, WEB_PORT]) {
    if (await portBusy(port)) throw new Error(`Port ${port} is already in use`);
  }
  const work = fs.mkdtempSync(path.join(os.tmpdir(), 'fairpath-demo-'));
  const env = {
    ...process.env,
    DATABASE_URL: `file:${path.join(work, 'demo.db').replace(/\\/g, '/')}`,
    JWT_SECRET: randomBytes(32).toString('base64url'),
    FRONTEND_URL: WEB,
    PORT: String(BACKEND_PORT),
    ADMIN_EMAILS: '',
    NEXT_PUBLIC_BACKEND_URL: BACKEND,
    NEXT_TELEMETRY_DISABLED: '1',
  };
  const prisma = path.join(REPO, 'node_modules/prisma/build/index.js');
  const next = path.join(REPO, 'apps/frontend/node_modules/next/dist/bin/next');
  const tsx = path.join(REPO, 'node_modules/tsx/dist/cli.mjs');
  const frontend = path.join(REPO, 'apps/frontend');
  let backend;
  let web;
  let browser;
  try {
    run([prisma, 'db', 'push', '--skip-generate'], REPO, env);
    run([tsx, 'prisma/seed.ts'], REPO, env);
    if (!process.argv.includes('--skip-build')) {
      run([next, 'build'], frontend, env);
    }
    backend = start(
      [tsx, 'src/index.ts'],
      path.join(REPO, 'apps/backend'),
      env,
      path.join(work, 'backend.log'),
    );
    await waitFor(`${BACKEND}/api/health`, backend);
    web = start(
      [next, 'start', '-p', String(WEB_PORT)],
      frontend,
      env,
      path.join(work, 'web.log'),
    );
    await waitFor(WEB, web);

    browser = await chromium.launch();
    const pages = [];
    for (const [index, name] of PLAYERS.entries()) {
      const token = await register(name, index);
      const context = await browser.newContext({
        viewport: SIZE,
        locale: 'ru-RU',
      });
      await context.addInitScript(
        (value) => localStorage.setItem('accessToken', value),
        token,
      );
      if (index === 0) await context.addInitScript(showCursor);
      const page = await context.newPage();
      page.on('pageerror', (error) => {
        throw error;
      });
      pages.push(page);
    }
    const [host, ...guests] = pages;
    const shots = path.join(REPO, 'docs/screenshots');
    fs.mkdirSync(shots, { recursive: true });
    const shot = (name) =>
      host.screenshot({ path: path.join(shots, `${name}.png`) });

    await host.goto(`${WEB}/`, { waitUntil: 'networkidle' });
    await shot('home');
    await host.goto(`${WEB}/rooms/create`, { waitUntil: 'networkidle' });

    let pointer = { x: SIZE.width / 2, y: SIZE.height / 2 };
    const click = async (locator, pause = 350) => {
      await locator.scrollIntoViewIfNeeded();
      const box = await locator.boundingBox();
      const to = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
      for (let step = 1; step <= 10; step += 1) {
        const k = (1 - Math.cos((Math.PI * step) / 10)) / 2;
        await host.mouse.move(
          pointer.x + (to.x - pointer.x) * k,
          pointer.y + (to.y - pointer.y) * k,
        );
        await sleep(22);
      }
      pointer = to;
      await locator.click();
      await sleep(pause);
    };
    const type = async (locator, text) => {
      await click(locator, 100);
      await locator.pressSequentially(text, { delay: 14 });
      await sleep(300);
    };

    const frames = path.join(work, 'frames');
    fs.mkdirSync(frames);
    const recording = await startRecording(host, frames);
    await sleep(600);
    await type(host.getByPlaceholder('Введите название...'), 'Урок честности');
    await host.getByRole('slider', { name: 'Количество раундов' }).fill('2');
    await sleep(500);
    await click(host.getByRole('button', { name: 'Создать', exact: true }), 0);
    await recording.cut(async () => {
      await host.waitForURL(/\/game\//);
      await host.getByRole('button', { name: 'Начать игру' }).waitFor();
      for (const guest of guests) {
        await guest.goto(host.url(), { waitUntil: 'networkidle' });
      }
      await host.getByText(PLAYERS[2]).first().waitFor();
    });
    await sleep(1500);
    await shot('lobby');
    await click(host.getByRole('button', { name: 'Начать игру' }), 0);

    for (let round = 0; round < 2; round += 1) {
      const box = (page) =>
        page.getByPlaceholder('Напишите ваш ответ здесь...');
      await recording.cut(() => box(host).waitFor());
      await sleep(1600);
      await type(box(host), ANSWERS[round][0]);
      if (round === 0) await shot('answer');
      await click(
        host.getByRole('button', { name: 'Отправить ответ', exact: true }),
        900,
      );
      for (const [index, guest] of guests.entries()) {
        await box(guest).fill(ANSWERS[round][index + 1]);
        await guest
          .getByRole('button', { name: 'Отправить ответ', exact: true })
          .click();
      }

      await recording.cut(() =>
        host.getByRole('heading', { name: 'Оценка ответов' }).waitFor(),
      );
      await sleep(1500);
      const sliders = host.locator('input[type=range]');
      for (let index = 0; index < 3; index += 1) {
        const slider = sliders.nth(index);
        await click(slider, 150);
        await slider.fill(await slider.getAttribute('max'));
        await sleep(350);
      }
      if (round === 0) await shot('review');
      await click(
        host.getByRole('button', { name: 'Отправить оценки' }),
        900,
      );
      for (const guest of guests) {
        const inputs = guest.locator('input[type=range]');
        await inputs.first().waitFor();
        for (let index = 0; index < 3; index += 1) {
          const max = await inputs.nth(index).getAttribute('max');
          await inputs.nth(index).fill(index === 0 ? '1' : max);
        }
        await guest.getByRole('button', { name: 'Отправить оценки' }).click();
      }

      if (round === 0) {
        const nextRound = host.getByRole('button', {
          name: 'Следующий раунд →',
        });
        await recording.cut(() => nextRound.waitFor());
        await sleep(2500);
        await shot('results');
        await click(nextRound, 0);
      }
    }

    await recording.cut(() =>
      host.getByRole('heading', { name: 'Итоговая таблица' }).waitFor(),
    );
    await sleep(2500);
    await shot('final');
    await host.mouse.wheel(0, 700);
    await sleep(2500);
    await recording.stop();

    await host.goto(`${WEB}/kz/rooms`, { waitUntil: 'networkidle' });
    await shot('rooms-kz');
    toGif(frames, path.join(REPO, 'docs/demo/demo-ru.gif'));
  } finally {
    await browser?.close();
    web?.kill();
    backend?.kill();
    if (process.argv.includes('--keep')) console.log(`[demo] files: ${work}`);
    else {
      await sleep(1000);
      fs.rmSync(work, {
        recursive: true,
        force: true,
        maxRetries: 5,
        retryDelay: 500,
      });
    }
  }
}

main().catch((error) => {
  console.error(`[demo] failed: ${error.message}`);
  process.exit(1);
});
