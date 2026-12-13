import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { http, HttpResponse } from 'msw';
import { expect, it, vi } from 'vitest';
import API_URL from '../apiConfig';
import { server } from '../test/mocks/server';
import LandingRanking from './LandingRanking';

vi.mock('./arena/avatar/useAvatarAtlas', () => ({ useAvatarAtlas: () => null, useAvatarPortrait: () => 'blob:portrait' }));

const url = `${API_URL}/api/ranking/summary`;
const player = (username: string, points: number) => ({ username, points, elo: 500, rankPoints: 1, rankElo: 1, avatar: null });
const show = () => render(<MemoryRouter><LandingRanking /></MemoryRouter>);

it('shows real players by XP and leaves the missing places free', async () => {
  server.use(http.get(url, () => HttpResponse.json({ ranking: [player('ola', 300), player('marek', 900), player('nowy', 0)] })));
  show();
  expect(await screen.findByText('marek')).toBeInTheDocument();
  const places = screen.getAllByRole('listitem').map(item => item.textContent);
  expect(places[0]).toContain('#1marek');
  expect(places[1]).toContain('#2ola');
  expect(places[2]).toContain('#3Wolne miejsce');
  expect(screen.queryByText('nowy')).not.toBeInTheDocument();
  expect(screen.getByRole('link', { name: /Dołącz do rankingu/ })).toHaveAttribute('href', '/register');
});

it('says so when the ranking cannot be read', async () => {
  server.use(http.get(url, () => new HttpResponse(null, { status: 500 })));
  show();
  expect(await screen.findByText(/Ranking chwilowo się nie wczytuje/)).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'Top hakerzy' })).toBeInTheDocument();
});
