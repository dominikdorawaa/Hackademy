import { locale } from '../i18n';
export function formatUntil(value: string) {
  return new Date(value).toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric' });
}
