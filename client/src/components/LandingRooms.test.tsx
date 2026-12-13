import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { REST_MS } from './landingMotion';
import LandingRooms, { ROOMS, TRAIL, TRAIL_MS } from './LandingRooms';

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal('IntersectionObserver', class {
    constructor(private notify: (entries: { isIntersecting: boolean }[]) => void) {}
    observe() { this.notify([{ isIntersecting: true }]); }
    disconnect() {}
  });
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

const title = () => screen.getByRole('heading', { level: 3 }).textContent;
const show = () => render(<MemoryRouter><LandingRooms /></MemoryRouter>);

it('has one trail point for every room', () => expect(TRAIL).toHaveLength(ROOMS.length));

it('climbs room by room and starts over after the summit', () => {
  render(<MemoryRouter><LandingRooms /></MemoryRouter>);
  ROOMS.forEach((room, index) => {
    expect(screen.getByRole('heading', { level: 3 })).toHaveTextContent(room.title);
    expect(document.querySelectorAll('.landing-trail-dot[data-state="done"]')).toHaveLength(index);
    act(() => { vi.advanceTimersByTime(TRAIL_MS[index]); });
  });
  expect(screen.getByRole('heading', { level: 3 })).toHaveTextContent(ROOMS[0].title);
});

it('rests on a clicked room and then climbs on from there', () => {
  show();
  fireEvent.click(screen.getByRole('button', { name: `Pokój 7: ${ROOMS[6].title}` }));
  expect(title()).toBe(ROOMS[6].title);
  act(() => { vi.advanceTimersByTime(REST_MS - 10); });
  expect(title()).toBe(ROOMS[6].title);
  act(() => { vi.advanceTimersByTime(10); });
  expect(title()).toBe(ROOMS[7].title);
});

it('steps with the arrows and stops them at both ends', () => {
  show();
  const previous = screen.getByRole('button', { name: 'Poprzedni pokój' });
  expect(previous).toHaveAttribute('aria-disabled', 'true');
  fireEvent.click(previous);
  expect(title()).toBe(ROOMS[0].title);
  fireEvent.click(screen.getByRole('button', { name: 'Następny pokój' }));
  expect(title()).toBe(ROOMS[1].title);
  fireEvent.click(screen.getByRole('button', { name: `Pokój 12: ${ROOMS[11].title}` }));
  const next = screen.getByRole('button', { name: 'Następny pokój' });
  next.focus();
  fireEvent.click(next);
  expect(title()).toBe(ROOMS[11].title);
  expect(next).toHaveAttribute('aria-disabled', 'true');
  expect(next).toHaveFocus();
});

it('turns Bit around when he heads back from the summit', () => {
  show();
  fireEvent.click(screen.getByRole('button', { name: `Pokój 12: ${ROOMS[11].title}` }));
  act(() => { vi.advanceTimersByTime(REST_MS); });
  expect(title()).toBe(ROOMS[0].title);
  expect(document.querySelector('.landing-trail-climber')).toHaveAttribute('data-back');
});
