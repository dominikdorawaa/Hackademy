import { Link, useLocation } from 'react-router-dom';
import { useTheme } from '../context/ThemeContext';
import { useSystemReducedMotion } from '../hooks/useReducedMotion';

function MotionToggle() {
  const { reducedMotion, setReducedMotion } = useTheme();
  if (useSystemReducedMotion()) return null;
  return <button type="button" className="footer-motion" onClick={() => setReducedMotion(!reducedMotion)}>{reducedMotion ? 'Włącz animacje' : 'Zatrzymaj animacje'}</button>;
}

const Footer = () => {
  const { pathname } = useLocation();
  return (
    <footer>
      <div className="hackademy-container">
        <div className="footer-content">
          <div className="footer-logo">
            <span className="footer-wordmark">
              Hackademy<span>_</span>
            </span>
            <span style={{ display: 'block', marginTop: '5px' }}>
              &copy; {new Date().getFullYear()} Hackademy Polska.
            </span>
          </div>
          <div className="footer-links">
            {pathname === '/' && <MotionToggle />}
            <a href="#">O nas</a>
            <Link to="/terms">Regulamin</Link>
            <Link to="/privacy">Prywatność</Link>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
