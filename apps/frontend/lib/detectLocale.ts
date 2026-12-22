import { DEFAULT_LOCALE, LOCALES } from './locales';

/** The remembered choice, else the first supported browser language, else English. */
export function detectLocale(
  cookie: string | undefined,
  acceptLanguage: string | null | undefined,
): string {
  if (cookie && LOCALES.includes(cookie)) return cookie;
  const preferred = (acceptLanguage ?? '')
    .split(',')
    .map((part) => {
      const [tag, ...params] = part.trim().split(';');
      const q = params.map((p) => p.trim()).find((p) => p.startsWith('q='));
      return {
        language: tag.toLowerCase().split('-')[0],
        quality: q ? Number(q.slice(2)) || 0 : 1,
      };
    })
    .filter((entry) => entry.quality > 0)
    .sort((a, b) => b.quality - a.quality)
    .find((entry) => LOCALES.includes(entry.language));
  return preferred?.language ?? DEFAULT_LOCALE;
}
