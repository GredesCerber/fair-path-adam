// Shared by next.config.js (CommonJS) and the app.
const LOCALES = ['en', 'ru', 'kk'];
const DEFAULT_LOCALE = 'en';
// Each language is named in itself, whatever the interface language is.
const LOCALE_NAMES = { en: 'English', ru: 'Русский', kk: 'Қазақша' };
const LOCALE_COOKIE = 'NEXT_LOCALE';

module.exports = { LOCALES, DEFAULT_LOCALE, LOCALE_NAMES, LOCALE_COOKIE };
