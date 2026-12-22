import { t } from '../../i18n';
import { Check } from 'lucide-react';

export function PremiumPerks({ bytes }: { bytes: string }) {
  return <ul className="premium-perks">
    <li><Check aria-hidden="true" />{t('Wszystkie rozdziały każdej ścieżki')}</li>
    <li><Check aria-hidden="true" />{t('Arena bez dziennego limitu')}</li>
    <li><Check aria-hidden="true" />{bytes}</li>
  </ul>;
}
