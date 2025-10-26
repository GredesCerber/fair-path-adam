/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ['@fairpath/ui', '@fairpath/shared', '@fairpath/game-engine', '@fairpath/plugins'],
  experimental: {
    typedRoutes: true
  }
};

module.exports = nextConfig;
