import { t } from '../i18n';
import { Link, useLocation } from 'react-router-dom';
import LanguageLink from './LanguageLink';
import { useTheme } from '../context/ThemeContext';
import { useSystemReducedMotion } from '../hooks/useReducedMotion';

function MotionToggle() {
  const { reducedMotion, setReducedMotion } = useTheme();
  if (useSystemReducedMotion()) return null;
  return <button type="button" className="footer-motion" onClick={() => setReducedMotion(!reducedMotion)}>{reducedMotion ? t('Włącz animacje') : t('Zatrzymaj animacje')}</button>;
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
              {t('© {year} Hackademy Polska.', { year: new Date().getFullYear() })}
            </span>
          </div>
          <div className="footer-links">
            {pathname === '/' && <MotionToggle />}
            <a href="#">{t('O nas')}</a>
            <LanguageLink />
            <Link to="/terms">{t('Regulamin')}</Link>
            <Link to="/privacy">{t('Prywatność')}</Link>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
