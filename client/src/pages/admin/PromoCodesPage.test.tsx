import { setClerkSession } from '../../test/clerk';
import { Route } from 'react-router-dom';
import { configure, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { afterAll, beforeAll, beforeEach, expect, it } from 'vitest';
import API_URL from '../../apiConfig';
import { createToken } from '../../test/fixtures/auth';
import { currentUserHandler } from '../../test/mocks/handlers';
import { server } from '../../test/mocks/server';
import { renderWithAuth } from '../../test/renderWithAuth';
import type { PromoCode } from '../../types/api';
import adminRoutes from './adminRoutes';

const url = `${API_URL}/api/admin/promo-codes`;
const promo = (patch: Partial<PromoCode> = {}): PromoCode => ({
  id: 1, code: 'FREE', days: 30, maxUses: null, usedCount: 0, expiresOn: null, active: true, status: 'ACTIVE', createdAt: '2026-12-13T10:00:00', ...patch,
});
const serve = (...codes: PromoCode[]) => server.use(http.get(url, () => HttpResponse.json(codes)));
const mount = () => {
  renderWithAuth(<>{adminRoutes}<Route path="/" element={<div>start</div>} /></>, '/admin/promo-codes');
  return userEvent.setup();
};
const row = async (code: string) => within((await screen.findByRole('cell', { name: code })).closest('tr')!);

beforeAll(() => {
  configure({ asyncUtilTimeout: 3000 });
  window.matchMedia = ((query: string) => ({ matches: false, media: query, onchange: null, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, dispatchEvent: () => false })) as unknown as typeof window.matchMedia;
});
afterAll(() => configure({ asyncUtilTimeout: 1000 }));
beforeEach(() => {
  setClerkSession(createToken('ADMIN'));
  server.use(currentUserHandler('ADMIN'));
});

it('lists codes with their limits and keeps used codes from being deleted', async () => {
  serve(promo({ usedCount: 3 }), promo({ id: 2, code: 'ZIMA', days: 7, maxUses: 10, usedCount: 10, expiresOn: '2026-12-31', status: 'USED_UP' }), promo({ id: 3, code: 'STARY', status: 'EXPIRED' }));
  mount();
  const free = await row('FREE');
  expect(free.getByText('3 (bez limitu)')).toBeInTheDocument();
  expect(free.getByText('Bez terminu')).toBeInTheDocument();
  expect(free.getByText('Aktywny')).toBeInTheDocument();
  expect(free.getByRole('button', { name: 'Usuń FREE' })).toBeDisabled();
  const winter = await row('ZIMA');
  expect(winter.getByText('10 z 10')).toBeInTheDocument();
  expect(winter.getByText('31 gru 2026')).toBeInTheDocument();
  expect(winter.getByText('Wykorzystany')).toBeInTheDocument();
  expect((await row('STARY')).getByText('Po terminie')).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Kody promocyjne' })).toHaveAttribute('href', '/admin/promo-codes');
});

it('checks the form and creates a code', async () => {
  serve();
  let sent: unknown = null;
  let refuse = true;
  server.use(http.post(url, async ({ request }) => {
    if (refuse) return HttpResponse.json({ message: 'Taki kod już istnieje.' }, { status: 409 });
    sent = await request.json();
    return HttpResponse.json(promo({ id: 5, code: 'START-2027', days: 14, maxUses: 100 }), { status: 201 });
  }));
  const user = mount();
  expect(await screen.findByText('Brak kodów')).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Dodaj kod' }));
  const dialog = within(await screen.findByRole('dialog', { name: 'Nowy kod promocyjny' }));
  const submit = dialog.getByRole('button', { name: 'Dodaj kod' });
  await user.type(dialog.getByLabelText('Kod'), 'zniżka');
  await user.click(submit);
  expect(dialog.getByRole('alert')).toHaveTextContent('Kod może mieć od 3 do 32 znaków');
  await user.clear(dialog.getByLabelText('Kod'));
  await user.type(dialog.getByLabelText('Kod'), 'start-2027');
  await user.clear(dialog.getByLabelText('Dni Premium'));
  await user.type(dialog.getByLabelText('Dni Premium'), '400');
  await user.click(submit);
  expect(dialog.getByRole('alert')).toHaveTextContent('Podaj od 1 do 365 dni Premium.');
  await user.clear(dialog.getByLabelText('Dni Premium'));
  await user.type(dialog.getByLabelText('Dni Premium'), '14');
  await user.type(dialog.getByLabelText('Limit użyć'), '0');
  await user.click(submit);
  expect(dialog.getByRole('alert')).toHaveTextContent('Limit użyć musi być liczbą od 1');
  await user.clear(dialog.getByLabelText('Limit użyć'));
  await user.type(dialog.getByLabelText('Limit użyć'), '100');
  await user.click(submit);
  await waitFor(() => expect(dialog.getByRole('alert')).toHaveTextContent('Taki kod już istnieje.'));
  refuse = false;
  await user.click(submit);
  expect(await row('START-2027')).toBeTruthy();
  expect(sent).toEqual({ code: 'START-2027', days: 14, maxUses: 100, expiresOn: null });
  expect(screen.queryByRole('dialog')).toBeNull();
});

it('edits, disables and deletes a code', async () => {
  serve(promo({ code: 'ZIMA', days: 7, maxUses: 10, expiresOn: '2026-12-31' }));
  const sent: unknown[] = [];
  let deleted = false;
  server.use(
    http.put(`${url}/1`, async ({ request }) => {
      const body = await request.json() as Partial<PromoCode>;
      sent.push(body);
      return HttpResponse.json(promo({ code: 'ZIMA', ...body }));
    }),
    http.put(`${url}/1/active`, async ({ request }) => {
      sent.push(await request.json());
      return HttpResponse.json(promo({ code: 'ZIMA', active: false, status: 'DISABLED' }));
    }),
    http.delete(`${url}/1`, () => { deleted = true; return new HttpResponse(null, { status: 204 }); }),
  );
  const user = mount();
  await user.click((await row('ZIMA')).getByRole('button', { name: 'Edytuj ZIMA' }));
  const dialog = within(await screen.findByRole('dialog', { name: 'Edytuj kod ZIMA' }));
  expect(dialog.queryByLabelText('Kod')).toBeNull();
  expect(dialog.getByLabelText('Ważny do')).toHaveValue('2026-12-31');
  await user.clear(dialog.getByLabelText('Limit użyć'));
  await user.click(dialog.getByRole('button', { name: 'Zapisz zmiany' }));
  expect(await screen.findByText('0 (bez limitu)')).toBeInTheDocument();
  await user.click(screen.getByRole('switch', { name: 'Kod ZIMA włączony' }));
  expect(await screen.findByText('Wyłączony')).toBeInTheDocument();
  expect(sent).toEqual([
    { days: 7, maxUses: null, expiresOn: '2026-12-31' },
    { active: false },
  ]);
  await user.click(screen.getByRole('button', { name: 'Usuń ZIMA' }));
  await user.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Usuń kod' }));
  expect(await screen.findByText('Brak kodów')).toBeInTheDocument();
  expect(deleted).toBe(true);
});

it.each([
  ['Limit użyć', 'Limit użyć musi być liczbą od 1'],
  ['Ważny do', 'Podaj pełną datę albo wyczyść pole'],
])('does not save an unreadable value in "%s" as no limit', async (label, message) => {
  serve(promo({ maxUses: 10, expiresOn: '2026-12-31' }));
  let saves = 0;
  server.use(http.put(`${url}/1`, () => { saves += 1; return HttpResponse.json(promo()); }));
  const user = mount();
  await user.click(await screen.findByRole('button', { name: 'Edytuj FREE' }));
  const dialog = within(await screen.findByRole('dialog', { name: 'Edytuj kod FREE' }));
  const input = dialog.getByLabelText(label);
  await user.clear(input);
  Object.defineProperty(input, 'validity', { value: { badInput: true } });
  await user.click(dialog.getByRole('button', { name: 'Zapisz zmiany' }));
  expect(dialog.getByRole('alert')).toHaveTextContent(message);
  expect(saves).toBe(0);
});

it('keeps the code as it was when a change fails', async () => {
  serve(promo());
  server.use(http.put(`${url}/1/active`, () => HttpResponse.json({ message: 'Nie znaleziono kodu.' }, { status: 404 })));
  const user = mount();
  await user.click(await screen.findByRole('switch', { name: 'Kod FREE włączony' }));
  expect(await screen.findByText('Nie znaleziono kodu.')).toBeInTheDocument();
  expect(screen.getByRole('switch', { name: 'Kod FREE włączony' })).toBeChecked();
});

it('shows the error when codes cannot be loaded', async () => {
  server.use(http.get(url, () => HttpResponse.json({ message: 'Baza niedostępna' }, { status: 503 })));
  mount();
  expect(await screen.findByText('Baza niedostępna')).toBeInTheDocument();
  expect(screen.queryByText('Brak kodów')).toBeNull();
});

it('keeps experts out', async () => {
  setClerkSession(createToken('EXPERT'));
  server.use(currentUserHandler('EXPERT'), http.get(`${API_URL}/api/admin/paths`, () => HttpResponse.json({ items: [], page: 0, size: 50, hasNext: false })));
  mount();
  expect(await screen.findByRole('link', { name: 'Ścieżki' })).toBeInTheDocument();
  expect(screen.queryByRole('link', { name: 'Kody promocyjne' })).toBeNull();
});
