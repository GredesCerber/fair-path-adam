/** @type {import('next').NextConfig} */
const { i18n } = require('./next-i18next.config');

const nextConfig = {
  reactStrictMode: true,
  i18n,
  // Kazakh used to live under the country code.
  redirects: async () => [
    { source: '/kz', destination: '/kk', permanent: false, locale: false },
    { source: '/kz/:path*', destination: '/kk/:path*', permanent: false, locale: false },
  ],
  poweredByHeader: false,
  compress: true,
  
  // Webpack optimization
  webpack: (config, { isServer }) => {
    if (!isServer) {
      config.resolve.fallback = {
        ...config.resolve.fallback,
        fs: false,
        net: false,
        tls: false,
      };
    }
    return config;
  },
  
  // Image optimization
  images: {
    domains: [],
    formats: ['image/avif', 'image/webp'],
  },
};

module.exports = nextConfig;
