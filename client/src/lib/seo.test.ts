import { beforeEach, describe, expect, it } from 'vitest';
import { loadEnglish } from '../test/english';
import { alternates, applyPageHead, pageHead, PUBLIC_PAGES } from './seo';

const attribute = (selector: string, name: string) => document.head.querySelector(selector)?.getAttribute(name);
beforeEach(() => { document.head.innerHTML = ''; });

describe('page head', () => {
  it('describes a public page in Polish', () => {
    applyPageHead('/ranking/');
    expect(document.documentElement.lang).toBe('pl');
    expect(document.title).toBe('Ranking graczy - Hackademy');
    expect(attribute('link[rel=canonical]', 'href')).toBe('https://hackademy.app/ranking');
    expect(attribute('meta[property="og:url"]', 'content')).toBe('https://hackademy.app/ranking');
    expect(attribute('meta[property="og:locale"]', 'content')).toBe('pl_PL');
    expect(document.querySelector('meta[name=robots]')).toBeNull();
  });

  it('describes the same page in English with matching alternates', async () => {
    await loadEnglish();
    const english = await import('./seo');
    english.applyPageHead('/ranking');
    expect(document.documentElement.lang).toBe('en');
    expect(document.title).toBe('Player ranking - Hackademy');
    expect(attribute('link[rel=canonical]', 'href')).toBe('https://hackademy.app/en/ranking');
    expect(attribute('meta[property="og:locale"]', 'content')).toBe('en_US');
    expect(english.alternates('/ranking')).toEqual(alternates('/ranking'));
  });

  it('lists both versions and the default one', () => {
    expect(alternates('/')).toEqual([
      { hreflang: 'pl', href: 'https://hackademy.app/' },
      { hreflang: 'en', href: 'https://hackademy.app/en' },
      { hreflang: 'x-default', href: 'https://hackademy.app/' },
    ]);
  });

  it('replaces the previous head and keeps app pages out of search', () => {
    applyPageHead('/');
    applyPageHead('/dashboard');
    expect(document.title).toBe('Hackademy');
    expect(attribute('meta[name=robots]', 'content')).toBe('noindex');
    expect(document.head.querySelectorAll('[data-page-head]')).toHaveLength(1);
    expect(pageHead('/constructor').title).toBe('Hackademy');
  });

  it('has a different title and description for every public page', () => {
    const pages = Object.values(PUBLIC_PAGES);
    expect(new Set(pages.map(page => page.title)).size).toBe(pages.length);
    expect(new Set(pages.map(page => page.description)).size).toBe(pages.length);
  });
});
