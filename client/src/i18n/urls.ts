import type { Language } from './index';

const STORAGE_KEY = 'app-language';
const ENGLISH_PREFIX = /^\/en(?=\/|$)/;
const CRAWLER = /bot|crawl|spider|slurp|inspectiontool|lighthouse|facebookexternalhit|embedly|preview/i;

export function languageOf(pathname: string): Language {
  return ENGLISH_PREFIX.test(pathname) ? 'en' : 'pl';
}

export function routerBase(language: Language) {
  return language === 'en' ? '/en' : '/';
}

export function withoutLanguage(pathname: string) {
  return pathname.replace(ENGLISH_PREFIX, '') || '/';
}

export function localizedPath(path: string, language: Language) {
  return language === 'en' ? `/en${path.replace(/^\/(?=$|[?#])/, '')}` : path;
}

export function savedLanguage(): Language | null {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved === 'pl' || saved === 'en' ? saved : null;
  } catch {
    return null;
  }
}

export function rememberLanguage(language: Language) {
  try { localStorage.setItem(STORAGE_KEY, language); } catch { return; }
}

export function browserLanguage(languages: readonly string[]): Language {
  const known = languages.map(entry => entry.toLowerCase().split('-')[0]).find(entry => entry === 'pl' || entry === 'en');
  if (known) return known as Language;
  return languages.length ? 'en' : 'pl';
}

interface Visit {
  location: Pick<Location, 'origin' | 'pathname' | 'search' | 'hash'>;
  languages: readonly string[];
  userAgent: string;
  saved: Language | null;
  referrer: string;
}

function cameFromEnglish(referrer: string, origin: string) {
  if (!URL.canParse(referrer)) return false;
  const previous = new URL(referrer);
  return previous.origin === origin && languageOf(previous.pathname) === 'en';
}

export function languageRedirect({ location, languages, userAgent, saved, referrer }: Visit) {
  if (languageOf(location.pathname) === 'en' || CRAWLER.test(userAgent) || cameFromEnglish(referrer, location.origin)) return null;
  if ((saved ?? browserLanguage(languages)) === 'pl') return null;
  return localizedPath(`${location.pathname}${location.search}${location.hash}`, 'en');
}
