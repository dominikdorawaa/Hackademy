import { vi } from 'vitest';

export async function loadEnglish() {
  vi.resetModules();
  const [{ startLanguage }, { messages, serverMessages }] = await Promise.all([import('../i18n'), import('../i18n/en')]);
  startLanguage('en', messages, serverMessages);
}
