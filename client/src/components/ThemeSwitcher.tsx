import { t } from '../i18n';
import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import NavIconButton from './NavIconButton';

export default function ThemeSwitcher() {
  const { theme, toggleTheme } = useTheme();
  const nextLabel = theme === 'dark' ? t('Włącz jasny motyw') : t('Włącz ciemny motyw');

  return <NavIconButton className="theme-switcher-trigger"
    onClick={toggleTheme} aria-label={nextLabel} title={nextLabel}>
    {theme === 'dark' ? <Sun aria-hidden="true" /> : <Moon aria-hidden="true" />}
  </NavIconButton>;
}
