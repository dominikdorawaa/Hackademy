import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import LandingBit, { BIT_LINES, LINE_MS } from './LandingBit';

const motion = vi.hoisted(() => ({ reduced: false }));
vi.mock('../hooks/useReducedMotion', () => ({ useReducedMotion: () => motion.reduced }));

const spriteOf = () => document.querySelector<HTMLElement>('.landing-bit .pixel-sprite')?.style.getPropertyValue('--sprite');
const pass = (ms: number) => act(() => { vi.advanceTimersByTime(ms); });

beforeEach(() => {
  motion.reduced = false;
  vi.useFakeTimers();
  vi.stubGlobal('IntersectionObserver', class {
    constructor(private notify: (entries: { isIntersecting: boolean }[]) => void) {}
    observe() { this.notify([{ isIntersecting: true }]); }
    disconnect() {}
  });
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

it('lets Bit act out each line and start over', () => {
  render(<LandingBit />);
  for (const { text, sprite } of BIT_LINES) {
    expect(screen.getByText(text)).toBeInTheDocument();
    expect(spriteOf()).toContain(sprite.src);
    pass(LINE_MS);
  }
  expect(screen.getByText(BIT_LINES[0].text)).toBeInTheDocument();
});

it('keeps one line when motion is reduced', () => {
  motion.reduced = true;
  render(<LandingBit />);
  pass(LINE_MS * 2);
  expect(screen.getByText(BIT_LINES[0].text)).toBeInTheDocument();
});
