// Plays a real three-player game in three browser contexts and records it from
// the host's screen: docs/demo/demo-<lang>.gif and docs/screenshots/*-<lang>.png.
// It is also the end-to-end check of the game: any broken step fails the run.
//
// Needs ffmpeg on PATH and Playwright installed outside the repository:
//   npm install --prefix ../demo-tools playwright
//   npx --prefix ../demo-tools playwright install chromium
//   node scripts/record-demo.mjs --playwright ../demo-tools --lang en
// Options: --lang en|ru|kk, --skip-build (the frontend was already built for
//          BACKEND below), --keep (keep the temporary folder with logs and frames),
//          --audit <folder> (screenshot every screen at 360, 768 and 1280 px in
//          both themes and fail on horizontal scroll; no GIF is written).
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

const argValue = (name) => {
  const index = process.argv.indexOf(name);
  return index > -1 ? process.argv[index + 1] : undefined;
};
const LANG = argValue('--lang') ?? 'en';
const AUDIT = argValue('--audit') && path.resolve(argValue('--audit'));

// Fictional players and answers.
const DEMO = {
  en: {
    room: 'Honesty lesson',
    players: ['Aruzhan', 'Daniyar', 'Madina'],
    answers: [
      [
        'I will say what happened at once and suggest how to fix it.',
        'I will talk to the team and admit my share of the blame.',
        'First I will check the facts, then tell everyone it concerns.',
      ],
      [
        'I will split the task equally and explain why that is fairer.',
        'I will ask everyone what they think and only then decide.',
        'I will keep my promise, even if it takes the evening.',
      ],
    ],
  },
  ru: {
    room: 'Урок честности',
    players: ['Аружан', 'Данияр', 'Мадина'],
    answers: [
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
    ],
  },
  kk: {
    room: 'Адалдық сабағы',
    players: ['Аружан', 'Данияр', 'Мадина'],
    answers: [
      [
        'Қателігімді бірден айтып, қалай түзетуге болатынын ұсынамын.',
        'Командамен сөйлесіп, өз кінәмді мойындаймын.',
        'Алдымен деректерді тексеріп, содан кейін бәріне хабарлаймын.',
      ],
      [
        'Тапсырманы тең бөліп, неге бұлай әділ екенін түсіндіремін.',
        'Әркімнің пікірін сұрап, содан кейін ғана шешемін.',
        'Кешке дейін кетсе де, уәдемді орындаймын.',
      ],
    ],
  },
}[LANG];
const DICTIONARY = JSON.parse(
  fs.readFileSync(
    path.join(REPO, `apps/frontend/public/locales/${LANG}/common.json`),
    'utf8',
  ),
);
const t = (key) => key.split('.').reduce((node, part) => node[part], DICTIONARY);

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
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

const WIDTHS = [360, 768, 1280];
const problems = [];

// Screenshots of one screen at every width and theme, without reloading it.
async function audit(page, name) {
  const before = page.viewportSize();
  for (const theme of ['light', 'dark']) {
    for (const width of WIDTHS) {
      await page.setViewportSize({ width, height: 800 });
      await page.evaluate((value) => {
        const root = document.documentElement;
        root.classList.remove('light', 'dark');
        root.classList.add(value);
        root.dataset.theme = value;
      }, theme);
      await sleep(250);
      const found = await page.evaluate(() => {
        const list = [];
        const wide = document.documentElement.scrollWidth - window.innerWidth;
        if (wide > 0) list.push(`horizontal scroll by ${wide}px`);
        for (const element of document.querySelectorAll(
          'button, a.btn, nav a, input:not(.sr-only), select, textarea',
        )) {
          const box = element.getBoundingClientRect();
          const small = box.height < 40 && element.type !== 'checkbox';
          if (box.width && small) {
            list.push(
              `${Math.round(box.height)}px target: ${element.outerHTML.slice(0, 80)}`,
            );
          }
        }
        return list;
      });
      for (const item of found) {
        problems.push(`${name} ${width} ${theme}: ${item}`);
      }
      await page.screenshot({
        path: path.join(AUDIT, `${LANG}-${name}-${width}-${theme}.png`),
        fullPage: true,
      });
    }
  }
  await page.setViewportSize(before);
}

// The screens outside a game.
async function auditPages(browser, host) {
  const prefix = LANG === 'en' ? '' : `/${LANG}`;
  await audit(host, 'final');
  for (const route of ['rooms', 'rules', 'profile', 'cards', 'nowhere']) {
    await host.goto(`${WEB}${prefix}/${route}`, { waitUntil: 'networkidle' });
    await audit(host, route);
  }
  const context = await browser.newContext({
    viewport: SIZE,
    locale: { en: 'en-US', ru: 'ru-RU', kk: 'kk-KZ' }[LANG],
  });
  const guest = await context.newPage();
  for (const route of ['auth/login', 'auth/register']) {
    await guest.goto(`${WEB}${prefix}/${route}`, { waitUntil: 'networkidle' });
    await audit(guest, route.replace('/', '-'));
  }
  // A private room made by one visitor, opened by another: the password form.
  await guest.goto(`${WEB}${prefix}/rooms/create`, { waitUntil: 'networkidle' });
  await audit(guest, 'create');
  await guest.getByLabel(t('rooms.form.name')).fill(DEMO.room);
  await guest.getByLabel(t('rooms.form.private')).check();
  await guest.getByLabel(t('rooms.form.password'), { exact: true }).fill('open-sesame');
  await guest
    .getByRole('button', { name: t('rooms.form.submit'), exact: true })
    .click();
  await guest.waitForURL(/\/game\//);
  await host.goto(guest.url(), { waitUntil: 'networkidle' });
  await host.getByRole('heading', { name: t('rooms.password.title') }).waitFor();
  await audit(host, 'password');
  await host.getByLabel(t('rooms.form.password'), { exact: true }).fill('wrong');
  await host
    .getByRole('button', { name: t('rooms.password.submit'), exact: true })
    .click();
  await host.getByText(t('errors.invalid_password')).waitFor();
  await host.getByLabel(t('rooms.form.password'), { exact: true }).fill('open-sesame');
  await host
    .getByRole('button', { name: t('rooms.password.submit'), exact: true })
    .click();
  await host.getByText(t('rooms.invite')).waitFor();
  await context.close();
  console.log(`[demo] audit problems: ${problems.length}`);
  console.log([...new Set(problems)].join('\n'));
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
    RATE_LIMIT_REGISTER_IP: '1000',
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
    for (const [index, name] of DEMO.players.entries()) {
      const token = await register(name, index);
      const context = await browser.newContext({
        viewport: SIZE,
        locale: { en: 'en-US', ru: 'ru-RU', kk: 'kk-KZ' }[LANG],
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
    const shot = async (name, page = host) => {
      if (AUDIT) return audit(page, name);
      return page.screenshot({
        path: path.join(shots, `${name}-${LANG}.png`),
      });
    };
    // The browser language picks the interface language.
    const prefix = LANG === 'en' ? '' : `/${LANG}`;

    await host.goto(`${WEB}/`, { waitUntil: 'networkidle' });
    if (new URL(host.url()).pathname.replace(/\/$/, '') !== prefix) {
      throw new Error(`language not detected: ${host.url()}`);
    }
    await shot('home');
    await host.goto(`${WEB}${prefix}/rooms/create`, {
      waitUntil: 'networkidle',
    });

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
    await type(host.getByLabel(t('rooms.form.name')), DEMO.room);
    await host.getByLabel(t('rooms.form.rounds')).fill('2');
    await sleep(500);
    await click(
      host.getByRole('button', { name: t('rooms.form.submit'), exact: true }),
      0,
    );
    await recording.cut(async () => {
      await host.waitForURL(/\/game\//);
      await host.getByRole('button', { name: t('rooms.start') }).waitFor();
      for (const guest of guests) {
        await guest.goto(host.url(), { waitUntil: 'networkidle' });
      }
      await host.getByText(DEMO.players[2]).first().waitFor();
    });
    await sleep(1500);
    await shot('lobby');
    await click(host.getByRole('button', { name: t('rooms.start') }), 0);

    const send = (page) =>
      page.getByRole('button', { name: t('game.send'), exact: true });
    const sendScores = (page) =>
      page.getByRole('button', { name: t('game.sendRatings') });
    // One radio group per virtue; the visible square is the radio's label.
    const score = async (page, pick, press) => {
      const groups = page.locator('fieldset');
      await groups.first().waitFor();
      for (let index = 0; index < 3; index += 1) {
        const squares = groups.nth(index).locator('label');
        await press(squares.nth(pick(index, (await squares.count()) - 1)));
      }
    };

    for (let round = 0; round < 2; round += 1) {
      const box = (page) => page.getByLabel(t('game.yourAnswer'), { exact: true });
      await recording.cut(() => box(host).waitFor());
      await sleep(1600);
      await type(box(host), DEMO.answers[round][0]);
      if (round === 0) await shot('answer');
      await click(send(host), 900);
      for (const [index, guest] of guests.entries()) {
        await box(guest).fill(DEMO.answers[round][index + 1]);
        await send(guest).click();
      }

      await recording.cut(() => sendScores(host).waitFor());
      await sleep(1500);
      await score(host, (index, max) => max, (square) => click(square, 350));
      if (round === 0) await shot('review');
      await click(sendScores(host), 900);
      for (const guest of guests) {
        await score(
          guest,
          (index, max) => (index === 0 ? 1 : max),
          (square) => square.click(),
        );
        await sendScores(guest).click();
      }

      if (round === 0) {
        const nextRound = host.getByRole('button', { name: t('game.nextRound') });
        await recording.cut(() => nextRound.waitFor());
        await sleep(2500);
        await shot('results');
        await click(nextRound, 0);
      }
    }

    const finish = host.getByRole('button', { name: t('game.finish') });
    await recording.cut(() => finish.waitFor());
    await sleep(2500);
    await click(finish, 0);
    await host.getByRole('heading', { name: t('game.finalTitle') }).waitFor();
    await sleep(2500);
    await shot('final');
    await host.mouse.wheel(0, 700);
    await sleep(2500);
    await recording.stop();

    if (AUDIT) await auditPages(browser, host);
    else toGif(frames, path.join(REPO, `docs/demo/demo-${LANG}.gif`));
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
