import { useSyncExternalStore } from 'react';
import { useAppReducedMotion } from '../context/ThemeContext';

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

const subscribe = (onChange: () => void) => {
  if (typeof window.matchMedia !== 'function') return () => undefined;
  const query = window.matchMedia(REDUCED_MOTION_QUERY);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
};
const systemReducedMotion = () => typeof window.matchMedia === 'function' && window.matchMedia(REDUCED_MOTION_QUERY).matches;

export const useSystemReducedMotion = () => useSyncExternalStore(subscribe, systemReducedMotion, () => false);

export function useReducedMotion() {
  const system = useSystemReducedMotion();
  const app = useAppReducedMotion();
  return system || app;
}
