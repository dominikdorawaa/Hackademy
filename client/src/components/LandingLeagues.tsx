import { Link } from 'react-router-dom';
import { LEAGUES } from './arena/leagues';

const START_ELO = 500;

export default function LandingLeagues() {
  return (
    <div className="landing-leagues">
      <div className="landing-leagues-text">
        <h3>Pięć lig do przejścia</h3>
        <p>Startujesz z {START_ELO} Elo. Każda wygrana przybliża Cię do Zero-day, każda porażka kosztuje.</p>
        <Link to="/register" className="landing-leagues-cta">Dołącz do walki</Link>
      </div>
      <ol>
        {LEAGUES.map((league, index) => (
          <li key={league.id}>
            {index === 0 && <p className="landing-league-here">Tu zaczynasz</p>}
            <div className="landing-league-step">
              <img src={league.icon} alt="" width={48} height={48} />
              <div>
                <h4>{league.name}</h4>
                <p>{index === 0 ? `do ${LEAGUES[1].min - 1} Elo` : `od ${league.min} Elo`}</p>
              </div>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
