import { setClerkSession } from '../test/clerk';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, expect, it } from 'vitest';
import API_URL from '../apiConfig';
import Toaster from '../components/common/Toaster';
import { AuthProvider } from '../context/AuthContext';
import { ShopProvider } from '../context/ShopContext';
import { formatUntil } from '../lib/premium';
import { createToken, createUser } from '../test/fixtures/auth';
import { createShop } from '../test/fixtures/shop';
import { createSubscription } from '../test/fixtures/subscription';
import { currentUserUrl } from '../test/mocks/handlers';
import { server } from '../test/mocks/server';
import { findToast } from '../test/toasts';
import type { SubscriptionState } from '../types/api';
import PremiumCheckoutPage from './PremiumCheckoutPage';

const url = `${API_URL}/api/subscription`;
const until = '2027-01-12T10:00:00';
const active = createSubscription({ active: true, activeUntil: until, arena: { dailyLimit: 5, playedToday: 0, remaining: null } });
const order = { id: 7, planId: 'monthly', days: 30, coins: 1000, priceMinor: 2999, currency: 'PLN', status: 'PENDING', redirectUrl: null, test: true };
const serve = (state: SubscriptionState) => server.use(http.get(url, () => HttpResponse.json(state)));
const mount = () => {
  render(<MemoryRouter><AuthProvider><ShopProvider><PremiumCheckoutPage /><Toaster /></ShopProvider></AuthProvider></MemoryRouter>);
  return userEvent.setup();
};
const payButton = () => screen.findByRole('button', { name: /^Zapłać testowo 29,99/ });

let shopLoads = 0;
let calls: string[] = [];

beforeEach(() => {
  shopLoads = 0;
  calls = [];
  setClerkSession(createToken());
  server.use(
    http.get(currentUserUrl, () => HttpResponse.json(createUser())),
    http.get(`${API_URL}/api/shop`, () => { shopLoads += 1; return HttpResponse.json(createShop([], 0)); }),
    http.post(`${url}/orders`, () => { calls.push('order'); return HttpResponse.json(order, { status: 201 }); }),
    http.post(`${url}/orders/:id/test-payment`, ({ params }) => { calls.push(`pay:${params.id}`); return HttpResponse.json(active); }),
    http.post(`${url}/orders/:id/cancel`, ({ params }) => { calls.push(`cancel:${params.id}`); return new HttpResponse(null, { status: 204 }); }),
  );
});

it('simulates the purchase and confirms Premium with the Bytes', async () => {
  serve(createSubscription());
  const user = mount();
  await user.click(await payButton());
  const success = await screen.findByText(new RegExp(`Korzystasz z Premium do ${formatUntil(until)}`));
  expect(success).toHaveTextContent('Na Twoje konto trafiło 1000 Bajtów.');
  expect(screen.getByRole('heading', { name: 'Premium aktywne' })).toHaveFocus();
  expect(screen.getByRole('link', { name: 'Przejdź do nauki' })).toHaveAttribute('href', '/learn');
  expect(calls).toEqual(['order', 'pay:7']);
  await waitFor(() => expect(shopLoads).toBeGreaterThan(1));
});

it('retries the same order after a failed payment and lets the player cancel it', async () => {
  serve(createSubscription());
  server.use(http.post(`${url}/orders/:id/test-payment`, ({ params }) => { calls.push(`pay:${params.id}`); return new HttpResponse(null, { status: 500 }); }));
  const user = mount();
  await user.click(await payButton());
  await findToast('Płatność się nie udała. Spróbuj ponownie albo anuluj zamówienie.', 'assertive');
  await user.click(await payButton());
  await waitFor(() => expect(calls).toEqual(['order', 'pay:7', 'pay:7']));
  await user.click(await screen.findByRole('button', { name: 'Anuluj zamówienie' }));
  await waitFor(() => expect(calls.at(-1)).toBe('cancel:7'));
  expect(screen.queryByRole('button', { name: 'Anuluj zamówienie' })).toBeNull();
});

it('drops an order that no longer waits for payment', async () => {
  serve(createSubscription());
  server.use(http.post(`${url}/orders/:id/test-payment`, () => HttpResponse.json({ message: 'To zamówienie nie czeka już na płatność.' }, { status: 409 })));
  const user = mount();
  await user.click(await payButton());
  await findToast('To zamówienie nie czeka już na płatność.', 'assertive');
  expect(screen.queryByRole('button', { name: 'Anuluj zamówienie' })).toBeNull();
});

it('reports a refused order and a lost connection', async () => {
  serve(createSubscription());
  server.use(http.post(`${url}/orders`, () => HttpResponse.json({ message: 'Subskrypcję będzie można kupić wkrótce.' }, { status: 503 })));
  const user = mount();
  await user.click(await payButton());
  await findToast('Subskrypcję będzie można kupić wkrótce.', 'assertive');
  server.use(http.post(`${url}/orders`, () => HttpResponse.error()));
  await user.click(await payButton());
  await findToast('Nie udało się połączyć z serwerem.', 'assertive');
});

it('activates Premium with a promo code even when payments are off', async () => {
  serve(createSubscription({ payments: 'off' }));
  let sent: unknown = null;
  server.use(http.post(`${url}/promo-codes`, async ({ request }) => { sent = await request.json(); return HttpResponse.json({ ...active, payments: 'off' }); }));
  const user = mount();
  expect(await screen.findByRole('button', { name: /^Zapłać 29,99/ })).toBeDisabled();
  await user.type(screen.getByLabelText('Wpisz kod'), ' free {Enter}');
  const success = await screen.findByText(new RegExp(`Korzystasz z Premium do ${formatUntil(until)}`));
  expect(success).not.toHaveTextContent('Bajtów');
  expect(sent).toEqual({ code: 'free' });
});

it('explains why a code was refused next to the field', async () => {
  serve(createSubscription({ active: true, activeUntil: until }));
  server.use(http.post(`${url}/promo-codes`, () => HttpResponse.json({ message: 'Ten kod stracił już ważność.' }, { status: 409 })));
  const user = mount();
  expect(await screen.findByText(/Kolejne dni doliczymy po tej dacie/)).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Aktywuj kod' }));
  expect(screen.getByRole('alert')).toHaveTextContent('Wpisz kod.');
  const input = screen.getByLabelText('Wpisz kod');
  await user.type(input, 'STARY');
  expect(screen.queryByRole('alert')).toBeNull();
  await user.click(screen.getByRole('button', { name: 'Aktywuj kod' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Ten kod stracił już ważność.');
  expect(input).toHaveAccessibleDescription('Ten kod stracił już ważność.');
  expect(input).toHaveValue('STARY');
  server.use(http.post(`${url}/promo-codes`, () => HttpResponse.error()));
  await user.click(screen.getByRole('button', { name: 'Aktywuj kod' }));
  await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('Nie udało się połączyć z serwerem.'));
});

it('shows Premium granted by a code or payment whose response was lost', async () => {
  let granted = false;
  server.use(
    http.get(url, () => HttpResponse.json(granted ? active : createSubscription())),
    http.post(`${url}/promo-codes`, () => { granted = true; return HttpResponse.error(); }),
    http.post(`${url}/orders/:id/test-payment`, () => { granted = true; return HttpResponse.error(); }),
  );
  const user = mount();
  await user.type(await screen.findByLabelText('Wpisz kod'), 'FREE{Enter}');
  expect(await screen.findByText(new RegExp(`Premium masz do ${formatUntil(until)}`))).toBeInTheDocument();
  expect(screen.getByRole('alert')).toHaveTextContent('Nie udało się połączyć z serwerem.');
  const loads = shopLoads;
  await user.click(await payButton());
  await waitFor(() => expect(shopLoads).toBeGreaterThan(loads));
});

it('refreshes the state when an order can no longer be cancelled', async () => {
  serve(createSubscription());
  server.use(
    http.post(`${url}/orders/:id/test-payment`, () => new HttpResponse(null, { status: 500 })),
    http.post(`${url}/orders/:id/cancel`, () => { serve(active); return HttpResponse.json({ message: 'Nie znaleziono zamówienia.' }, { status: 404 }); }),
  );
  const user = mount();
  await user.click(await payButton());
  await user.click(await screen.findByRole('button', { name: 'Anuluj zamówienie' }));
  await findToast('Nie znaleziono zamówienia.', 'assertive');
  expect(await screen.findByText(new RegExp(`Premium masz do ${formatUntil(until)}`))).toBeInTheDocument();
});

it('lets the player retry after a failed load', async () => {
  let attempts = 0;
  server.use(http.get(url, () => {
    attempts += 1;
    return attempts === 1 ? new HttpResponse(null, { status: 500 }) : HttpResponse.json(createSubscription());
  }));
  const user = mount();
  await user.click(await screen.findByRole('button', { name: 'Spróbuj ponownie' }));
  expect(await payButton()).toBeInTheDocument();
});
