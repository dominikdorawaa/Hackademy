import { language, t } from '../i18n';
import { localizedPath } from '../i18n/urls';
import { SignUp } from '@clerk/react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import AuthLayout from '../components/auth/AuthLayout';

export default function RegisterPage() {
  const { isAuthenticated, loading } = useAuth();
  if (isAuthenticated) return <Navigate to="/dashboard" replace />;
  return <AuthLayout heading={[t('Zdobywaj flagi.'), t('Ucz się.'), t('Rywalizuj.')]} lead={t('Ćwicz cyberbezpieczeństwo na praktycznych zadaniach CTF, po polsku.')}>{loading ? <div role="status">{t('Wczytuję…')}</div>
    : <SignUp routing="path" path={localizedPath('/register', language)} signInUrl={localizedPath('/login', language)} forceRedirectUrl={localizedPath('/dashboard', language)} />}</AuthLayout>;
}
