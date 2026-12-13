import { useCallback, useEffect, useState } from 'react';
import type { RefObject } from 'react';
import { useReducedMotion } from '../hooks/useReducedMotion';

export const REST_MS = 8000;

export function useVisible(ref: RefObject<HTMLElement | null>) {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (!ref.current) return;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: 0.25 });
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [ref]);
  return visible;
}

export function useSteps(durations: number[], ref: RefObject<HTMLElement | null>, stillAt: number) {
  const still = useReducedMotion();
  const visible = useVisible(ref);
  const [state, setState] = useState<{ step: number; rest: number | null }>({ step: 0, rest: null });
  useEffect(() => {
    if (still || !visible) return;
    const { step, rest } = state;
    const timer = setTimeout(() => setState({ step: (step + 1) % durations.length, rest: step === rest ? null : rest }), step === rest ? REST_MS : durations[step]);
    return () => clearTimeout(timer);
  }, [still, visible, state, durations]);
  const go = useCallback((step: number, rest = step) => setState({ step, rest }), []);
  return { step: still ? state.rest ?? stillAt : state.step, picked: state.rest !== null, still, go };
}
