import { startLanguage } from './i18n';
import type { Language } from './i18n';

export async function load(language: Language) {
  if (language === 'en') {
    const { messages, serverMessages } = await import('./i18n/en');
    startLanguage('en', messages, serverMessages);
  }
  return import('./prerender');
}
