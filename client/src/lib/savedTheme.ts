export type ThemePreference = 'dark' | 'light';

export function savedTheme(): ThemePreference {
  try {
    const saved = localStorage.getItem('app-theme');
    if (saved === 'system') return window.matchMedia?.('(prefers-color-scheme: dark)').matches === false ? 'light' : 'dark';
    return saved === 'light' ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
}

export function savedReducedMotion() {
  try { return localStorage.getItem('app-reduced-motion') === 'true'; } catch { return false; }
}
