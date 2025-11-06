#!/usr/bin/env node
'use strict';

const { execSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const rootDir = path.resolve(__dirname, '..');
const userAgent = process.env.npm_config_user_agent || '';
const isNpm = userAgent.startsWith('npm/');
const isPnpm = userAgent.includes('pnpm/');
const packageManager =
  require(path.join(rootDir, 'package.json')).packageManager || '';
const [, pnpmVersion = '9.12.0'] = packageManager.split('@');

const run = (command, description) => {
  try {
    execSync(command, { stdio: 'inherit', cwd: rootDir });
    return true;
  } catch (error) {
    const label = description ? ` ${description}` : '';
    console.warn(`Warning: failed to${label}: ${error.message}`);
    return false;
  }
};

const installHusky = () => {
  const command = isNpm ? 'npx --yes husky install' : 'husky install';
  run(command, 'install Husky hooks');
};

const preparePnpm = () => {
  console.log('Detected npm install, preparing pnpm...');
  const activated = run(
    `corepack prepare pnpm@${pnpmVersion} --activate`,
    'activate pnpm via Corepack',
  );
  if (!activated) {
    run(`npx --yes pnpm@${pnpmVersion} --version`, 'download pnpm via npx');
  }
  console.log(
    'pnpm is ready. Next step: run `pnpm install` to install workspace dependencies.',
  );

  const lockFile = path.join(rootDir, 'package-lock.json');
  if (fs.existsSync(lockFile)) {
    fs.rmSync(lockFile, { force: true });
    console.log(
      'Removed package-lock.json to avoid conflicts with pnpm-lock.yaml.',
    );
  }

  const nodeModules = path.join(rootDir, 'node_modules');
  if (fs.existsSync(nodeModules)) {
    try {
      fs.rmSync(nodeModules, { recursive: true, force: true });
      console.log('Cleaned npm-generated node_modules directory.');
    } catch (error) {
      console.warn(
        `Warning: could not remove node_modules automatically: ${error.message}`,
      );
      console.warn(
        '         Delete the folder manually before running `pnpm install`.',
      );
    }
  }
};

installHusky();

if (isNpm && !isPnpm) {
  preparePnpm();
} else if (isPnpm) {
  console.log('Installation is running via pnpm; no extra setup required.');
} else {
  console.log(
    'Unknown package manager detected. Make sure to install the workspace with pnpm.',
  );
}
