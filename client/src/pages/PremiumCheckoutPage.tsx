import { useId, useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Check, Crown, TicketPercent } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useShop } from '../context/ShopContext';
import { useSubscription } from '../hooks/useSubscription';
import { cancelSubscriptionOrder, orderSubscription, payTestSubscription, redeemPromoCode } from '../services/subscriptionApi';
import { errorMessage } from '../services/shopApi';
import { toast } from '../components/common/toast';
import { formatBytes, formatMoney } from '../lib/bytes';
import { formatUntil } from '../lib/premium';
import type { SubscriptionOrder, SubscriptionState } from '../types/api';
import '../components/room/room.css';
import './ShopPage.css';
import './PremiumPage.css';
import './PremiumCheckoutPage.css';

const OFFLINE = 'Nie udało się połączyć z serwerem.';

function Success({ subscription, coins }: { subscription: SubscriptionState; coins: number }) {
  return <section className="checkout-panel checkout-success" role="status">
    <h2><Crown aria-hidden="true" />Premium aktywne</h2>
    <p>
      {subscription.activeUntil && `Korzystasz z Premium do ${formatUntil(subscription.activeUntil)}.`}
      {coins > 0 && ` Na Twoje konto trafiło ${formatBytes(coins)}.`}
    </p>
    <div className="checkout-actions">
      <Link className="shop-button is-primary" to="/learn">Przejdź do nauki</Link>
      <Link className="shop-button" to="/arena">Zagraj na Arenie</Link>
    </div>
  </section>;
}

export default function PremiumCheckoutPage() {
  const { sessionKey, refreshUser } = useAuth();
  const { refresh: refreshShop } = useShop();
  const { subscription, status, refresh, replace } = useSubscription();
  const [order, setOrder] = useState<SubscriptionOrder | null>(null);
  const [code, setCode] = useState('');
  const [codeError, setCodeError] = useState<string | null>(null);
  const [busy, setBusy] = useState<'payment' | 'code' | null>(null);
  const [granted, setGranted] = useState<{ coins: number } | null>(null);
  const id = useId();
  const auth = { sessionKey };

  const finish = (next: SubscriptionState, coins: number) => {
    replace(next);
    setGranted({ coins });
    void refreshUser();
  };

  const pay = async () => {
    if (!subscription) return;
    setBusy('payment');
    try {
      let pending = order;
      if (!pending) {
        const response = await orderSubscription(subscription.plan.id, auth);
        if (!response.ok) { toast.error(await errorMessage(response, 'Nie udało się rozpocząć zakupu.')); return; }
        pending = await response.json();
        if (pending.redirectUrl) { window.location.assign(pending.redirectUrl); return; }
        setOrder(pending);
      }
      const response = await payTestSubscription(pending.id, auth);
      if (!response.ok) {
        toast.error(await errorMessage(response, 'Płatność się nie udała. Spróbuj ponownie albo anuluj zamówienie.'));
        if (response.status === 409 || response.status === 404) { setOrder(null); refresh(); }
        return;
      }
      setOrder(null);
      finish(await response.json(), pending.coins);
      refreshShop();
    } catch { toast.error(OFFLINE); }
    finally { setBusy(null); }
  };

  const cancel = async () => {
    if (!order) return;
    const pending = order;
    setOrder(null);
    setBusy('payment');
    try {
      const response = await cancelSubscriptionOrder(pending.id, auth);
      if (!response.ok) toast.error(await errorMessage(response, 'Nie udało się anulować zamówienia.'));
    } catch { toast.error(OFFLINE); }
    finally { setBusy(null); }
  };

  const redeem = async (event: FormEvent) => {
    event.preventDefault();
    if (!code.trim()) { setCodeError('Wpisz kod.'); return; }
    setBusy('code');
    setCodeError(null);
    try {
      const response = await redeemPromoCode(code.trim(), auth);
      if (!response.ok) { setCodeError(await errorMessage(response, 'Nie udało się aktywować kodu.')); return; }
      setCode('');
      finish(await response.json(), 0);
    } catch { setCodeError(OFFLINE); }
    finally { setBusy(null); }
  };

  const plan = subscription?.plan;
  const price = plan ? formatMoney(plan.priceMinor, plan.currency) : '';
  const off = subscription?.payments === 'off';
  const test = subscription?.payments === 'test';

  return <div className="room-tokens shop-page premium-page">
    <section className="shop-hero is-compact" aria-labelledby={`${id}-title`}>
      <div className="shop-hero-inner">
        <div>
          <Link className="shop-back" to="/premium"><ArrowLeft size={16} aria-hidden="true" />Wróć do planów</Link>
          <h1 id={`${id}-title`}>Zakup Premium</h1>
          <p>Opłać plan albo aktywuj Premium kodem promocyjnym.</p>
        </div>
      </div>
    </section>

    <div className="shop-shell">
      {status === 'error' && !subscription && <p className="shop-message is-error" role="alert">
        Nie udało się wczytać subskrypcji. <button type="button" className="shop-link" onClick={refresh}>Spróbuj ponownie</button>
      </p>}
      {!subscription && status !== 'error' && <p className="shop-empty">Wczytuję subskrypcję…</p>}
      {subscription && granted && <Success subscription={subscription} coins={granted.coins} />}
      {subscription && plan && !granted && <>
        {subscription.active && subscription.activeUntil && <p className="premium-status is-active">
          <Crown aria-hidden="true" />Premium masz do {formatUntil(subscription.activeUntil)}. Kolejne dni doliczymy po tej dacie.
        </p>}
        <div className="checkout-grid">
          <section className="checkout-panel" aria-labelledby={`${id}-order`}>
            <h2 id={`${id}-order`}><Crown aria-hidden="true" />Twoje zamówienie</h2>
            <ul className="premium-perks">
              <li><Check aria-hidden="true" />Wszystkie rozdziały każdej ścieżki</li>
              <li><Check aria-hidden="true" />Arena bez dziennego limitu</li>
              <li><Check aria-hidden="true" />{formatBytes(plan.coins)} do Sklepu</li>
            </ul>
            <dl className="checkout-summary">
              <div><dt>Premium na {plan.days} dni</dt><dd>{price}</dd></div>
              <div className="is-total"><dt>Do zapłaty</dt><dd>{price}</dd></div>
            </dl>
            {off && <p className="checkout-hint">Płatności uruchomimy wkrótce.</p>}
            {test && <p className="checkout-hint">Tryb testowy: żadne pieniądze nie zostaną pobrane.</p>}
            <div className="checkout-actions">
              <button type="button" className="shop-button is-primary" disabled={busy !== null || off} onClick={() => void pay()}>
                {busy === 'payment' ? 'Przetwarzam…' : test ? `Zapłać testowo ${price}` : `Zapłać ${price}`}
              </button>
              {order && <button type="button" className="shop-button" disabled={busy !== null} onClick={() => void cancel()}>Anuluj zamówienie</button>}
            </div>
          </section>

          <section className="checkout-panel" aria-labelledby={`${id}-promo`}>
            <h2 id={`${id}-promo`}><TicketPercent aria-hidden="true" />Kod promocyjny</h2>
            <p className="checkout-hint">Kod dodaje darmowe dni Premium, bez płatności. Każdy kod wykorzystasz tylko raz.</p>
            <form className="checkout-code" onSubmit={event => void redeem(event)} noValidate>
              <label htmlFor={`${id}-code`}>Wpisz kod</label>
              <div>
                <input id={`${id}-code`} value={code} maxLength={40} autoComplete="off" autoCapitalize="characters" spellCheck={false}
                  aria-invalid={codeError !== null} aria-describedby={codeError ? `${id}-code-error` : undefined}
                  onChange={event => { setCode(event.target.value); setCodeError(null); }} />
                <button type="submit" className="shop-button" disabled={busy !== null}>{busy === 'code' ? 'Sprawdzam…' : 'Aktywuj kod'}</button>
              </div>
              {codeError && <p id={`${id}-code-error`} role="alert">{codeError}</p>}
            </form>
          </section>
        </div>
      </>}
    </div>
  </div>;
}
