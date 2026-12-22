const { LOCALES, DEFAULT_LOCALE } = require('./lib/locales');

module.exports = {
  i18n: {
    defaultLocale: DEFAULT_LOCALE,
    locales: LOCALES,
    // Detection is done in middleware.ts, so that it also covers deep links.
    localeDetection: false,
  },
  localePath:
    typeof window === 'undefined'
      ? require('path').resolve('./public/locales')
      : '/locales',
  reloadOnPrerender: process.env.NODE_ENV === 'development',
};
