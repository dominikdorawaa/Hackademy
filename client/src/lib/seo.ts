import { language, t } from '../i18n';
import type { Language } from '../i18n';
import { localizedPath } from '../i18n/urls';

export const SITE_URL = 'https://hackademy.app';
const LANGUAGES: Language[] = ['pl', 'en'];
const OG_LOCALES: Record<Language, string> = { pl: 'pl_PL', en: 'en_US' };

interface PageText { title: string; description: string }

const home: PageText = {
  title: t('Hackademy - Zdobywaj flagi. Ucz się. Rywalizuj.'),
  description: t('Hackademy to polska platforma do nauki cyberbezpieczeństwa: ćwicz na praktycznych zadaniach CTF, zdobywaj flagi i rywalizuj w rankingu.'),
};

/** Pages that search engines may index. Each one is prerendered in every language. */
export const PUBLIC_PAGES: Record<string, PageText> = {
  '/': home,
  '/ranking': {
    title: t('Ranking graczy - Hackademy'),
    description: t('Najlepsi gracze Hackademy według XP z nauki i Elo z pojedynków na Arenie. Sprawdź, kto prowadzi, i dołącz do rywalizacji.'),
  },
  '/register': {
    title: t('Załóż konto - Hackademy'),
    description: t('Załóż darmowe konto w Hackademy i ucz się cyberbezpieczeństwa krok po kroku: ścieżki nauki, zadania CTF i pojedynki na Arenie.'),
  },
  '/login': {
    title: t('Zaloguj się - Hackademy'),
    description: t('Zaloguj się do Hackademy i wróć do swojej ścieżki nauki, zadań CTF i pojedynków na Arenie.'),
  },
  '/terms': {
    title: t('Regulamin - Hackademy'),
    description: t('Zasady korzystania z Hackademy: konto, materiały edukacyjne, etyczne korzystanie z wiedzy i uczciwa rywalizacja.'),
  },
  '/privacy': {
    title: t('Polityka prywatności - Hackademy'),
    description: t('Jakie dane zbiera Hackademy, po co je przetwarzamy, komu je powierzamy i jakie masz prawa.'),
  },
};

export interface HeadTag { tag: 'meta' | 'link'; attributes: Record<string, string> }
export interface PageHead { title: string; tags: HeadTag[] }

const url = (path: string, version: Language) => `${SITE_URL}${localizedPath(path, version)}`;
const meta = (key: 'name' | 'property', name: string, content: string): HeadTag => ({ tag: 'meta', attributes: { [key]: name, content } });
const link = (attributes: Record<string, string>): HeadTag => ({ tag: 'link', attributes });

/** All language versions of a page. `x-default` is the address that picks a language for the visitor. */
export function alternates(path: string) {
  return [
    ...LANGUAGES.map(version => ({ hreflang: version as string, href: url(path, version) })),
    { hreflang: 'x-default', href: url(path, 'pl') },
  ];
}

/** Head of the page at an app path, given without the language prefix. */
export function pageHead(pathname: string): PageHead {
  const path = pathname.replace(/\/+$/, '') || '/';
  const page = Object.hasOwn(PUBLIC_PAGES, path) ? PUBLIC_PAGES[path] : null;
  if (!page) return { title: 'Hackademy', tags: [meta('name', 'robots', 'noindex')] };
  const canonical = url(path, language);
  return {
    title: page.title,
    tags: [
      meta('name', 'description', page.description),
      link({ rel: 'canonical', href: canonical }),
      ...alternates(path).map(version => link({ rel: 'alternate', ...version })),
      meta('property', 'og:type', 'website'),
      meta('property', 'og:site_name', 'Hackademy'),
      meta('property', 'og:locale', OG_LOCALES[language]),
      ...LANGUAGES.filter(version => version !== language).map(version => meta('property', 'og:locale:alternate', OG_LOCALES[version])),
      meta('property', 'og:url', canonical),
      meta('property', 'og:title', page.title),
      meta('property', 'og:description', page.description),
      meta('property', 'og:image', `${SITE_URL}/brand-pixel/hackademy-logo-white-web.png`),
      meta('property', 'og:image:alt', t('Logo Hackademy')),
      meta('name', 'twitter:card', 'summary'),
    ],
  };
}

export function applyPageHead(pathname: string) {
  const { title, tags } = pageHead(pathname);
  document.documentElement.lang = language;
  document.title = title;
  document.head.querySelectorAll('[data-page-head]').forEach(element => element.remove());
  document.head.append(...tags.map(({ tag, attributes }) => {
    const element = document.createElement(tag);
    for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value);
    element.setAttribute('data-page-head', '');
    return element;
  }));
}
