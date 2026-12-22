import { t } from '../i18n';
import LandingDuel from './LandingDuel';
import LandingLeagues from './LandingLeagues';
import './LandingArena.css';

export default function Arena() {
  return (
    <section id="arena" className="landing-arena">
      <div className="hackademy-container">
        <h2>{t('Wejdź na Arenę')}</h2>
        <p className="landing-arena-lead">{t('Dobra odpowiedź trafia rywala, a szybka boli bardziej.')}</p>
        <LandingDuel />
        <LandingLeagues />
      </div>
    </section>
  );
}
