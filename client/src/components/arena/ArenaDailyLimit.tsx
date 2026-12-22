import { t } from '../../i18n';
import { Link } from 'react-router-dom';
import { PremiumCrown } from '../PremiumCrown';
import './ArenaDailyLimit.css';

export function ArenaGamesLeft({ left, limit }: { left: number; limit: number }) {
  return <div className="arena-games" role="status" aria-label={t('Dziś zostało Ci {left} z {limit} walk', { left, limit })}>
    <span className="arena-games-label">{t('Walki dziś')}</span>
    <span className="arena-games-pips" aria-hidden="true">
      {Array.from({ length: limit }, (_, index) => <span key={index} className={index < left ? 'is-left' : undefined} />)}
    </span>
    <span className="arena-games-count" aria-hidden="true">{left}/{limit}</span>
    <Link className="arena-games-premium" to="/premium"><PremiumCrown className="arena-games-crown" />{t('Bez limitu z Premium')}</Link>
  </div>;
}

export function ArenaLimitNote() {
  return <p className="arena-limit-note">
    <PremiumCrown className="arena-games-crown" />
    <span>{t('Dzisiejsze walki są wykorzystane, więc wyzwania wrócą o północy.')} <Link to="/premium">{t('Graj bez limitu z Premium')}</Link></span>
  </p>;
}

export function ArenaLimitReached({ limit }: { limit: number }) {
  return <section className="arena-limit-reached" aria-labelledby="arena-limit-title">
    <PremiumCrown className="arena-limit-crown" />
    <div className="arena-limit-copy">
      <h2 id="arena-limit-title">{t('Na dziś to wszystko')}</h2>
      <p>{t('Dzisiejszy limit darmowych walk ({limit}) jest wykorzystany. Kolejne walki odblokują się o północy, a z Premium walczysz bez limitu.', { limit })}</p>
    </div>
    <Link className="arena-limit-cta" to="/premium">{t('Graj dalej z Premium')}</Link>
  </section>;
}
