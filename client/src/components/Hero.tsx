import { t } from '../i18n';
import { Link } from 'react-router-dom';
import './LandingHero.css';

const FACTS = [
  { title: t('Od zera'), text: t('Nie musisz nic umieć') },
  { title: t('1 na 1'), text: t('Wyzwij znajomego na pojedynek') },
  { title: t('Za darmo'), text: t('Bez podawania karty') },
];

const Hero = () => (
  <header className="hero hero-entrance landing-hero">
    <div className="hackademy-container">
      <div className="hero-grid">
        <div className="hero-content">
          <h1>{t('Zdobywaj flagi.')}<br />{t('Ucz się. Rywalizuj.')}</h1>
          <p>
            {t('Platforma inspirowana CTF. Trenuj w realistycznych pokojach, rozwiązuj wyzwania i pnij się w rankingu. Dołącz do społeczności hakerów.')}
          </p>

          <div className="hero-buttons">
            <Link to="/register" className="btn btn-primary">{t('Zacznij naukę za darmo')}</Link>
          </div>

          <ul className="stats-bar">
            {FACTS.map(({ title, text }) => <li key={title} className="stat-item"><span>{title}</span><small>{text}</small></li>)}
          </ul>
        </div>

        <div className="hero-visual" aria-hidden="true">
          <div className="terminal-window">
            <div className="terminal-header">
              <div className="dot red"></div>
              <div className="dot yellow"></div>
              <div className="dot green"></div>
            </div>
            <div className="terminal-body">
              <p>{t('> init_hackademy.sh')}</p>
              <p>{t('> Łączenie z serwerem...')}</p>
              <p>{t('> Access Granted')} <span style={{ color: 'var(--primary-blue)' }}>{t('[SECURE]')}</span></p>
              <p>{t('> Wykryto nowego użytkownika.')}</p>
              <p>{t('> Gotowy do hackowania.')} <span className="cursor"></span></p>
            </div>
          </div>
        </div>
      </div>
    </div>
  </header>
);

export default Hero;
