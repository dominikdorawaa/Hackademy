import { language, t } from '../i18n';
import { PixelSprite, SPRITES } from './PixelSprite';
import UserAvatar from '../components/UserAvatar';
import * as friendApi from '../services/friendApi';
import * as arenaApi from '../services/arenaApi';
import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useShop } from '../context/ShopContext';
import { BytesAmount } from './shop/BytesAmount';
import { useRealtime } from '../context/RealtimeContext';
import { useNotificationPreferences } from '../context/NotificationPreferencesContext';
import { useLandingScrollSpy } from '../hooks/useLandingScrollSpy';
import { useFriendOnlineFeed } from '../context/FriendOnlineFeedContext';
import { formatRelativeTimePL } from '../lib/relativeTime';
import type { Challenge, FriendRequestDto } from '../types/api';
import './Navbar.css';
import '../styles/presence.css';
import { Button } from './ui/button';
import ThemeSwitcher from './ThemeSwitcher';
import LanguageLink from './LanguageLink';
import { localizedPath } from '../i18n/urls';
import NavIconButton from './NavIconButton';
import NavbarFriends from './NavbarFriends';
import { Bell } from 'lucide-react';
import { useRoomChrome } from './room/roomChrome';
import { useArenaClock } from '../hooks/useArenaClock';
import { secondsLeft } from './arena/battle/battleView';
import { ELO_UNIT, formatNumberPL } from '../lib/units';

type Notification =
  | { id: number; type: 'FRIEND_REQUEST'; from: string; timestamp: string; data: FriendRequestDto }
  | { id: string; type: 'CHALLENGE'; from: string; timestamp: string; data: Challenge };


const Navbar = () => {
  const { isAuthenticated, logout, sessionKey, loading, user: userData } = useAuth();
  const { shop } = useShop();
  const navigate = useNavigate();
  const location = useLocation();
  const roomChrome = useRoomChrome();
  const roomMode = Boolean(roomChrome?.active);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [mobileMenuPath, setMobileMenuPath] = useState<string | null>(null);
  const mobileMenuOpen = mobileMenuPath === location.pathname;
  const mobileToggleRef = useRef<HTMLButtonElement | null>(null);
  const mobileLinksRef = useRef<HTMLDivElement | null>(null);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const { state: realtime, synchronize } = useRealtime();
  const { preferences } = useNotificationPreferences();
  const notifications = useMemo<Notification[]>(() => [
    ...(preferences.friendRequests ? realtime?.friendRequests ?? [] : []).map(req => ({
      id: req.id, type: 'FRIEND_REQUEST' as const, from: req.requesterUsername,
      timestamp: req.createdAt, data: req,
    })),
    ...(preferences.challenges ? realtime?.challenges ?? [] : []).map(ch => ({
      id: ch.id, type: 'CHALLENGE' as const, from: ch.challengerUsername,
      timestamp: ch.createdAt, data: ch,
    })),
  ], [realtime, preferences.friendRequests, preferences.challenges]);
  const rejectedChallenges = useMemo(() => preferences.challenges ? realtime?.rejectedChallenges ?? [] : [],
    [realtime, preferences.challenges]);
  const missedChallenges = useMemo(() => preferences.challenges ? realtime?.missedChallenges ?? [] : [],
    [realtime, preferences.challenges]);
  const [readRejections, setReadRejections] = useState<ReadonlySet<string>>(() => new Set());
  const onlineFeed = useFriendOnlineFeed();
  const { markAllRead } = onlineFeed;
  const unreadCount = notifications.length + [...rejectedChallenges, ...missedChallenges].filter(challenge => !readRejections.has(challenge.id)).length
    + onlineFeed.entries.filter(entry => !entry.read).length;
  const [processedNotifications, setProcessedNotifications] = useState<string[]>([]); // Track processed IDs
  const menuRef = useRef<HTMLDivElement | null>(null);
  const notifRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const closeMenus = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setMobileMenuPath(null);
      setIsMenuOpen(false);
      setIsNotificationsOpen(false);
      if (mobileMenuOpen) mobileToggleRef.current?.focus();
    };
    const closeMobileOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (!mobileLinksRef.current?.contains(target) && !mobileToggleRef.current?.contains(target)) setMobileMenuPath(null);
    };
    document.addEventListener('keydown', closeMenus);
    document.addEventListener('mousedown', closeMobileOutside);
    return () => {
      document.removeEventListener('keydown', closeMenus);
      document.removeEventListener('mousedown', closeMobileOutside);
    };
  }, [mobileMenuOpen]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsMenuOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(event.target as Node)) {
        setIsNotificationsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const wasNotificationsOpen = useRef(false);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!isNotificationsOpen) return;
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, [isNotificationsOpen]);
  const serverTime = realtime?.serverTime ?? 0;
  const clock = useArenaClock(serverTime, isNotificationsOpen && notifications.some(notif => notif.type === 'CHALLENGE'));
  const challengeSecondsLeft = (expiresAt: number) => clock.serverTime === serverTime
    ? secondsLeft(expiresAt, serverTime, clock.receivedAt, clock.now)
    : Math.max(0, Math.ceil((expiresAt - serverTime) / 1000));
  useEffect(() => {
    if (wasNotificationsOpen.current && !isNotificationsOpen) {
      markAllRead();
      const closed = [...rejectedChallenges, ...missedChallenges];
      setReadRejections(read => closed.every(challenge => read.has(challenge.id))
        ? read : new Set([...read, ...closed.map(challenge => challenge.id)]));
    }
    wasNotificationsOpen.current = isNotificationsOpen;
  }, [isNotificationsOpen, markAllRead, rejectedChallenges, missedChallenges]);

  const handleLogout = () => {
    setIsMenuOpen(false);
    logout();
    navigate('/');
  };

  const handleAcceptFriend = async (requestId: number) => {
    if (processedNotifications.includes(`FRIEND_REQUEST-${requestId}`)) return;
    setProcessedNotifications(prev => [...prev, `FRIEND_REQUEST-${requestId}`]);

    try {
        const response = await friendApi.acceptRequest(requestId, { sessionKey });
        if (!response.ok) throw new Error("Notification action failed");
        await synchronize();
    } catch (err) {
        console.error(err);
    } finally {
        setProcessedNotifications(previous => previous.filter(id => id !== `FRIEND_REQUEST-${requestId}`));
    }
  };

  const handleRejectFriend = async (requestId: number) => {
    if (processedNotifications.includes(`FRIEND_REQUEST-${requestId}`)) return;
    setProcessedNotifications(prev => [...prev, `FRIEND_REQUEST-${requestId}`]);

    try {
        const response = await friendApi.rejectRequest(requestId, { sessionKey });
        if (!response.ok) throw new Error("Notification action failed");
        await synchronize();
    } catch (err) {
        console.error(err);
    } finally {
        setProcessedNotifications(previous => previous.filter(id => id !== `FRIEND_REQUEST-${requestId}`));
    }
  };

  const handleAcceptChallenge = async (challengeId: string) => {
    if (processedNotifications.includes(`CHALLENGE-${challengeId}`)) return;
    setProcessedNotifications(prev => [...prev, `CHALLENGE-${challengeId}`]);

    try {
        const res = await arenaApi.acceptChallenge(challengeId, { sessionKey });
        if (res.ok) {
            setIsNotificationsOpen(false);
            await synchronize();
        }
    } catch (err) {
        console.error(err);
    } finally {
        setProcessedNotifications(previous => previous.filter(id => id !== `CHALLENGE-${challengeId}`));
    }
  };

  const handleRejectChallenge = async (challengeId: string) => {
    if (processedNotifications.includes(`CHALLENGE-${challengeId}`)) return;
    setProcessedNotifications(prev => [...prev, `CHALLENGE-${challengeId}`]);

    try {
        const response = await arenaApi.rejectChallenge(challengeId, { sessionKey });
        if (!response.ok) throw new Error("Notification action failed");
        await synchronize();
    } catch (err) {
        console.error(err);
    } finally {
        setProcessedNotifications(previous => previous.filter(id => id !== `CHALLENGE-${challengeId}`));
    }
  };

  const handleDismissRejection = async (challengeId: string) => {
    if (processedNotifications.includes(`REJECTED-${challengeId}`)) return;
    setProcessedNotifications(prev => [...prev, `REJECTED-${challengeId}`]);

    try {
        const response = await arenaApi.dismissChallengeNotice(challengeId, { sessionKey });
        if (!response.ok) throw new Error("Notification action failed");
        await synchronize();
    } catch (err) {
        console.error(err);
    } finally {
        setProcessedNotifications(previous => previous.filter(id => id !== `REJECTED-${challengeId}`));
    }
  };

  const isAuthPage = location.pathname === '/login' || location.pathname === '/register';
  const isActivePrefix = (prefix: string) => location.pathname === prefix || location.pathname.startsWith(`${prefix}/`);

  const landingScrollEnabled =
    !isAuthPage && !loading && !isAuthenticated && location.pathname === '/';
  const landingActiveSection = useLandingScrollSpy(landingScrollEnabled);

  const landingHashHref = useCallback(
    (id: string) => (location.pathname === '/' ? `#${id}` : localizedPath(`/#${id}`, language)),
    [location.pathname]
  );

  return (
    <nav className={roomMode ? 'navbar navbar--room' : 'navbar'} aria-label={t('Nawigacja główna')}>
      <div className="hackademy-container">
        <div className="nav-content">
          <Link
            to="/"
            className="logo"
            onClick={(e) => {
              if (location.pathname === '/') {
                e.preventDefault();
                window.history.replaceState(null, '', '#start');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }
            }}
          >
            <img
              src="/brand-pixel/hackademy-logo-white.png"
              alt="Hackademy Logo"
            />
            <img className="logo-mark" src="/brand-pixel/hackademy-mark-white-web.png" alt="Hackademy Logo" />
          </Link>
          {roomMode && <div className="navbar-room-slot" ref={roomChrome?.setSlot} />}
          {!isAuthPage && !roomMode && !isAuthenticated && (
            <Button type="button" variant="outline" size="sm" className="mobile-nav-toggle md:hidden" ref={mobileToggleRef}
              aria-expanded={mobileMenuOpen} aria-controls="main-nav-links"
              onClick={() => setMobileMenuPath(mobileMenuOpen ? null : location.pathname)}>{t('Menu')}</Button>
          )}
          {!isAuthPage && !roomMode && (
            <div id="main-nav-links" ref={mobileLinksRef} className={`nav-links ${mobileMenuOpen ? 'mobile-nav-open' : ''}`}
              onClick={event => { if ((event.target as HTMLElement).closest('a')) setMobileMenuPath(null); }}>
              {isAuthenticated ? (
                <>
                  <Link to="/dashboard" className={isActivePrefix('/dashboard') ? 'active' : ''}>Dashboard</Link>
                  <Link to="/learn" className={isActivePrefix('/learn') ? 'active' : ''}>{t('Ucz się')}</Link>
                  <Link to="/arena" className={isActivePrefix('/arena') ? 'active' : ''}>{t('Tryb Rankingowy')}</Link>
                  <Link to="/ranking" className={isActivePrefix('/ranking') ? 'active' : ''}>{t('Ranking')}</Link>
                  <Link to="/shop" className={isActivePrefix('/shop') ? 'active' : ''}>{t('Sklep')}</Link>
                </>
              ) : (
                <>
                  <a
                    href={landingHashHref('start')}
                    className={landingActiveSection === 'start' ? 'active' : ''}
                    onClick={(e) => {
                      if (location.pathname === '/') {
                        e.preventDefault();
                        window.history.replaceState(null, '', '#start');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }
                    }}
                  >
                    {t('Start')}
                  </a>
                  <a
                    href={landingHashHref('arena')}
                    className={landingActiveSection === 'arena' ? 'active' : ''}
                  >
                    Arena
                  </a>
                  <a
                    href={landingHashHref('rooms')}
                    className={landingActiveSection === 'rooms' ? 'active' : ''}
                  >
                    {t('Pokoje')}
                  </a>
                  <a
                    href={landingHashHref('leaderboard')}
                    className={landingActiveSection === 'leaderboard' ? 'active' : ''}
                  >
                    {t('Ranking')}
                  </a>
                </>
              )}
            </div>
          )}
          <div className="nav-auth">
            {!roomMode && !isAuthenticated && <LanguageLink short className="nav-language" />}
            <ThemeSwitcher />
            {isAuthenticated && userData ? (
              <div className="nav-user-controls">
                
                <NavbarFriends />

                <div ref={notifRef} style={{ position: 'relative' }}>
                    <NavIconButton
                        data-slot="nav-notifications"
                        aria-label={t('Powiadomienia')}
                        aria-expanded={isNotificationsOpen}
                        onClick={() => setIsNotificationsOpen(!isNotificationsOpen)}
                    >
                        <Bell aria-hidden="true" />
                        {unreadCount > 0 && <span className="notification-badge"></span>}
                    </NavIconButton>

                    {isNotificationsOpen && (
                        <div className="notifications-dropdown">
                            <div className="notifications-header">
                                <h3>{t('Powiadomienia')}</h3>
                                {unreadCount > 0 && (
                                    <span className="notifications-count-badge"><b>{unreadCount}</b> {t('nowe')}</span>
                                )}
                            </div>

                            {notifications.length === 0 && rejectedChallenges.length === 0 && missedChallenges.length === 0 && onlineFeed.entries.length === 0 ? (
                                <div className="notifications-empty">
                                    <span>{t('Brak nowych powiadomień')}</span>
                                    <small>{t('Zaproszenia i wyzwania od znajomych pojawią się tutaj.')}</small>
                                </div>
                            ) : (
                                <div className="notifications-scroll">
                                    {notifications.length > 0 && <>
                                        <p className="notifications-group">{t('Czekają na odpowiedź')}</p>
                                        <ul className="notifications-list">
                                            {notifications.map(notif => {
                                                const isProcessed = processedNotifications.includes(`${notif.type}-${notif.id}`);
                                                const challenge = notif.type === 'CHALLENGE' ? notif.data : null;
                                                return (
                                                    <li key={`${notif.type}-${notif.id}`} className="notification-item" data-kind={challenge ? 'challenge' : 'friend'}>
                                                        <UserAvatar className="notification-portrait" username={notif.from}
                                                            avatar={challenge ? challenge.challengerAvatar : (notif.data as FriendRequestDto).avatar} alt="" />
                                                        <div className="notification-body">
                                                            <p className="notification-message">
                                                                <strong>{notif.from}</strong>
                                                                {challenge?.challengerElo != null && <span className="notification-elo"><b>{formatNumberPL(challenge.challengerElo)}</b> {ELO_UNIT}</span>}
                                                            </p>
                                                            <p className="notification-type">
                                                                {challenge
                                                                    ? <>{t('wyzywa Cię na pojedynek ·')} <span className="notification-expiry">{t('wygasa za {challengeSecondsLeft} s', { challengeSecondsLeft: challengeSecondsLeft(challenge.expiresAt) })}</span></>
                                                                    : <>{t('chce dodać Cię do znajomych · {time}', { time: formatRelativeTimePL(Date.parse(notif.timestamp), now) })}</>}
                                                            </p>
                                                            <div className="notification-actions">
                                                                <button type="button" disabled={isProcessed}
                                                                    onClick={() => challenge ? handleAcceptChallenge(challenge.id) : handleAcceptFriend(notif.id as number)}
                                                                    className="btn-notif btn-notif-accept">
                                                                    {isProcessed ? t('Zapisywanie…') : challenge ? t('Przyjmij pojedynek') : t('Akceptuj')}
                                                                </button>
                                                                <button type="button" disabled={isProcessed}
                                                                    onClick={() => challenge ? handleRejectChallenge(challenge.id) : handleRejectFriend(notif.id as number)}
                                                                    className="btn-notif btn-notif-reject">
                                                                    {t('Odrzuć')}
                                                                </button>
                                                            </div>
                                                        </div>
                                                    </li>
                                                );
                                            })}
                                        </ul>
                                    </>}
                                    {(rejectedChallenges.length > 0 || missedChallenges.length > 0 || onlineFeed.entries.length > 0) && <>
                                        <p className="notifications-group">{t('Wcześniej')}</p>
                                        <ul className="notifications-list">
                                            {missedChallenges.map(challenge => (
                                                <li key={`MISSED-${challenge.id}`} className="notification-item notification-missed"
                                                    data-unread={!readRejections.has(challenge.id)}>
                                                    <span className="notification-portrait-wrap">
                                                        <UserAvatar className="notification-portrait" username={challenge.challengerUsername} avatar={challenge.challengerAvatar} alt="" />
                                                    </span>
                                                    <div className="notification-body">
                                                        <p className="notification-message">
                                                            <strong>{challenge.challengerUsername}</strong> {t('chce Cię wyzwać, ale dziś nie masz już wolnych walk.')}
                                                        </p>
                                                        <Link className="notification-premium" to="/premium" onClick={() => setIsNotificationsOpen(false)}>{t('Graj bez limitu z Premium')}</Link>
                                                    </div>
                                                    <button type="button" className="notification-online-close"
                                                        aria-label={t('Zamknij powiadomienie o wyzwaniu od {challengerUsername}', { challengerUsername: challenge.challengerUsername })}
                                                        disabled={processedNotifications.includes(`REJECTED-${challenge.id}`)}
                                                        onClick={() => handleDismissRejection(challenge.id)}>
                                                        <i className="fas fa-times" aria-hidden="true"></i>
                                                    </button>
                                                </li>
                                            ))}
                                            {rejectedChallenges.map(challenge => (
                                                <li key={`REJECTED-${challenge.id}`} className="notification-item notification-rejected"
                                                    data-unread={!readRejections.has(challenge.id)}>
                                                    <span className="notification-portrait-wrap">
                                                        <UserAvatar className="notification-portrait" username={challenge.targetUsername} avatar={challenge.targetAvatar} alt="" />
                                                        <span className="notification-rejected-mark" aria-hidden="true"><i className="fas fa-times"></i></span>
                                                    </span>
                                                    <div className="notification-body">
                                                        <p className="notification-message">
                                                            <strong>{challenge.targetUsername}</strong> {t('odrzuca Twoje wyzwanie na pojedynek.')}
                                                        </p>
                                                        <p className="notification-type">{t('Tryb Rankingowy')}</p>
                                                    </div>
                                                    <button type="button" className="notification-online-close"
                                                        aria-label={t('Zamknij powiadomienie: {targetUsername} odrzuca Twoje wyzwanie', { targetUsername: challenge.targetUsername })}
                                                        disabled={processedNotifications.includes(`REJECTED-${challenge.id}`)}
                                                        onClick={() => handleDismissRejection(challenge.id)}>
                                                        <i className="fas fa-times" aria-hidden="true"></i>
                                                    </button>
                                                </li>
                                            ))}
                                            {onlineFeed.entries.map(entry => (
                                                <li key={entry.id} className="notification-online" data-unread={!entry.read}>
                                                    <span className="presence-dot" aria-hidden="true" />
                                                    <span className="notification-online-text">
                                                        <strong>{entry.username}</strong> {t('jest online')}
                                                    </span>
                                                    <time className="notification-online-time" dateTime={new Date(entry.at).toISOString()}>{formatRelativeTimePL(entry.at, now)}</time>
                                                    <button type="button" className="notification-online-close"
                                                        aria-label={t('Zamknij powiadomienie: {username} jest online', { username: entry.username })}
                                                        onClick={() => onlineFeed.dismiss(entry.id)}>
                                                        <i className="fas fa-times" aria-hidden="true"></i>
                                                    </button>
                                                </li>
                                            ))}
                                        </ul>
                                    </>}
                                </div>
                            )}
                        </div>
                    )}
                </div>

                {shop && <Link to="/shop" className="nav-bytes" title={t('Twoje Bajty')} aria-label={t('Twoje Bajty: {balance}. Otwórz Sklep', { balance: shop.balance })}>
                    <BytesAmount amount={shop.balance} />
                </Link>}

                <div className="nav-streak" style={{
                    alignItems: 'center', 
                    gap: '5px', 
                    color: '#ff9800', 
                    fontWeight: 'bold',
                    fontSize: '1.1rem',
                    backgroundColor: 'rgba(255, 152, 0, 0.1)',
                    padding: '5px 10px',
                    borderRadius: '20px',
                    border: '1px solid rgba(255, 152, 0, 0.3)'
                }} title={t('Dni z rzędu')}>
                    <PixelSprite sprite={SPRITES.flame} still={!userData.streak} className={userData.streak ? 'nav-streak-flame' : 'nav-streak-flame is-out'} />
                    <span>{userData.streak || 0}</span>
                </div>

                <div ref={menuRef} className="nav-account">
                  <button type="button" className="nav-account-toggle" data-slot="nav-account"
                    aria-label={t('Menu konta')} aria-expanded={isMenuOpen} onClick={() => setIsMenuOpen(!isMenuOpen)}>
                  <UserAvatar username={userData.username} avatar={userData.avatar} premium={userData.premium}
                    alt={t('User Avatar')}
                    className="avatar" 
                    style={{
                      width: '40px',
                      height: '40px',
                      borderRadius: '50%',
                      cursor: 'pointer',
                      border: '2px solid var(--primary-blue)'
                    }}
                  />
                  </button>
                  {isMenuOpen && (
                    <div className="profile-dropdown">
                      <div className="dropdown-header" style={{ padding: '8px 12px', borderBottom: '1px solid var(--border-color)' }}>
                        <p style={{ margin: 0, fontWeight: 'bold', color: 'var(--text-light)' }}>{userData.username}</p>
                        <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-gray)' }}>{userData.email}</p>
                      </div>
                      <ul style={{ listStyle: 'none', padding: '8px 0 0 0', margin: 0 }}>
                        <li className="dropdown-item">
                          <Link to="/profile" onClick={() => setIsMenuOpen(false)}>
                            <i className="fas fa-user-circle" style={{ marginRight: '10px', width: '15px' }}></i>
                            <span>{t('Profil')}</span>
                          </Link>
                        </li>
                        <li className="dropdown-item">
                          <Link to="/friends" onClick={() => setIsMenuOpen(false)}>
                            <i className="fas fa-users" style={{ marginRight: '10px', width: '15px' }}></i>
                            <span>{t('Znajomi')}</span>
                          </Link>
                        </li>
                        {userData.role === 'ADMIN' && (
                          <li className="dropdown-item">
                            <Link to="/admin" onClick={() => setIsMenuOpen(false)}>
                              <i className="fas fa-user-shield" style={{ marginRight: '10px', width: '15px' }}></i>
                              <span>{t('Panel Admina')}</span>
                            </Link>
                          </li>
                        )}
                        {userData.role === 'EXPERT' && (
                          <li className="dropdown-item">
                            <Link to="/admin/paths" onClick={() => setIsMenuOpen(false)}>
                              <i className="fas fa-user-graduate" style={{ marginRight: '10px', width: '15px' }}></i>
                              <span>{t('Panel Eksperta')}</span>
                            </Link>
                          </li>
                        )}
                        <li className="dropdown-item">
                          <Link to="/settings" onClick={() => setIsMenuOpen(false)}>
                            <i className="fas fa-cog" style={{ marginRight: '10px', width: '15px' }}></i>
                            <span>{t('Ustawienia')}</span>
                          </Link>
                        </li>
                        <li className="dropdown-item">
                          <button onClick={handleLogout}>
                            <i className="fas fa-sign-out-alt" style={{ marginRight: '10px', width: '15px' }}></i>
                            <span>{t('Wyloguj')}</span>
                          </button>
                        </li>
                      </ul>
                    </div>
                  )}
                </div>
              </div>
            ) : isAuthenticated ? (
              <div className="avatar-placeholder" style={{width: '40px', height: '40px', borderRadius: '50%', backgroundColor: '#333'}}></div>
            ) : (
              <>
                <Link to="/login" className="btn btn-text">{t('Zaloguj')}</Link>
                <Link
                  to="/register"
                  className="btn btn-primary nav-join"
                >
                  {t('Dołącz')}
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
