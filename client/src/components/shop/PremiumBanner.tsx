import { t } from '../../i18n';
import { Link } from 'react-router-dom';
import { Check } from 'lucide-react';
import { useSubscription } from '../../hooks/useSubscription';
import { PremiumCrown } from '../PremiumCrown';
import { formatBytes, formatMoney } from '../../lib/bytes';
import { formatUntil } from '../../lib/premium';
import './PremiumBanner.css';

export function PremiumBanner() {
  const { subscription } = useSubscription();
  if (!subscription || subscription.staff) return null;
  const { plan } = subscription;
  const active = subscription.active && subscription.activeUntil;
  return <section className="premium-banner" aria-labelledby="premium-banner-title" data-active={active ? 'true' : undefined}>
    <PremiumCrown className="premium-banner-crown" />
    <div className="premium-banner-copy">
      <p className="premium-banner-kicker">{active ? t('Masz Premium do {until}', { until: formatUntil(subscription.activeUntil!) }) : t('Subskrypcja')}</p>
      <h2 id="premium-banner-title">{t('Hackademy Premium')}</h2>
      <ul className="premium-banner-perks">
        <li><Check aria-hidden="true" />{t('Wszystkie rozdziały ścieżek')}</li>
        <li><Check aria-hidden="true" />{t('Arena bez dziennego limitu')}</li>
        <li><Check aria-hidden="true" />{t('{coins} przy każdym zakupie', { coins: formatBytes(plan.coins) })}</li>
      </ul>
    </div>
    <div className="premium-banner-buy">
      <p className="premium-banner-price">{formatMoney(plan.priceMinor, plan.currency)}<span>{t('za {days} dni', { days: plan.days })}</span></p>
      <Link className="premium-banner-cta" to="/premium">{active ? t('Przedłuż Premium') : t('Kup Premium')}</Link>
    </div>
  </section>;
}
