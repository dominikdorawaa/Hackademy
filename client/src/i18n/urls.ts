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

/** Address of an app path such as `/ranking?x=1#top` in the given language version. */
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

/** The first Polish or English entry wins. Readers of other languages get English. */
export function browserLanguage(languages: readonly string[]): Language {
  const known = languages.map(entry => entry.toLowerCase().split('-')[0]).find(entry => entry === 'pl' || entry === 'en');
  if (known) return known as Language;
  return languages.length ? 'en' : 'pl';
}

interface Visit {
  location: Pick<Location, 'pathname' | 'search' | 'hash'>;
  languages: readonly string[];
  userAgent: string;
  saved: Language | null;
}

/**
 * An address with `/en` always shows English. An address without it shows Polish, unless the visitor
 * prefers English. Crawlers are never moved, so both versions stay available for indexing.
 */
export function languageRedirect({ location, languages, userAgent, saved }: Visit) {
  if (languageOf(location.pathname) === 'en' || CRAWLER.test(userAgent)) return null;
  if ((saved ?? browserLanguage(languages)) === 'pl') return null;
  return localizedPath(`${location.pathname}${location.search}${location.hash}`, 'en');
}
