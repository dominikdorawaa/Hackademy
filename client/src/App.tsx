import { t } from './i18n';
import { lazy, Suspense } from 'react';
import { Routes, Route } from 'react-router-dom';
import SiteLayout from './components/SiteLayout';
import PageHead from './components/PageHead';
import { AuthProvider } from './context/AuthContext';
import { OnboardingProvider } from './context/OnboardingContext';
import { RealtimeProvider } from './context/RealtimeContext';
import { NotificationPreferencesProvider } from './context/NotificationPreferencesContext';
import { FriendOnlineFeedProvider } from './context/FriendOnlineFeedContext';
import { ShopProvider } from './context/ShopContext';
import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
const LearnPage = lazy(() => import('./pages/LearnPage'));
const UserDashboardPage = lazy(() => import('./pages/UserDashboardPage'));
const PathDetailPage = lazy(() => import('./pages/PathDetailPage'));
const ArenaPage = lazy(() => import('./pages/ArenaPage'));
const ArenaHistoryPage = lazy(() => import('./pages/ArenaHistoryPage'));
const ArenaMatchPage = lazy(() => import('./pages/ArenaMatchPage'));
const RankingPage = lazy(() => import('./pages/RankingPage'));
const ProfilePage = lazy(() => import('./pages/ProfilePage'));
const PublicProfilePage = lazy(() => import('./pages/PublicProfilePage'));
const FriendsPage = lazy(() => import('./pages/FriendsPage'));
const RoomPage = lazy(() => import('./pages/RoomPage'));
const SettingsPage = lazy(() => import('./pages/SettingsPage'));
const ShopPage = lazy(() => import('./pages/ShopPage'));
const ShopTopUpPage = lazy(() => import('./pages/ShopTopUpPage'));
const PremiumPage = lazy(() => import('./pages/PremiumPage'));
const PremiumCheckoutPage = lazy(() => import('./pages/PremiumCheckoutPage'));
import ProtectedRoute from './components/auth/ProtectedRoute';
import adminRoutes from './pages/admin/adminRoutes';
import onboardingRoutes from './pages/onboardingRoutes';
import NotFoundPage from './pages/NotFoundPage';
import { PrivacyPage, TermsPage } from './pages/LegalPages';
import { ArenaLoader } from './components/arena/ArenaLoader';
import Toaster from './components/common/Toaster';

const UkosPage = lazy(() => import('./ukos/UkosPage'));
const ArenaAvatarPage = lazy(() => import('./pages/ArenaAvatarPage'));
const ArenaBattlePage = lazy(() => import('./pages/ArenaBattlePage'));

function App() {
  return (
    <AuthProvider>
      <PageHead />
      <ShopProvider>
      <OnboardingProvider>
      <RealtimeProvider>
        <NotificationPreferencesProvider>
        <FriendOnlineFeedProvider>
        <Suspense fallback={<ArenaLoader label={t('Wczytuję aplikację')} />}><Routes>
          {adminRoutes}
          <Route element={<SiteLayout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/login/*" element={<LoginPage />} />
            <Route path="/register/*" element={<RegisterPage />} />
            {onboardingRoutes}
            <Route path="/arena/avatar" element={<ProtectedRoute><Suspense fallback={<ArenaLoader label={t('Ładowanie kreatora awatara')} />}><ArenaAvatarPage /></Suspense></ProtectedRoute>} />

            <Route path="/arena/history" element={<ProtectedRoute><Suspense fallback={<ArenaLoader label={t('Wczytuję historię bitew')} />}><ArenaHistoryPage /></Suspense></ProtectedRoute>} />
            <Route path="/arena/history/game/:gameId" element={<ProtectedRoute><Suspense fallback={<ArenaLoader label={t('Wczytuję bitwę')} />}><ArenaMatchPage /></Suspense></ProtectedRoute>} />
            <Route path="/arena/history/:matchId" element={<ProtectedRoute><Suspense fallback={<ArenaLoader label={t('Wczytuję bitwę')} />}><ArenaMatchPage /></Suspense></ProtectedRoute>} />
            <Route path="/arena/battle/:gameId" element={<ProtectedRoute><Suspense fallback={<ArenaLoader label={t('Wczytuję walkę')} />}><ArenaBattlePage /></Suspense></ProtectedRoute>} />
            <Route
              path="/arena"
              element={
                <ProtectedRoute>
                  <ArenaPage />
                </ProtectedRoute>
              }
            />
            <Route path="/learn/ukos" element={<ProtectedRoute><Suspense fallback={<ArenaLoader label={t('Ładowanie Dyżuru Zero')} />}><UkosPage /></Suspense></ProtectedRoute>} />
            <Route path="/ranking" element={<RankingPage />} />
            <Route path="/shop" element={<ProtectedRoute><Suspense fallback={<ArenaLoader label={t('Otwieram Sklep')} />}><ShopPage /></Suspense></ProtectedRoute>} />
            <Route path="/shop/top-up" element={<ProtectedRoute><Suspense fallback={<ArenaLoader label={t('Otwieram doładowanie')} />}><ShopTopUpPage /></Suspense></ProtectedRoute>} />
            <Route path="/premium" element={<ProtectedRoute><Suspense fallback={<ArenaLoader label={t('Otwieram Premium')} />}><PremiumPage /></Suspense></ProtectedRoute>} />
            <Route path="/premium/checkout" element={<ProtectedRoute><Suspense fallback={<ArenaLoader label={t('Otwieram zakup Premium')} />}><PremiumCheckoutPage /></Suspense></ProtectedRoute>} />
            <Route path="/privacy" element={<PrivacyPage />} />
            <Route path="/terms" element={<TermsPage />} />
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <UserDashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/learn"
              element={
                <ProtectedRoute>
                  <LearnPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/learn/paths/:id"
              element={
                <ProtectedRoute>
                  <PathDetailPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/rooms/:id"
              element={
                <ProtectedRoute>
                  <RoomPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/profile"
              element={
                <ProtectedRoute>
                  <ProfilePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/profile/:username"
              element={
                <ProtectedRoute>
                  <PublicProfilePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/friends"
              element={
                <ProtectedRoute>
                  <FriendsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/settings"
              element={
                <ProtectedRoute>
                  <SettingsPage />
                </ProtectedRoute>
              }
            />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes></Suspense>
        <Toaster />
        </FriendOnlineFeedProvider>
        </NotificationPreferencesProvider>
      </RealtimeProvider>
      </OnboardingProvider>
      </ShopProvider>
    </AuthProvider>
  );
}

export default App;
