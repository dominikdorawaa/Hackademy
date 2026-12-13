import { Link } from 'react-router-dom';
import './LandingHero.css';

const FACTS = [
  { title: 'Od zera', text: 'Nie musisz nic umieć' },
  { title: '1 na 1', text: 'Wyzwij znajomego na pojedynek' },
  { title: 'Za darmo', text: 'Bez podawania karty' },
];

const Hero = () => (
  <header className="hero hero-entrance landing-hero">
    <div className="hackademy-container">
      <div className="hero-grid">
        <div className="hero-content">
          <h1>Zdobywaj flagi.<br />Ucz się. Rywalizuj.</h1>
          <p>
            Platforma inspirowana CTF. Trenuj w realistycznych pokojach,
            rozwiązuj wyzwania i pnij się w rankingu. Dołącz do społeczności
            hakerów.
          </p>

          <div className="hero-buttons">
            <Link to="/register" className="btn btn-primary">Zacznij naukę za darmo</Link>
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
              <p>&gt; init_hackademy.sh</p>
              <p>&gt; Łączenie z serwerem...</p>
              <p>&gt; Access Granted <span style={{ color: 'var(--primary-blue)' }}>[SECURE]</span></p>
              <p>&gt; Wykryto nowego użytkownika.</p>
              <p>&gt; Gotowy do hackowania. <span className="cursor"></span></p>
            </div>
          </div>
        </div>
      </div>
    </div>
  </header>
);

export default Hero;
