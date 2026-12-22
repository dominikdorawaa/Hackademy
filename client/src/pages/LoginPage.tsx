import { language, t } from '../i18n';
import { localizedPath } from '../i18n/urls';
import { SignIn } from '@clerk/react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import AuthLayout from '../components/auth/AuthLayout';

export default function LoginPage() {
  const { isAuthenticated, loading } = useAuth();
  if (isAuthenticated) return <Navigate to="/dashboard" replace />;
  return <AuthLayout heading={[t('Wróć do gry.')]} lead={t('Twoja ścieżka, zdobyte XP i miejsce w rankingu czekają na Ciebie.')}>{loading ? <div role="status">{t('Wczytuję…')}</div>
    : <SignIn routing="path" path={localizedPath('/login', language)} signUpUrl={localizedPath('/register', language)} forceRedirectUrl={localizedPath('/dashboard', language)} />}</AuthLayout>;
}
