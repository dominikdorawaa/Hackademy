// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.unmock('@clerk/react');
const KEY = `pk_test_${btoa('clerk.example.com$')}`;
const visible = (html: string) => html.replace(/<(style|script|svg)[\s\S]*?<\/\1>/g, ' ').replace(/<[^>]+>/g, ' ');

beforeEach(() => { vi.resetModules(); });

describe('static pages', () => {
  it.each(['pl', 'en'] as const)('contain the content of every public page in %s', async language => {
    const { load } = await import('./prerenderEntry');
    const { PUBLIC_PAGES, renderPage } = await load(language);
    const expected = {
      pl: { '/': 'Zdobywaj flagi.', '/ranking': 'Dwie drogi na szczyt.', '/register': 'Ścieżki nauki', '/login': 'Wróć do gry.', '/terms': 'Regulamin', '/privacy': 'Administrator danych' },
      en: { '/': 'Capture flags.', '/ranking': 'Two ways to the top.', '/register': 'Learning paths', '/login': 'Get back in the game.', '/terms': 'Terms', '/privacy': 'Data controller' },
    }[language] as Record<string, string>;
    expect(Object.keys(expected)).toEqual(Object.keys(PUBLIC_PAGES));
    for (const path of Object.keys(PUBLIC_PAGES)) {
      const html = await renderPage(path, KEY);
      expect(visible(html), path).toContain(expected[path]);
      expect(html, path).toContain(language === 'en' ? 'href="/en/login"' : 'href="/login"');
      expect(html, path).toContain(language === 'en' ? 'hrefLang="pl"' : 'hrefLang="en"');
      if (language === 'en') expect(visible(html).match(/\S*[ąćęłńśźżĄĆĘŁŃŚŹŻ]\S*/g), path).toBeNull();
    }
  }, 30_000);
});
