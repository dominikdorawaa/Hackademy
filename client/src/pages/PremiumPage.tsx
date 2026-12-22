import { t } from '../i18n';
import { useId } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Check, Crown } from 'lucide-react';
import { PremiumPerks } from '../components/shop/PremiumPerks';
import { useSubscription } from '../hooks/useSubscription';
import { formatBytes, formatMoney } from '../lib/bytes';
import { formatUntil } from '../lib/premium';
import type { SubscriptionState } from '../types/api';
import '../components/room/room.css';
import './ShopPage.css';
import './PremiumPage.css';

function StatusLine({ subscription }: { subscription: SubscriptionState }) {
  if (subscription.staff) return <p className="premium-status is-active"><Crown aria-hidden="true" />{t('Jako członek zespołu masz pełny dostęp bez subskrypcji.')}</p>;
  if (subscription.active && subscription.activeUntil) {
    return <p className="premium-status is-active"><Crown aria-hidden="true" />{t('Premium aktywne do {activeUntil}.', { activeUntil: formatUntil(subscription.activeUntil) })}</p>;
  }
  return null;
}

export default function PremiumPage() {
  const { subscription, status, refresh } = useSubscription();
  const id = useId();
  const plan = subscription?.plan;
  const limit = subscription?.arena.dailyLimit ?? 5;
  const buyLabel = subscription?.staff ? t('Przetestuj zakup') : subscription?.active ? t('Przedłuż o {days} dni', { days: plan?.days }) : t('Kup Premium');

  return <div className="room-tokens shop-page premium-page">
    <section className="shop-hero is-compact" aria-labelledby={`${id}-title`}>
      <div className="shop-hero-inner">
        <div>
          <Link className="shop-back" to="/shop"><ArrowLeft size={16} aria-hidden="true" />{t('Wróć do Sklepu')}</Link>
          <h1 id={`${id}-title`}>Premium</h1>
          <p>{t('Wszystkie rozdziały ścieżek, Arena bez limitu i Bajty do Sklepu przy każdym zakupie.')}</p>
        </div>
      </div>
    </section>

    <div className="shop-shell">
      {status === 'error' && !subscription && <p className="shop-message is-error" role="alert">
        {t('Nie udało się wczytać subskrypcji.')} <button type="button" className="shop-link" onClick={refresh}>{t('Spróbuj ponownie')}</button>
      </p>}
      {!subscription ? status !== 'error' && <p className="shop-empty">{t('Wczytuję subskrypcję…')}</p> : <>
        <StatusLine subscription={subscription} />
        {subscription.payments === 'off' && <p className="shop-note">{t('Płatności uruchomimy wkrótce.')}</p>}
        {subscription.payments === 'test' && <p className="shop-note">{t('Tryb testowy: żadne pieniądze nie zostaną pobrane.')}</p>}
        <ul className="premium-plans" aria-label={t('Porównanie planów')}>
          <li className="premium-plan">
            <h2>{t('Darmowy')}</h2>
            <p className="premium-price">{t('0 zł')}</p>
            <ul className="premium-perks">
              <li><Check aria-hidden="true" />{t('Pierwszy rozdział każdej ścieżki')}</li>
              <li><Check aria-hidden="true" />{t('{limit} walk na Arenie dziennie', { limit })}</li>
            </ul>
          </li>
          {plan && <li className="premium-plan is-featured">
            <h2><Crown aria-hidden="true" />Premium</h2>
            <p className="premium-price">{formatMoney(plan.priceMinor, plan.currency)} <span>{t('za {days} dni', { days: plan.days })}</span></p>
            <PremiumPerks bytes={t('{coins} do Sklepu przy każdym zakupie', { coins: formatBytes(plan.coins) })} />
            <div className="premium-buy">
              {(!subscription.staff || subscription.payments === 'test') && (subscription.payments === 'off'
                ? <button type="button" className="shop-button is-primary" disabled>{buyLabel}</button>
                : <Link className="shop-button is-primary" to="/premium/checkout">{buyLabel}</Link>)}
              <Link className="shop-link" to="/premium/checkout">{t('Mam kod promocyjny')}</Link>
            </div>
          </li>}
        </ul>
      </>}
    </div>
  </div>;
}
