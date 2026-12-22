import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { canHydrate, prepareFirstPaint, showApp } from './firstPaint';
import { savedReducedMotion, savedTheme } from './savedTheme';
import { mayBeSignedIn } from './session';

const root = document.documentElement;
const hidden = () => root.hasAttribute('data-prerender-hidden');
const replace = vi.fn();
const page = (languages: string[], address = '/ranking') => {
  const { pathname, search, hash } = new URL(address, 'https://hackademy.app');
  return { location: { pathname, search, hash, replace } as unknown as Location, navigator: { languages, userAgent: 'Firefox' } as unknown as Navigator };
};
const prerendered = () => { const element = document.createElement('div'); element.innerHTML = '<main></main>'; return element; };

beforeEach(() => { replace.mockReset(); });
afterEach(() => { showApp(); document.cookie = '__client_uat=; max-age=0'; vi.restoreAllMocks(); });

describe('first paint of a static page', () => {
  it('shows the page to a signed-out Polish visitor and lets the app take it over', () => {
    prepareFirstPaint(page(['pl']));
    expect(hidden()).toBe(false);
    expect(root).toHaveAttribute('data-theme', 'dark');
    expect(replace).not.toHaveBeenCalled();
    expect(canHydrate(prerendered())).toBe(true);
    expect(canHydrate(document.createElement('div'))).toBe(false);
  });

  it('hides the page before moving an English visitor', () => {
    prepareFirstPaint(page(['en'], '/ranking?x=1'));
    expect(replace).toHaveBeenCalledWith('/en/ranking?x=1');
    expect(hidden()).toBe(true);
  });

  it('hides the signed-out page from a signed-in visitor until the app starts', () => {
    document.cookie = '__client_uat=1797900000';
    prepareFirstPaint(page(['pl']));
    expect(hidden()).toBe(true);
    expect(canHydrate(prerendered())).toBe(false);
    showApp();
    expect(hidden()).toBe(false);
  });

  it('renders again for visitors with their own look', () => {
    localStorage.setItem('app-theme', 'light');
    prepareFirstPaint(page(['pl']));
    expect(root).toHaveAttribute('data-theme', 'light');
    expect(canHydrate(prerendered())).toBe(false);
    localStorage.setItem('app-theme', 'dark');
    localStorage.setItem('app-reduced-motion', 'true');
    expect(canHydrate(prerendered())).toBe(false);
  });

  it('uses defaults when storage is blocked', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('blocked'); });
    expect([savedTheme(), savedReducedMotion()]).toEqual(['dark', false]);
  });
});

it.each([['__client_uat=0', false], ['a=1; __client_uat=1797900000', true], ['__client_uat_Ab-1=1797900000', true], ['x__client_uat=1', false], ['', false]])(
  'reads the Clerk session from cookies %j', (cookies, expected) => { expect(mayBeSignedIn(cookies)).toBe(expected); });
