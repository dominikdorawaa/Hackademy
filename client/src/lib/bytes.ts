import { locale, t } from '../i18n';
import type { ShopCategory, ShopState } from '../types/api';

const plural = new Intl.PluralRules(locale);
export const bytesNumber = new Intl.NumberFormat(locale);

export function bytesWord(amount: number) {
  const rule = plural.select(Math.abs(amount));
  return rule === 'one' ? t('Bajt') : rule === 'few' ? t('Bajty') : t('Bajtów');
}

export function formatBytes(amount: number) {
  return `${bytesNumber.format(amount)} ${bytesWord(amount)}`;
}

export function formatMoney(minor: number, currency: string) {
  return new Intl.NumberFormat(locale, { style: 'currency', currency }).format(minor / 100);
}

export function isLocked(shop: ShopState | null, category: ShopCategory, reference: string) {
  const item = paidItem(category, reference, shop);
  return item !== undefined && !item.owned;
}

export function paidItem(category: ShopCategory, reference: string, shop: ShopState | null) {
  return shop?.items.find(item => item.category === category && item.reference === reference) ?? PAID_REFERENCES[category].find(item => item.reference === reference);
}

const PAID_REFERENCES: Record<ShopCategory, { reference: string; owned: false; price: number }[]> = {
  DANCE: [{ reference: 'scuba', owned: false, price: 400 }, { reference: 'crab', owned: false, price: 500 }],
  OUTFIT: [{ reference: 'plaszcz', owned: false, price: 800 }],
  QUICK_CHAT: ['glhf', 'wp', 'nt', 'rip'].map(reference => ({ reference, owned: false, price: 150 })),
};
