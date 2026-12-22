import { NextResponse, type NextRequest } from 'next/server';
import { detectLocale } from './lib/detectLocale';
import { DEFAULT_LOCALE, LOCALE_COOKIE } from './lib/locales';

// Addresses without a language prefix follow the remembered or browser language.
export function middleware(request: NextRequest) {
  if (request.nextUrl.locale !== DEFAULT_LOCALE) return NextResponse.next();
  const locale = detectLocale(
    request.cookies.get(LOCALE_COOKIE)?.value,
    request.headers.get('accept-language'),
  );
  if (locale === DEFAULT_LOCALE) return NextResponse.next();
  const url = request.nextUrl.clone();
  url.locale = locale;
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ['/', '/((?!_next|api|locales|.*\\..*).*)'],
};
