import { afterEach, describe, expect, it, vi } from 'vitest';
import { browserLanguage, languageOf, languageRedirect, localizedPath, rememberLanguage, routerBase, savedLanguage, withoutLanguage } from './urls';

const CHROME = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/156.0.0.0 Safari/537.36';
const GOOGLE = 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)';
const visit = (address: string, options: Partial<Parameters<typeof languageRedirect>[0]> = {}) =>
  languageRedirect({ location: new URL(address, 'https://hackademy.app'), languages: ['en-US'], userAgent: CHROME, saved: null, referrer: '', ...options });

afterEach(() => vi.restoreAllMocks());

describe('language addresses', () => {
  it('reads and changes the language of an address', () => {
    expect(['/', '/en', '/en/ranking', '/english', '/ranking'].map(languageOf)).toEqual(['pl', 'en', 'en', 'pl', 'pl']);
    expect(['/en', '/en/ranking', '/english'].map(withoutLanguage)).toEqual(['/', '/ranking', '/english']);
    expect(['/', '/#arena', '/?x=1', '/ranking?tab=arena'].map(path => localizedPath(path, 'en'))).toEqual(['/en', '/en#arena', '/en?x=1', '/en/ranking?tab=arena']);
    expect(localizedPath('/ranking', 'pl')).toBe('/ranking');
    expect([routerBase('pl'), routerBase('en')]).toEqual(['/', '/en']);
  });

  it.each([
    [['pl-PL', 'en'], 'pl'], [['en-GB', 'pl'], 'en'], [['de', 'pl'], 'pl'], [['de', 'fr'], 'en'], [[], 'pl'],
  ] as const)('chooses for browser languages %j the version %s', (languages, expected) => {
    expect(browserLanguage(languages)).toBe(expected);
  });

  it('moves English readers to the same page in English', () => {
    expect(visit('/ranking?tab=arena#top')).toBe('/en/ranking?tab=arena#top');
    expect(visit('/')).toBe('/en');
    expect(visit('/', { languages: ['pl'] })).toBeNull();
    expect(visit('/en/ranking', { languages: ['pl'], saved: 'pl' })).toBeNull();
  });

  it('puts the saved choice before browser languages', () => {
    expect(visit('/', { saved: 'pl' })).toBeNull();
    expect(visit('/', { languages: ['pl'], saved: 'en' })).toBe('/en');
  });

  it('keeps Polish for a visitor who switched to it from the English version', () => {
    expect(visit('/ranking', { referrer: 'https://hackademy.app/en/ranking' })).toBeNull();
    expect(visit('/ranking', { referrer: 'https://hackademy.app/' })).toBe('/en/ranking');
    expect(visit('/ranking', { referrer: 'https://example.com/en' })).toBe('/en/ranking');
  });

  it('never moves crawlers', () => {
    expect(visit('/', { userAgent: GOOGLE })).toBeNull();
  });

  it('remembers the choice and ignores wrong or blocked storage', () => {
    expect(savedLanguage()).toBeNull();
    rememberLanguage('en');
    expect(savedLanguage()).toBe('en');
    localStorage.setItem('app-language', 'de');
    expect(savedLanguage()).toBeNull();
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('blocked'); });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('blocked'); });
    expect(() => rememberLanguage('pl')).not.toThrow();
    expect(savedLanguage()).toBeNull();
  });
});
