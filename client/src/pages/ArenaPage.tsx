import { t } from '../i18n';
import UserAvatar from '../components/UserAvatar';
import ProfilePeek from '../components/ProfilePeek';
import * as userApi from '../services/userApi';
import * as arenaApi from '../services/arenaApi';
import * as rankingApi from '../services/rankingApi';
import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useRealtime } from '../context/RealtimeContext';
import { Link } from 'react-router-dom';
import { levelFromPoints } from '../lib/level';
import { LEAGUES, leagueFor, leagueProgress } from '../components/arena/leagues';
import { LeagueIcon } from '../components/arena/LeagueIcon';
import { EloHelp } from '../components/arena/EloHelp';
import { ArenaLoader, ArenaRunner } from '../components/arena/ArenaLoader';
import { FriendRowsSkeleton } from '../components/FriendRowsSkeleton';
import { secondsLeft } from '../components/arena/battle/battleView';
import { useArenaClock } from '../hooks/useArenaClock';
import { useSubscription } from '../hooks/useSubscription';
import { useFriendsOutOfGames } from '../hooks/useFriendsOutOfGames';
import { ArenaGamesLeft, ArenaLimitNote, ArenaLimitReached } from '../components/arena/ArenaDailyLimit';
import { SUBSCRIPTION_REQUIRED } from '../services/subscriptionApi';
import { BugReportButton } from '../components/bugReport/BugReportButton';
import { RecentBattles } from '../components/arena/history/RecentBattles';
import type { DashboardUser, RankingEntry } from '../types/api';
import './UserDashboardPage.css';
import './ArenaPage.css';
import { formatElo, formatNumberPL, formatXp } from '../lib/units';

type ArenaStatus = 'IDLE' | 'QUEUE' | 'GAME' | 'FINISHED';
type FriendChallenge = 'sending' | { error: string };

const FRIENDS_SHOWN = 6;

const ArenaPage = () => {
    const { sessionKey } = useAuth();
    const [userData, setUserData] = useState<DashboardUser | null>(null);
    const [userFailed, setUserFailed] = useState(false);
    const [userAttempt, setUserAttempt] = useState(0);
    const [rank, setRank] = useState<{ status: 'loading' | 'ready' | 'error'; entry: RankingEntry | null }>({ status: 'loading', entry: null });
    const { state: realtime, connected, synchronize, error: realtimeError } = useRealtime();
    const [joiningQueue, setJoiningQueue] = useState(false);
    const gameSession = realtime?.gameSession ?? null;
    const challenges = realtime?.challenges ?? [];
    const status: ArenaStatus = gameSession && gameSession.status !== 'FINISHED' ? 'GAME'
        : realtime?.queued ? 'QUEUE' : 'IDLE';
    const [error, setError] = useState<string | null>(null);
    const friends = realtime?.friends ?? null;
    const friendsFailed = !!realtimeError;
    const headToHead = Object.fromEntries((friends ?? []).map(friend => [friend.username, friend]));
    const statsLoading = !realtime;
    const [friendChallenges, setFriendChallenges] = useState<Record<string, FriendChallenge>>({});
    const outgoing = realtime?.outgoingChallenges ?? [];
    const expired = realtime?.expiredChallenges ?? [];
    const rejected = realtime?.rejectedChallenges ?? [];
    const challengedFriends = outgoing.map(challenge => challenge.targetUsername);
    const serverTime = realtime?.serverTime ?? 0;
    const clock = useArenaClock(serverTime, outgoing.length > 0 || challenges.length > 0);
    const timeLeft = (expiresAt: number) => clock.serverTime === serverTime
        ? secondsLeft(expiresAt, serverTime, clock.receivedAt, clock.now)
        : Math.max(0, Math.ceil((expiresAt - serverTime) / 1000));
    const [processingChallengeId, setProcessingChallengeId] = useState<string | null>(null);
    const [acceptedChallenges, setAcceptedChallenges] = useState<string[]>([]);
    const [challengeError, setChallengeError] = useState<string | null>(null);
    const { subscription, refresh: refreshSubscription } = useSubscription(status);
    const gamesLeft = subscription?.arena.remaining;
    const outOfGames = gamesLeft === 0;
    const missed = realtime?.missedChallenges ?? [];
    const { outOfGames: friendsOutOfGames, refresh: refreshFriendsOutOfGames } = useFriendsOutOfGames((friends ?? []).map(friend => friend.id));

    useEffect(() => {
        let cancelled = false;
        setUserFailed(false);
        setUserData(null);
        userApi.getCurrentUser({ sessionKey })
            .then(response => { if (!response.ok) throw new Error('user'); return response.json(); })
            .then(data => { if (!data) throw new Error('user'); if (!cancelled) setUserData(data); })
            .catch(() => { if (!cancelled) setUserFailed(true); });
        return () => { cancelled = true; };
    }, [sessionKey, userAttempt]);

    useEffect(() => {
        const headers = { sessionKey };
        rankingApi.getMyRank(headers)
            .then(response => { if (!response.ok) throw new Error('ranking'); return response.json(); })
            .then(data => setRank(data ? { status: 'ready', entry: data } : { status: 'error', entry: null }))
            .catch(() => setRank({ status: 'error', entry: null }));

    }, [sessionKey]);

    const handleChallengeFriend = async (username: string) => {
        setFriendChallenges(previous => ({ ...previous, [username]: 'sending' }));
        try {
            const response = await arenaApi.createChallenge({ targetUsername: username }, {sessionKey
            });
            if (response.ok) {
                setFriendChallenges(previous => { const next = { ...previous }; delete next[username]; return next; });
                await synchronize();
            } else {
                const data = await response.json();
                if (data.code === SUBSCRIPTION_REQUIRED) { refreshSubscription(); refreshFriendsOutOfGames(); }
                setFriendChallenges(previous => ({ ...previous, [username]: { error: data.message ?? t('Nie udało się wysłać wyzwania.') } }));
            }
        } catch {
            setFriendChallenges(previous => ({ ...previous, [username]: { error: t('Błąd sieci. Spróbuj ponownie.') } }));
        }
    };

    const handleJoinQueue = async () => {
        if (joiningQueue || !connected || !realtime) return;
        setJoiningQueue(true);
        setError(null);
        try {
            const response = await arenaApi.joinQueue({ sessionKey });
            if (response.ok) {
                setJoiningQueue(false);
                void synchronize();
            } else {
                const data = await response.json();
                if (data.code === SUBSCRIPTION_REQUIRED) refreshSubscription();
                setError(data.message ?? t('Nie udało się dołączyć do kolejki.'));
            }
        } catch {
            setError(t('Błąd sieci. Spróbuj ponownie.'));
        } finally {
            setJoiningQueue(false);
        }
    };

    const handleLeaveQueue = async () => {
        try {
            const response = await arenaApi.leaveQueue({ sessionKey });
            if (!response.ok) throw new Error('Cannot leave queue');
            await synchronize();
        } catch (err) {
            console.error('Error leaving queue', err);
        }
    };

    const handleCancelChallenge = async (challengeId: string) => {
        try {
            const response = await arenaApi.cancelChallenge(challengeId, { sessionKey });
            if (!response.ok) {
                const data = await response.json().catch(() => null);
                setError(data?.message ?? t('Nie udało się cofnąć wyzwania.'));
            }
            await synchronize();
        } catch {
            setError(t('Nie udało się cofnąć wyzwania.'));
        }
    };

    const handleDismissNotice = async (challengeId: string) => {
        try {
            const response = await arenaApi.dismissChallengeNotice(challengeId, { sessionKey });
            if (!response.ok) throw new Error('Cannot dismiss challenge notice');
            await synchronize();
        } catch {
            setError(t('Nie udało się zamknąć komunikatu.'));
        }
    };

    const handleAcceptChallenge = async (challengeId: string) => {
        if (processingChallengeId === challengeId || acceptedChallenges.includes(challengeId)) return;
        setProcessingChallengeId(challengeId);
        setChallengeError(null);
        try {
            const response = await arenaApi.acceptChallenge(challengeId, { sessionKey });
            if (response.ok) {
                setAcceptedChallenges(prev => [...prev, challengeId]);
                await synchronize();
            } else {
                const data = await response.json();
                if (data.code === SUBSCRIPTION_REQUIRED) refreshSubscription();
                setChallengeError(data.message ?? t('Nie udało się przyjąć wyzwania.'));
            }
        } catch {
            setChallengeError(t('Błąd sieci. Spróbuj ponownie.'));
        } finally {
            setProcessingChallengeId(null);
        }
    };

    const handleRejectChallenge = async (challengeId: string) => {
        if (processingChallengeId === challengeId) return;
        setProcessingChallengeId(challengeId);
        try {
            const response = await arenaApi.rejectChallenge(challengeId, { sessionKey });
            if (!response.ok) throw new Error('Cannot reject challenge');
            await synchronize();
        } catch (err) {
            console.error('Error rejecting challenge', err);
        } finally {
            setProcessingChallengeId(null);
        }
    };

    if (!userData) return <div className="user-dashboard"><div className="ud-shell arena-pending">{userFailed ? <div className="arena-pending-error">
        <p role="alert" className="arena-error">{t('Nie udało się wczytać Twojego konta.')}</p>
        <button type="button" className="ud-btn ud-btn-solid" onClick={() => setUserAttempt(attempt => attempt + 1)}>{t('Spróbuj ponownie')}</button>
    </div> : <ArenaLoader label={t('Ładowanie Areny')} />}</div></div>;

    const offline = !connected || !realtime;
    const myRank = rank.entry;
    const known = rank.status === 'ready' && myRank !== null;
    const elo = myRank?.elo ?? 0;
    const opponent = gameSession ? (gameSession.player1Id === userData.id ? gameSession.player2Username : gameSession.player1Username) : '';
    const searching = status === 'QUEUE' || joiningQueue;
    const { league, next } = leagueFor(elo);
    const rankLabel = !known ? (rank.status === 'loading' ? t('Wczytuję Elo…') : t('Nie udało się wczytać Elo')) : myRank.rankElo ? t('#{rankElo} w rankingu Elo', { rankElo: myRank.rankElo }) : t('Poza rankingiem Elo');
    const headline = status === 'GAME' ? t('Walka trwa') : searching ? t('Szukamy rywala') : t('Wejdź na arenę');

    return (
        <div className="user-dashboard arena-page" id="arena">
            <div className="ud-shell">
                <div className="ud-main">
                    <section className="arena-hero" aria-labelledby="arena-title" style={{ '--league': known ? league.color : 'var(--ud-track)' } as React.CSSProperties}>
                        <div className="arena-card" data-tour="arena-card">
                            <div className="arena-card-top">
                                {known && <span className="arena-league"><LeagueIcon league={league} glint />{t('Liga {name}', { name: league.name })}</span>}
                                <span className="arena-card-rank" role={known ? undefined : "status"}>{rankLabel}</span>
                            </div>
                            <Link className="arena-card-portrait-edit" to="/arena/avatar" aria-label={t('Zmień swój awatar')}>
                                <UserAvatar className="arena-card-portrait" username={userData.username} avatar={userData.avatar} premium={userData.premium} alt="" />
                            </Link>
                            <p className="arena-card-name">{userData.username}</p>
                            <p className="arena-card-elo">
                                <span className="arena-card-number">{known ? formatNumberPL(elo) : '–'}</span>
                                <EloHelp />
                            </p>
                            {!known ? (
                                <p className="arena-card-next">{rank.status === 'loading' ? t('Za chwilę zobaczysz swoją ligę.') : t('Odśwież stronę, żeby spróbować ponownie.')}</p>
                            ) : next ? (
                                <div className="arena-card-next">
                                    <div className="ud-meter" role="progressbar" aria-label={t('Postęp do ligi {name}', { name: next.name })} aria-valuemin={league.min} aria-valuemax={next.min} aria-valuenow={elo}>
                                        <span style={{ '--ud-fill': leagueProgress(elo) } as React.CSSProperties} />
                                    </div>
                                    <p>{t('Do ligi {name} brakuje Ci {elo}.', { name: next.name, elo: formatElo(next.min - elo) })}</p>
                                </div>
                            ) : (
                                <p className="arena-card-next">{t('Najwyższa liga. Broń swojego miejsca.')}</p>
                            )}
                        </div>
                        <div className="arena-hero-main">
                        <div className="arena-console-copy" data-tour="arena-play">
                            <p className="arena-kicker">{t('Tryb rankingowy')}</p>
                            <h1 id="arena-title" className="arena-title">{headline}</h1>
                            {status === 'GAME' && gameSession ? (
                                <p role="status">{t('Masz trwający mecz z {opponent}.', { opponent })}</p>
                            ) : searching ? (
                                <div className="arena-search">
                                    <ArenaRunner avatar={userData.avatar} className="arena-search-runner" />
                                    <p role="status" aria-live="polite" className="arena-waiting">
                                        {joiningQueue && status !== 'QUEUE' ? t('Dołączanie do kolejki...') : t('Szukanie przeciwnika...')}
                                    </p>
                                </div>
                            ) : (
                                <p>{t('Twój awatar staje do walki na pytania z cyberbezpieczeństwa. Każda dobra odpowiedź to cios w rywala, a wygrana zabiera mu Elo.')}</p>
                            )}
                            {status !== 'GAME' && rejected.length > 0 && (
                                <ul className="arena-rejected" aria-label={t('Odrzucone wyzwania')}>
                                    {rejected.map(challenge => {
                                        const retry = friendChallenges[challenge.targetUsername];
                                        return (
                                            <li key={challenge.id} className="arena-rejected-card">
                                                <UserAvatar className="arena-rejected-avatar" username={challenge.targetUsername} avatar={challenge.targetAvatar} alt="" />
                                                <div className="arena-rejected-copy">
                                                    <p className="arena-rejected-title">{t('Wyzwanie odrzucone')}</p>
                                                    <p><strong>{challenge.targetUsername}</strong> {t('odrzuca Twoje wyzwanie na pojedynek.')}</p>
                                                    {retry && typeof retry === 'object' && <p role="alert" className="arena-rejected-error">{retry.error}</p>}
                                                </div>
                                                <div className="arena-rejected-actions">
                                                    <button type="button" className="ud-btn ud-btn-small" onClick={() => handleChallengeFriend(challenge.targetUsername)}
                                                        disabled={offline || outOfGames || retry === 'sending'}>
                                                        {retry === 'sending' ? t('Wysyłam…') : t('Wyzwij ponownie')}
                                                    </button>
                                                    <button type="button" className="arena-rejected-close" aria-label={t('Zamknij powiadomienie o odrzuceniu przez {targetUsername}', { targetUsername: challenge.targetUsername })}
                                                        onClick={() => handleDismissNotice(challenge.id)}>
                                                        <i className="fas fa-times" aria-hidden="true"></i>
                                                    </button>
                                                </div>
                                            </li>
                                        );
                                    })}
                                </ul>
                            )}
                            {status !== 'GAME' && missed.length > 0 && (
                                <ul className="arena-rejected" aria-label={t('Wyzwania, których nie można było przyjąć')}>
                                    {missed.map(challenge => (
                                        <li key={challenge.id} className="arena-rejected-card arena-missed-card">
                                            <UserAvatar className="arena-rejected-avatar" username={challenge.challengerUsername} avatar={challenge.challengerAvatar} alt="" />
                                            <div className="arena-rejected-copy">
                                                <p className="arena-rejected-title">{t('Nieodebrane wyzwanie')}</p>
                                                <p><strong>{challenge.challengerUsername}</strong> {t('chce Cię wyzwać, ale dziś nie masz już wolnych walk.')}</p>
                                                <Link className="arena-games-premium" to="/premium">{t('Graj bez limitu z Premium')}</Link>
                                            </div>
                                            <div className="arena-rejected-actions">
                                                <button type="button" className="arena-rejected-close" aria-label={t('Zamknij powiadomienie o wyzwaniu od {challengerUsername}', { challengerUsername: challenge.challengerUsername })}
                                                    onClick={() => handleDismissNotice(challenge.id)}>
                                                    <i className="fas fa-times" aria-hidden="true"></i>
                                                </button>
                                            </div>
                                        </li>
                                    ))}
                                </ul>
                            )}
                            {status !== 'GAME' && outgoing.length + expired.length > 0 && (
                                <ul className="arena-sent" aria-label={t('Wysłane wyzwania')}>
                                    {outgoing.map(challenge => (
                                        <li key={challenge.id}>
                                            <span className="arena-pulse" aria-hidden="true" />
                                            <span>{t('Czekasz na odpowiedź od')} <strong>{challenge.targetUsername}</strong></span>
                                            <span className="arena-sent-left">{t('wygasa za {timeLeft} s', { timeLeft: timeLeft(challenge.expiresAt) })}</span>
                                            <button type="button" className="ud-link" onClick={() => handleCancelChallenge(challenge.id)}>{t('Cofnij')}</button>
                                        </li>
                                    ))}
                                    {expired.map(challenge => (
                                        <li key={challenge.id} className="arena-sent-closed">
                                            <span className="arena-sent-mark" aria-hidden="true" />
                                            <span>{t('Wyzwanie dla')} <strong>{challenge.targetUsername}</strong> {t('wygasło bez odpowiedzi.')}</span>
                                            <button type="button" className="ud-link" onClick={() => handleDismissNotice(challenge.id)}>{t('Zamknij')}</button>
                                        </li>
                                    ))}
                                </ul>
                            )}
                            {offline && <p role="status" className="arena-note">{t('Łączenie z Areną. Poczekaj na połączenie z serwerem.')}</p>}
                            {error && <p role="alert" className="arena-error">{error}</p>}
                        </div>
                        <ol className="arena-ladder" aria-label={t('Ligi Areny')} data-tour="arena-ladder">
                            {LEAGUES.map(item => (
                                <li key={item.name} className={!known ? undefined : item === league ? "is-current" : elo >= item.min ? "is-reached" : undefined} style={{ '--tier': item.color } as React.CSSProperties} aria-current={known && item === league ? "true" : undefined}>
                                    <LeagueIcon league={item} className="arena-ladder-icon" glint={known && item === league} />
                                    <span className="arena-ladder-bar" aria-hidden="true" />
                                    <span className="arena-ladder-name">{item.name}</span>
                                    <span className="arena-ladder-min">{item.min === 0 ? "start" : t('od {min}', { min: formatElo(item.min) })}</span>
                                </li>
                            ))}
                        </ol>
                        <div className="arena-console-actions">
                            {status === 'GAME' && gameSession ? (
                                <Link className="ud-btn arena-go" to={`/arena/battle/${gameSession.id}`}>{t('Wróć do walki')}</Link>
                            ) : status === 'QUEUE' || joiningQueue ? (
                                <button type="button" className="ud-btn ud-btn-quiet" onClick={handleLeaveQueue} disabled={joiningQueue && status !== 'QUEUE'}>{t('Anuluj')}</button>
                            ) : outOfGames && subscription ? (
                                <ArenaLimitReached limit={subscription.arena.dailyLimit} />
                            ) : (
                                <button type="button" className="ud-btn arena-go" onClick={handleJoinQueue} disabled={offline}>{t('Znajdź przeciwnika')}</button>
                            )}
                            {typeof gamesLeft === 'number' && !outOfGames && subscription && status !== 'GAME' && (
                                <ArenaGamesLeft left={gamesLeft} limit={subscription.arena.dailyLimit} />
                            )}
                        </div>
                        </div>
                    </section>

                    {challenges.length > 0 && (
                        <section className="ud-panel" aria-labelledby="arena-challenges-title">
                            <div className="ud-section-head">
                                <h2 id="arena-challenges-title">{t('Otrzymane wyzwania ({count})', { count: challenges.length })}</h2>
                            </div>
                            <ul className="ud-friend-list">
                                {challenges.map(challenge => {
                                    const accepted = acceptedChallenges.includes(challenge.id);
                                    const busy = processingChallengeId === challenge.id;
                                    return (
                                        <li key={challenge.id} className="ud-friend arena-challenge">
                                            <UserAvatar className="ud-friend-avatar" username={challenge.challengerUsername} avatar={challenge.challengerAvatar} alt="" />
                                            <span className="ud-friend-who">
                                                <ProfilePeek className="ud-friend-name" username={challenge.challengerUsername} sessionKey={sessionKey} />
                                                <span className="ud-friend-xp">{challenge.challengerElo != null && <><b>{formatElo(challenge.challengerElo)}</b> · </>}{t('Wyzywa Cię na pojedynek, wygasa za {timeLeft} s', { timeLeft: timeLeft(challenge.expiresAt) })}</span>
                                            </span>
                                            <span className="ud-friend-act arena-challenge-act">
                                                {!accepted && (
                                                    <button type="button" className="ud-btn ud-btn-small arena-reject" onClick={() => handleRejectChallenge(challenge.id)} disabled={busy}>{t('Odrzuć')}</button>
                                                )}
                                                <button type="button" className="ud-btn ud-btn-small ud-btn-solid" onClick={() => handleAcceptChallenge(challenge.id)} disabled={busy || accepted || outOfGames}>
                                                    {accepted ? t('Zaakceptowano') : t('Akceptuj')}
                                                </button>
                                            </span>
                                        </li>
                                    );
                                })}
                            </ul>
                            {challengeError && <p role="alert" className="arena-error">{challengeError}</p>}
                            {outOfGames && <ArenaLimitNote />}
                        </section>
                    )}

                    <RecentBattles sessionKey={sessionKey} refreshKey={status} />
                </div>

                <aside className="ud-board arena-board" aria-label={t('Znajomi i zasady')}>
                    <section className="arena-board-friends" aria-labelledby="arena-friends-title" data-tour="arena-friends">
                        <div className="ud-section-head">
                            <h2 id="arena-friends-title">{t('Wyzwij znajomego')}</h2>
                            {friends && friends.length > 0 && <Link className="ud-link" to="/friends">{t('Wszyscy znajomi ({count})', { count: friends.length })}</Link>}
                        </div>
                        {outOfGames && <ArenaLimitNote />}
                        {friendsFailed ? (
                            <p className="ud-empty">{t('Nie udało się wczytać znajomych. Odśwież stronę, żeby spróbować ponownie.')}</p>
                        ) : friends === null ? (
                            <FriendRowsSkeleton />
                        ) : friends.length === 0 ? (
                            <p className="ud-empty">{t('Nie masz jeszcze znajomych. Dodaj kogoś z rankingu, a potem wyzwij go tutaj na pojedynek.')}</p>
                        ) : (
                            <ul className="ud-friend-list">
                                {friends.slice(0, FRIENDS_SHOWN).map(friend => {
                                    const h2h = headToHead[friend.username];
                                    const record = h2h && h2h.winsAgainst !== undefined ? h2h : null;
                                    const played = record ? (record.winsAgainst ?? 0) + (record.lossesAgainst ?? 0) : 0;
                                    const state = friendChallenges[friend.username];
                                    const sent = challengedFriends.includes(friend.username);
                                    return (
                                        <li key={friend.id} className="ud-friend">
                                            <UserAvatar className="ud-friend-avatar" username={friend.username} avatar={friend.avatar} alt="" />
                                            <span className="ud-friend-who">
                                                <ProfilePeek className="ud-friend-name" username={friend.username} sessionKey={sessionKey} />
                                                <span className="ud-friend-xp">{t('{points}, poziom {level}', { points: formatXp(friend.points), level: levelFromPoints(friend.points) })}</span>
                                            </span>
                                            <span className="ud-friend-h2h">
                                                {record ? (played > 0 ? <>{t('Bilans')} <strong>{record.winsAgainst}:{record.lossesAgainst}</strong></> : t('Jeszcze bez pojedynku')) : h2h === undefined && statsLoading ? t('Wczytuję bilans…') : t('Bilans niedostępny')}
                                            </span>
                                            <span className="ud-friend-act">
                                                {sent ? (
                                                    <span className="ud-friend-sent">{t('Wyzwanie wysłane')}</span>
                                                ) : friendsOutOfGames.has(friend.id) ? (
                                                    <span className="ud-friend-sent arena-friend-tired">{t('Bez walk na dziś')}</span>
                                                ) : (
                                                    <button type="button" className="ud-btn ud-btn-small" onClick={() => handleChallengeFriend(friend.username)}
                                                        disabled={offline || outOfGames || status === 'GAME' || state === 'sending'}>
                                                        {state === 'sending' ? t('Wysyłam…') : t('Wyzwij')}
                                                    </button>
                                                )}
                                            </span>
                                            {state && typeof state === 'object' && <p className="ud-friend-error">{state.error}</p>}
                                        </li>
                                    );
                                })}
                            </ul>
                        )}
                    </section>
                    <section aria-labelledby="arena-rules-title" data-tour="arena-rules">
                        <h2 id="arena-rules-title" className="arena-board-title">{t('Zasady pojedynków rankingowych')}</h2>
                        <ol className="arena-rules">
                            <li>{t('Twój awatar staje do walki z rywalem z kolejki albo z wyzwanym znajomym. Każdy zaczyna ze 100 HP.')}</li>
                            <li>{t('W każdej z 10 rund oboje dostajecie to samo pytanie z cyberbezpieczeństwa i wybieracie jedną z czterech odpowiedzi w 15 sekund.')}</li>
                            <li>{t('Poprawna odpowiedź zadaje 20 HP przed pierwszą sekundą i o 1 HP mniej za każdą pełną sekundę. Zła odpowiedź nie zadaje obrażeń.')}</li>
                            <li>{t('Wygrywa nokaut albo więcej HP po 10 rundach. Remis nie zmienia Elo, a poddanie lub 30 sekund nieobecności w walce to porażka.')}</li>
                            <li>{t('Gdy ktoś opuści walkę lub straci połączenie, pojedynek staje na maksymalnie 10 sekund. Każdy gracz ma jedną pauzę na mecz, a jej czas wlicza się do tych 30 sekund. Gdy oboje są nieobecni przez 30 sekund, mecz jest anulowany bez zmiany Elo.')}</li>
                        </ol>
                        <Link className="ud-link" to="/ranking">{t('Pełny ranking')}</Link>
                        <div className="arena-report">
                            <p>{t('Coś nie działa na arenie?')}</p>
                            <BugReportButton labelled className="ud-btn ud-btn-small" context={{ source: 'ARENA', gameId: gameSession?.id }} />
                        </div>
                    </section>
                </aside>
            </div>
        </div>
    );
};

export default ArenaPage;
