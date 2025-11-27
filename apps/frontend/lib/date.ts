const formatterCache = new Map<string, Intl.RelativeTimeFormat>();

function resolveLocale(locale?: string) {
  if (!locale) {
    return 'ru';
  }
  if (locale === 'kz') {
    return 'kk';
  }
  return locale;
}

function getRelativeFormatter(locale?: string) {
  const resolved = resolveLocale(locale);
  if (!formatterCache.has(resolved)) {
    formatterCache.set(
      resolved,
      new Intl.RelativeTimeFormat(resolved, { numeric: 'auto' }),
    );
  }
  return formatterCache.get(resolved)!;
}

const timeDivisors: Array<{ unit: Intl.RelativeTimeFormatUnit; ms: number }> = [
  { unit: 'year', ms: 1000 * 60 * 60 * 24 * 365 },
  { unit: 'month', ms: 1000 * 60 * 60 * 24 * 30 },
  { unit: 'week', ms: 1000 * 60 * 60 * 24 * 7 },
  { unit: 'day', ms: 1000 * 60 * 60 * 24 },
  { unit: 'hour', ms: 1000 * 60 * 60 },
  { unit: 'minute', ms: 1000 * 60 },
  { unit: 'second', ms: 1000 },
];

export function formatRelative(dateIso: string, locale?: string): string {
  const target = new Date(dateIso);

  if (Number.isNaN(target.getTime())) {
    return '';
  }

  const diff = target.getTime() - Date.now();
  const fmt = getRelativeFormatter(locale);

  for (const { unit, ms } of timeDivisors) {
    const delta = diff / ms;
    if (Math.abs(delta) >= 1 || unit === 'second') {
      return fmt.format(Math.round(delta), unit);
    }
  }

  return fmt.format(0, 'second');
}
