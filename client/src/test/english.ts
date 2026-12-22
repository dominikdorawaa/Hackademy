import { vi } from 'vitest';

/** Switches freshly loaded modules to English. Import the tested module after calling it. */
export async function loadEnglish() {
  vi.resetModules();
  const [{ startLanguage }, { messages, serverMessages }] = await Promise.all([import('../i18n'), import('../i18n/en')]);
  startLanguage('en', messages, serverMessages);
}
