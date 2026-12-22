import { t } from '../i18n';
import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Hero from '../components/Hero';
import LandingSteps from '../components/LandingSteps';
import Arena from '../components/Arena';
import LandingBit from '../components/LandingBit';
import LandingRooms from '../components/LandingRooms';
import LandingRanking from '../components/LandingRanking';
import { LoadingSkeleton, Skeleton } from '../components/common/Skeleton';
import { toast } from '../components/common/toast';
import { mayBeSignedIn } from '../lib/session';
import { accountWasDeleted, forgetAccountDeleted } from '../lib/accountDeletion';

const HomePage = () => {
  const { isAuthenticated, loading } = useAuth();
  const navigate = useNavigate();
  useEffect(() => {
    if (loading || isAuthenticated || !accountWasDeleted()) return;
    forgetAccountDeleted();
    toast.info(t('Konto zostało trwale usunięte. Dziękujemy za wspólną naukę.'));
  }, [loading, isAuthenticated]);

  useEffect(() => {
    if (!loading && isAuthenticated) {
      navigate('/dashboard', { replace: true });
    }
  }, [isAuthenticated, loading, navigate]);

  if (isAuthenticated || (loading && mayBeSignedIn())) {
    return (
      <div className="hackademy-container" style={{ paddingTop: '64px', paddingBottom: '64px', minHeight: '50vh' }}>
        <LoadingSkeleton label={loading ? t('Ładowanie strony') : t('Przekierowuję do dashboardu')} className="hk-skeleton-stack is-centered">
          <Skeleton width="min(560px, 90%)" height={48} />
          <Skeleton width="min(420px, 70%)" height={18} />
          <Skeleton width="min(360px, 60%)" height={18} />
          <div className="hk-skeleton-row">
            <Skeleton width={160} height={44} radius={8} />
            <Skeleton width={160} height={44} radius={8} />
          </div>
        </LoadingSkeleton>
      </div>
    );
  }

  return (
    <div className="landing-page-root">
      <div id="start">
        <Hero />
        <LandingSteps />
      </div>
      <Arena />
      <LandingBit />
      <LandingRooms />
      <LandingRanking />
    </div>
  );
};

export default HomePage;
