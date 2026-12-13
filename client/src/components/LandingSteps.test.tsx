import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { REST_MS } from './landingMotion';
import LandingSteps, { ACTS, BADGES, BEATS, FLAG } from './LandingSteps';

vi.mock('./arena/avatar/useAvatarAtlas', () => ({ useAvatarAtlas: () => ({ atlas: 'blob:atlas', front: null }), useAvatarPortrait: () => 'blob:portrait' }));

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal('IntersectionObserver', class {
    constructor(private notify: (entries: { isIntersecting: boolean }[]) => void) {}
    observe() { this.notify([{ isIntersecting: true }]); }
    disconnect() {}
  });
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); delete document.documentElement.dataset.reducedMotion; });

const button = (index: number) => screen.getByRole('button', { name: new RegExp(`^${ACTS[index].title}`) });
const earned = () => document.querySelectorAll('.landing-steps-badges [data-earned]');
const gain = () => document.querySelector('.landing-steps-player > b')?.textContent;
const pass = (ms: number) => act(() => { vi.advanceTimersByTime(ms); });

it('takes one player through the three steps and starts over', () => {
  render(<LandingSteps />);
  for (const beat of BEATS) {
    expect(button(beat.act)).toHaveAttribute('aria-pressed', 'true');
    expect(document.querySelectorAll('.landing-steps-player .landing-steps-figure:not([hidden])')).toHaveLength(1);
    expect(gain()).toBe(beat.gain);
    pass(beat.ms);
  }
  expect(button(0)).toHaveAttribute('aria-pressed', 'true');
});

it('pays XP only for an accepted flag', () => {
  render(<LandingSteps />);
  fireEvent.click(button(1));
  pass(BEATS[4].ms);
  expect(screen.getByText('Wpisz flagę')).toBeInTheDocument();
  expect(screen.getByText(FLAG)).toBeInTheDocument();
  expect(gain()).toBeUndefined();
  pass(BEATS[5].ms);
  expect(screen.getByText('Flaga przyjęta')).toBeInTheDocument();
  expect(gain()).toBe('+50 XP');
});

it('unlocks the badges one by one and reaches level 2 with 100 XP', () => {
  render(<LandingSteps />);
  fireEvent.click(button(2));
  for (const beat of BEATS.filter(item => item.act === 2)) {
    expect(earned()).toHaveLength(beat.badges ?? 0);
    if (beat.badges) expect(screen.getByText(BADGES[beat.badges - 1].name)).toBeInTheDocument();
    if (beat.badges !== BADGES.length) pass(beat.ms);
  }
  expect(screen.getByText('Poziom 2')).toBeInTheDocument();
});

it('rests on the picked step and then carries on by itself', () => {
  render(<LandingSteps />);
  fireEvent.click(button(2));
  for (const beat of BEATS.filter(item => item.act === 2).slice(0, -1)) pass(beat.ms);
  pass(REST_MS - 10);
  expect(button(2)).toHaveAttribute('aria-pressed', 'true');
  expect(earned()).toHaveLength(BADGES.length);
  pass(10);
  expect(button(0)).toHaveAttribute('aria-pressed', 'true');
  pass(BEATS[0].ms + 10);
  expect(document.querySelector('.landing-steps-player')).not.toHaveAttribute('data-back');
});

it('keeps every step readable and clickable without motion', () => {
  document.documentElement.dataset.reducedMotion = 'true';
  render(<LandingSteps />);
  pass(30_000);
  expect(screen.getAllByRole('listitem').map(item => item.textContent)).toEqual(ACTS.map(({ title, text }) => title + text));
  fireEvent.click(button(1));
  expect(screen.getByText('Flaga przyjęta')).toBeInTheDocument();
});
