/** @type {import('next').NextConfig} */
const { i18n } = require('./next-i18next.config');

const nextConfig = {
  reactStrictMode: true,
  i18n,
  // Kazakh used to live under the country code. An address without a language
  // counts as the default one, and `locale: false` needs that prefix spelled out.
  redirects: async () => [
    { source: `/${i18n.defaultLocale}/kz`, destination: '/kk', permanent: false, locale: false },
    { source: `/${i18n.defaultLocale}/kz/:path*`, destination: '/kk/:path*', permanent: false, locale: false },
  ],
  poweredByHeader: false,
  compress: true,
  
  // Image optimization
  images: {
    formats: ['image/avif', 'image/webp'],
  },
};

module.exports = nextConfig;
