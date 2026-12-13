import { setClerkSession } from '../test/clerk';
import { fireEvent, render, screen } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, expect, it } from 'vitest';
import API_URL from '../apiConfig';
import { AuthProvider } from '../context/AuthContext';
import { createToken, createUser } from '../test/fixtures/auth';
import { createSubscription } from '../test/fixtures/subscription';
import { currentUserUrl } from '../test/mocks/handlers';
import { server } from '../test/mocks/server';
import type { SubscriptionState } from '../types/api';
import PremiumPage from './PremiumPage';
import { formatUntil } from '../lib/premium';

const url = `${API_URL}/api/subscription`;
const mount = () => render(<MemoryRouter><AuthProvider><PremiumPage /></AuthProvider></MemoryRouter>);
const serve = (state: SubscriptionState) => server.use(http.get(url, () => HttpResponse.json(state)));

beforeEach(() => {
  setClerkSession(createToken());
  server.use(http.get(currentUserUrl, () => HttpResponse.json(createUser())));
});

it('compares plans and leads to the checkout', async () => {
  serve(createSubscription({ arena: { dailyLimit: 5, playedToday: 2, remaining: 3 } }));
  mount();

  expect(await screen.findByRole('link', { name: 'Kup Premium' })).toHaveAttribute('href', '/premium/checkout');
  expect(screen.getByRole('link', { name: 'Mam kod promocyjny' })).toHaveAttribute('href', '/premium/checkout');
  expect(screen.getByText('Tryb testowy: żadne pieniądze nie zostaną pobrane.')).toBeInTheDocument();
  const plans = screen.getByRole('list', { name: 'Porównanie planów' });
  expect(plans).toHaveTextContent('Pierwszy rozdział każdej ścieżki');
  expect(plans).toHaveTextContent('Wszystkie rozdziały każdej ścieżki');
  expect(plans).toHaveTextContent('1000 Bajtów do Sklepu przy każdym zakupie');
});

it('offers an extension to a subscriber', async () => {
  serve(createSubscription({ active: true, activeUntil: '2026-12-17T10:00:00' }));
  mount();
  expect(await screen.findByText(`Premium aktywne do ${formatUntil('2026-12-17T10:00:00')}.`)).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Przedłuż o 30 dni' })).toHaveAttribute('href', '/premium/checkout');
});

it('lets staff only try the test purchase', async () => {
  serve(createSubscription({ staff: true, arena: { dailyLimit: 5, playedToday: 0, remaining: null } }));
  mount();
  expect(await screen.findByText('Jako członek zespołu masz pełny dostęp bez subskrypcji.')).toBeInTheDocument();
  expect(screen.queryByRole('link', { name: 'Kup Premium' })).toBeNull();
  expect(screen.getByRole('link', { name: 'Przetestuj zakup' })).toHaveAttribute('href', '/premium/checkout');
});

it('keeps the purchase closed until payments are connected', async () => {
  serve(createSubscription({ payments: 'off' }));
  mount();
  expect(await screen.findByText('Płatności uruchomimy wkrótce.')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Kup Premium' })).toBeDisabled();
  expect(screen.getByRole('link', { name: 'Mam kod promocyjny' })).toBeInTheDocument();
});

it('lets the player retry after a failed load', async () => {
  let attempts = 0;
  server.use(http.get(url, () => {
    attempts += 1;
    return attempts === 1 ? new HttpResponse(null, { status: 500 }) : HttpResponse.json(createSubscription());
  }));
  mount();
  fireEvent.click(await screen.findByRole('button', { name: 'Spróbuj ponownie' }));
  expect(await screen.findByRole('link', { name: 'Kup Premium' })).toBeInTheDocument();
});
