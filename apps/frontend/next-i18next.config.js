module.exports = {
  i18n: {
    defaultLocale: 'ru',
    locales: ['ru', 'kz'],
  },
  localePath: typeof window === 'undefined' ? require('path').resolve('./public/locales') : '/locales',
  reloadOnPrerender: process.env.NODE_ENV === 'development',
};
