import { render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { loadEnglish } from '../test/english';

beforeEach(loadEnglish);

const json = (body: unknown, status: number) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

describe('English version', () => {
  it('keeps Clerk in English on English addresses', async () => {
    const { clerkLanguage } = await import('../components/auth/clerkLanguage');
    expect(clerkLanguage).toMatchObject({
      signInUrl: '/en/login', signUpUrl: '/en/register', signInForceRedirectUrl: '/en/dashboard', signUpForceRedirectUrl: '/en/dashboard', afterSignOutUrl: '/en',
    });
    expect(clerkLanguage.localization.signIn?.start?.title).toBe('Sign in');
    expect(JSON.stringify(clerkLanguage.localization)).not.toMatch(/[ąćęłńśźż]/i);
  });

  it('translates API errors and results, but not data', async () => {
    const transport = vi.fn<typeof fetch>();
    vi.stubGlobal('fetch', transport);
    const { request } = await import('../services/http');
    transport.mockResolvedValueOnce(json({ message: 'Poprawna odpowiedź! Pokój ukończony!', name: 'Usunięte konto' }, 200));
    expect(await (await request('/api/rooms/1/x', { method: 'POST' })).json()).toEqual({ message: 'Correct answer! Room completed!', name: 'Usunięte konto' });
    transport.mockResolvedValueOnce(json({ errors: { name: 'Usunięte konto' }, codes: ['Usunięte konto'], status: 400 }, 400));
    expect(await (await request('/api/rooms/1')).json()).toEqual({ errors: { name: 'Deleted account' }, codes: ['Usunięte konto'], status: 400 });
    transport.mockResolvedValueOnce(json([{ message: 'Usunięte konto' }], 200));
    expect(await (await request('/api/rooms', { method: 'POST' })).json()).toEqual([{ message: 'Usunięte konto' }]);
    transport.mockResolvedValueOnce(new Response('not json', { status: 500, headers: { 'Content-Type': 'application/json' } }));
    expect(await (await request('/api/rooms/2')).text()).toBe('not json');
  });

  it('translates limits and username problems from the API', async () => {
    const { serverText } = await import('./index');
    expect(serverText('Zbyt wiele żądań. Spróbuj ponownie za 12 s.')).toBe('Too many requests. Try again in 12 s.');
    expect(serverText('Ta nazwa jest zajęta')).not.toMatch(/[ąćęłńśźż]/);
  });

  it('shows a battle with a deleted opponent and dates in English', async () => {
    const [{ BattleRow }, { MemoryRouter }] = await Promise.all([import('../components/arena/history/BattleRow'), import('react-router-dom')]);
    const battle = { id: 3, result: 'WIN', opponentName: 'Usunięte konto', opponentAvatar: null, eloChange: 12, finishedAt: '2026-03-05T12:00:00Z' };
    render(<MemoryRouter basename="/en" initialEntries={['/en']}><ul><BattleRow battle={battle as never} now={new Date('2026-06-05T12:00:00Z')} /></ul></MemoryRouter>);
    const row = screen.getByRole('link');
    expect(row).toHaveAttribute('href', '/en/arena/history/3');
    expect(row).toHaveTextContent('against Deleted account');
    expect(row).toHaveTextContent('Mar');
  });

  it('keeps player names that match interface texts', async () => {
    const { t } = await import('./index');
    const { opponentLabel } = await import('../components/arena/history/battleHistory');
    expect(t('Skaner')).toBe('Scanner');
    expect(opponentLabel('Skaner')).toBe('Skaner');
    expect(opponentLabel('Usunięte konto')).toBe('Deleted account');
  });

  it('shows the description of a selected badge in English', async () => {
    const { default: ProfileBadges } = await import('../components/profile/ProfileBadges');
    const badge = { id: 1, name: 'Passa', description: 'Utrzymaj passę przez 3 dni', earned: false, earnedAt: null };
    render(<ProfileBadges badges={[badge as never]} />);
    expect(screen.getByText('Keep a streak for 3 days')).toBeInTheDocument();
  });

  it('shows site navigation in English', async () => {
    const clerk = await import('../test/clerk');
    clerk.setClerkSession(null);
    const [{ default: Navbar }, { default: Footer }, { AuthProvider }, { ThemeProvider }, { MemoryRouter }] = await Promise.all([
      import('../components/Navbar'), import('../components/Footer'), import('../context/AuthContext'), import('../context/ThemeContext'), import('react-router-dom'),
    ]);
    render(<ThemeProvider><MemoryRouter basename="/en" initialEntries={['/en/ranking']}><AuthProvider><Navbar /><Footer /></AuthProvider></MemoryRouter></ThemeProvider>);
    expect(screen.getByRole('link', { name: 'Sign in' })).toHaveAttribute('href', '/en/login');
    expect(within(screen.getByRole('contentinfo')).getByRole('link', { name: 'Polski' })).toHaveAttribute('href', '/ranking');
  });
});
