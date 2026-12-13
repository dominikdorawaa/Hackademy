import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, it, vi } from 'vitest';
import { ThemeProvider } from '../context/ThemeContext';
import Footer from './Footer';

const show = (path = '/') => render(<ThemeProvider><MemoryRouter initialEntries={[path]}><Footer /></MemoryRouter></ThemeProvider>);

afterEach(() => {
  localStorage.removeItem('app-reduced-motion');
  delete document.documentElement.dataset.reducedMotion;
});

it('links to the terms and the privacy policy', () => {
  show();
  expect(screen.getByRole('link', { name: 'Regulamin' })).toHaveAttribute('href', '/terms');
  expect(screen.getByRole('link', { name: 'Prywatność' })).toHaveAttribute('href', '/privacy');
});

it('lets guests stop and restart the landing animations', async () => {
  const user = userEvent.setup();
  show();
  await user.click(screen.getByRole('button', { name: 'Zatrzymaj animacje' }));
  expect(document.documentElement).toHaveAttribute('data-reduced-motion', 'true');
  await user.click(screen.getByRole('button', { name: 'Włącz animacje' }));
  expect(document.documentElement).toHaveAttribute('data-reduced-motion', 'false');
});

it('keeps the motion switch on the landing page only', () => {
  show('/terms');
  expect(screen.queryByRole('button')).not.toBeInTheDocument();
});

it('hides the switch when the system already stops motion', () => {
  localStorage.setItem('app-reduced-motion', 'true');
  vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener: () => undefined, removeEventListener: () => undefined }));
  show();
  expect(screen.queryByRole('button')).not.toBeInTheDocument();
  vi.unstubAllGlobals();
});
