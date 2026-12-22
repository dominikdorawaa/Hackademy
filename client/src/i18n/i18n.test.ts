import { afterEach, describe, expect, it } from 'vitest';
import { language, locale, serverList, serverText, startLanguage, t } from './index';
import { messages, serverMessages } from './en';
import { admin } from './en/admin';
import { app } from './en/app';
import { arena } from './en/arena';
import { legal } from './en/legal';
import { seo } from './en/seo';
import { ukos } from './en/ukos';

const english = () => startLanguage('en', messages, serverMessages);
afterEach(() => startLanguage('pl'));

describe('texts', () => {
  it('shows Polish without a dictionary and fills in values', () => {
    expect(t('Ranking graczy - Hackademy')).toBe('Ranking graczy - Hackademy');
    expect(t('{part} z {total}', { part: 0, total: 5 })).toBe('0 z 5');
    expect(serverText('Usunięte konto')).toBe('Usunięte konto');
    expect([language, locale]).toEqual(['pl', 'pl-PL']);
  });

  it('shows English after the switch', () => {
    english();
    expect(t('Ranking graczy - Hackademy')).toBe('Player ranking - Hackademy');
    expect(t('{part} z {total}', { part: 2, total: 5 })).toBe('2 of 5');
    expect([language, locale]).toEqual(['en', 'en-GB']);
  });

  it('translates known API messages and leaves room content alone', () => {
    english();
    expect(serverText('Usunięte konto')).toBe('Deleted account');
    expect(serverText('Podstawy sieci')).toBe('Podstawy sieci');
    expect(serverText('toString')).toBe('toString');
    expect(serverText('Poprawna odpowiedź! Pokój ukończony!')).toContain(t('Pokój ukończony'));
  });

  it('translates lists of problems and places in an imported file', () => {
    english();
    expect(serverText('Uzupełnij pokoje przed publikacją ścieżki. „Sieci”: uzupełnij opis, zadanie 2: podaj flagę; „DNS”: dodaj przynajmniej jedno zadanie.'))
      .toBe('Complete the rooms before publishing the path. „Sieci”: add a description, task 2: enter a flag; „DNS”: add at least one task.');
    expect(serverList('rozdział 1, pokój 2, zadanie 3: title')).toBe('chapter 1, room 2, task 3: title');
  });

  it('fills values into API messages', () => {
    english();
    for (const [polish, translation] of Object.entries(serverMessages).filter(([text]) => text.includes('{'))) {
      const fill = (text: string) => text.replace(/\{\w+\}/g, '7');
      expect(serverText(fill(polish))).toBe(fill(translation));
    }
  });
});

describe('English dictionary', () => {
  const all = [...Object.entries(messages), ...Object.entries(serverMessages)];
  const names = (text: string) => [...new Set([...text.matchAll(/\{(\w+)\}/g)].map(match => match[1]))].sort();

  it('keeps the placeholders of every text', () => {
    expect(all.filter(([polish, translation]) => names(polish).join() !== names(translation).join())).toEqual([]);
  });

  it('has no empty texts, Polish letters or em dashes', () => {
    expect(all.filter(([, translation]) => !translation.trim() || /[ąćęłńśźżĄĆĘŁŃŚŹŻ\u2014]/.test(translation))).toEqual([]);
  });

  it('gives a text the same translation in every part', () => {
    const seen = new Map<string, string>();
    const conflicts = [app, arena, admin, legal, ukos, seo].flatMap(part => Object.entries(part)).filter(([polish, translation]) => {
      const previous = seen.get(polish);
      seen.set(polish, translation);
      return previous !== undefined && previous !== translation;
    });
    expect(conflicts).toEqual([]);
  });
});
