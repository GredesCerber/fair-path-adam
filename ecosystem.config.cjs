const path = require('node:path');

const rootDir = __dirname;
const backendPort = process.env.BACKEND_PORT || '4200';
const frontendPort = process.env.FRONTEND_PORT || '3200';

module.exports = {
  apps: [
    {
      name: 'fairpath-backend',
      cwd: path.join(rootDir, 'apps', 'backend'),
      script: path.join(rootDir, 'apps', 'backend', 'dist', 'index.js'),
      node_args: '--enable-source-maps',
      env: {
        NODE_ENV: 'production',
        PORT: backendPort,
      },
      env_production: {
        NODE_ENV: 'production',
        PORT: backendPort,
      },
      instances: 1,
      autorestart: true,
      max_memory_restart: '512M',
      time: true,
    },
    {
      name: 'fairpath-frontend',
      cwd: path.join(rootDir, 'apps', 'frontend'),
      script: path.join(
        rootDir,
        'apps',
        'frontend',
        'node_modules',
        'next',
        'dist',
        'bin',
        'next'
      ),
      args: ['start', '-p', frontendPort],
      interpreter: 'node',
      env: {
        NODE_ENV: 'production',
        PORT: frontendPort,
        NEXT_PUBLIC_BACKEND_URL:
          process.env.NEXT_PUBLIC_BACKEND_URL || `http://localhost:${backendPort}`,
        NEXT_TELEMETRY_DISABLED: '1',
      },
      env_production: {
        NODE_ENV: 'production',
        PORT: frontendPort,
        NEXT_PUBLIC_BACKEND_URL:
          process.env.NEXT_PUBLIC_BACKEND_URL || `http://localhost:${backendPort}`,
        NEXT_TELEMETRY_DISABLED: '1',
      },
      instances: 1,
      autorestart: true,
      max_memory_restart: '512M',
      time: true,
    },
  ],
};
