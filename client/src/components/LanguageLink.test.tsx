import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import { savedLanguage } from '../i18n/urls';
import { loadEnglish } from '../test/english';
import LanguageLink from './LanguageLink';

const stayOnPage = (event: Event) => event.preventDefault();
beforeEach(() => {
  document.addEventListener('click', stayOnPage);
  return () => document.removeEventListener('click', stayOnPage);
});

describe('language switcher', () => {
  it('opens the same page in English and remembers the choice', () => {
    render(<MemoryRouter initialEntries={['/ranking?tab=arena#top']}><LanguageLink /></MemoryRouter>);
    const link = screen.getByRole('link', { name: 'English' });
    expect(link).toHaveAttribute('href', '/en/ranking?tab=arena#top');
    expect(link).toHaveAttribute('hreflang', 'en');
    expect(savedLanguage()).toBeNull();
    fireEvent.click(link);
    expect(savedLanguage()).toBe('en');
  });

  it('returns to Polish from the English version, with a full name for the short label', async () => {
    await loadEnglish();
    const [{ default: EnglishLink }, router] = await Promise.all([import('./LanguageLink'), import('react-router-dom')]);
    render(<router.MemoryRouter basename="/en" initialEntries={['/en/ranking']}><EnglishLink short /></router.MemoryRouter>);
    const link = screen.getByRole('link', { name: 'Polski' });
    expect(link).toHaveTextContent('PL');
    expect(link).toHaveAttribute('href', '/ranking');
    fireEvent(link, new MouseEvent('auxclick', { bubbles: true, button: 1 }));
    expect(savedLanguage()).toBe('pl');
  });
});
