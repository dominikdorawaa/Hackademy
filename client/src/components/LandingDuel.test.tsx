import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { ThemeProvider, useTheme } from '../context/ThemeContext';
import LandingDuel, { DUEL_ROUNDS, PHASE_MS } from './LandingDuel';

vi.mock('./arena/avatar/useAvatarAtlas', () => ({ useAvatarAtlas: () => ({ atlas: 'blob:atlas', front: null }), useAvatarPortrait: () => 'blob:portrait' }));

const ROUND_MS = PHASE_MS.question + PHASE_MS.blow + PHASE_MS.landed;
const pass = (ms: number) => { for (let left = ms; left > 0; left -= 10) act(() => { vi.advanceTimersByTime(10); }); };
function StopMotion() {
  const { setReducedMotion } = useTheme();
  return <button type="button" onClick={() => setReducedMotion(true)}>Stop</button>;
}
const fighter = (name: string) => screen.getByRole('img', { name, hidden: true });

function mockSystemMotion(reduce: boolean) {
  const listeners = new Set<() => void>();
  const query = { matches: reduce, addEventListener: (_: string, listener: () => void) => listeners.add(listener), removeEventListener: (_: string, listener: () => void) => listeners.delete(listener) };
  vi.stubGlobal('matchMedia', vi.fn(() => query));
  return (next: boolean) => { query.matches = next; listeners.forEach(listener => listener()); };
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal('IntersectionObserver', class {
    constructor(private notify: (entries: { isIntersecting: boolean }[]) => void) {}
    observe() { this.notify([{ isIntersecting: true }]); }
    disconnect() {}
  });
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  localStorage.removeItem('app-reduced-motion');
  delete document.documentElement.dataset.reducedMotion;
});

it('takes HP from both players when both answers land', () => {
  render(<LandingDuel />);
  expect(screen.getByText(DUEL_ROUNDS[0].question)).toBeInTheDocument();
  expect(document.querySelector('[data-verdict]')).toBeNull();
  pass(PHASE_MS.question);
  const answer = screen.getByText(DUEL_ROUNDS[0].answers[DUEL_ROUNDS[0].correct]).closest('li');
  expect(answer).toHaveAttribute('data-verdict', 'correct');
  expect(answer?.querySelectorAll('.landing-duel-portrait')).toHaveLength(2);
  expect(document.querySelectorAll('.landing-duel-shot')).toHaveLength(2);
  expect(screen.getAllByText('100 HP')).toHaveLength(2);
  pass(PHASE_MS.blow);
  expect(screen.getByText(`${100 - DUEL_ROUNDS[0].damage.me} HP`)).toBeInTheDocument();
  expect(screen.getByText(`${100 - DUEL_ROUNDS[0].damage.rival} HP`)).toBeInTheDocument();
});

it('shows who picked the wrong answer', () => {
  render(<LandingDuel />);
  pass(ROUND_MS + PHASE_MS.question);
  const wrong = screen.getByText(DUEL_ROUNDS[1].answers[DUEL_ROUNDS[1].picks.rival]).closest('li');
  expect(wrong).toHaveAttribute('data-verdict', 'wrong');
  expect(wrong?.querySelector('.landing-duel-portrait.is-rival')).toBeInTheDocument();
  expect(wrong?.querySelector('.landing-duel-portrait.is-me')).toBeNull();
});

it('ends in a knockout, lets Bit haul the loser out and starts over', () => {
  render(<LandingDuel />);
  pass(ROUND_MS * DUEL_ROUNDS.length);
  expect(screen.getByText(/Nokaut/)).toBeInTheDocument();
  expect(screen.getByText('0 HP')).toBeInTheDocument();
  expect(document.querySelector('.landing-duel-bit')).toBeInTheDocument();
  pass(PHASE_MS.arrive);
  expect(document.querySelector('.landing-duel-rival')).toHaveAttribute('data-phase', 'drag');
  pass(PHASE_MS.drag);
  expect(screen.getByText('Następny rywal')).toBeInTheDocument();
  expect(screen.getAllByText('100 HP')).toHaveLength(2);
  pass(PHASE_MS.enter);
  expect(screen.getByText(DUEL_ROUNDS[0].question)).toBeInTheDocument();
  expect(document.querySelector('.landing-duel-bit')).toBeNull();
});

it('keeps the decorative duel away from screen readers', () => {
  render(<LandingDuel />);
  expect(document.querySelector('.landing-duel')).toHaveAttribute('aria-hidden', 'true');
  expect(screen.queryAllByRole('img')).toHaveLength(0);
});

it('stops the duel when the system asks for reduced motion mid view', () => {
  const setReduce = mockSystemMotion(false);
  render(<LandingDuel />);
  pass(PHASE_MS.question + 300);
  act(() => setReduce(true));
  const resting = document.querySelector('.landing-duel')?.innerHTML;
  expect(screen.getByText(DUEL_ROUNDS[1].answers[DUEL_ROUNDS[1].correct]).closest('li')).toHaveAttribute('data-verdict', 'correct');
  expect(document.querySelector('.landing-duel-shot')).toHaveAttribute('data-still');
  pass(ROUND_MS);
  expect(document.querySelector('.landing-duel')?.innerHTML).toBe(resting);
});

it('stops the duel when the app motion setting changes', () => {
  mockSystemMotion(false);
  render(<ThemeProvider><LandingDuel /><StopMotion /></ThemeProvider>);
  pass(PHASE_MS.question + 300);
  fireEvent.click(screen.getByRole('button', { name: 'Stop' }));
  expect(fighter('Twój awatar')).toHaveAttribute('data-frame', '14');
  expect(screen.getByText(DUEL_ROUNDS[1].question)).toBeInTheDocument();
});
