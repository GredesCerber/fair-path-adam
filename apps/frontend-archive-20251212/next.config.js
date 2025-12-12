/** @type {import('next').NextConfig} */
const { i18n } = require('./next-i18next.config');

const nextConfig = {
  transpilePackages: [
    '@fairpath/ui',
    '@fairpath/shared',
    '@fairpath/game-engine',
    '@fairpath/plugins',
  ],
  experimental: {
    typedRoutes: true,
  },
  i18n,
};

module.exports = nextConfig;
