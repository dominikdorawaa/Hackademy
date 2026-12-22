import { locale, t } from '../i18n';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import UserAvatar from './UserAvatar';
import { PixelSprite, SPRITES } from './PixelSprite';
import { getSummary } from '../services/rankingApi';
import { levelFromPoints, rankTitleFromPoints } from '../lib/level';
import { formatNumberPL } from '../lib/units';
import type { RankingEntry } from '../types/api';
import './LandingRanking.css';

const PODIUM = 3;
const PLACES = 7;

function useRanking() {
  const [ranking, setRanking] = useState<RankingEntry[] | null | 'error'>(null);
  useEffect(() => {
    let active = true;
    getSummary({ sessionKey: null }).then(async response => {
      if (!response.ok) throw new Error('Ranking unavailable');
      const data = await response.json();
      if (active) setRanking(Array.isArray(data?.ranking) ? data.ranking : []);
    }).catch(() => { if (active) setRanking('error'); });
    return () => { active = false; };
  }, []);
  return ranking;
}

function places(ranking: RankingEntry[]) {
  const sorted = ranking.filter(entry => entry.points > 0)
    .sort((a, b) => b.points - a.points || a.username.localeCompare(b.username, locale));
  return Array.from({ length: PLACES }, (_, index) => ({ position: index + 1, entry: sorted[index] ?? null }));
}

const Portrait = ({ entry }: { entry: RankingEntry | null }) => entry
  ? <UserAvatar username={entry.username} avatar={entry.avatar} alt="" /> : <span className="lr-free" />;
const Level = ({ points }: { points: number }) => <small>{t('Poziom {level}', { level: levelFromPoints(points) })}<span className="lr-title"> · {rankTitleFromPoints(points)}</span></small>;
const Score = ({ points }: { points: number }) => <span className="lr-score"><b>{formatNumberPL(points)}</b> XP</span>;

function Board({ ranking }: { ranking: RankingEntry[] }) {
  const all = places(ranking);
  return <div className="lr-board">
    <ol className="lr-podium">
      {all.slice(0, PODIUM).map(({ position, entry }) => <li key={position} className={`place-${position}`}>
        <div className="lr-portrait">
          {position === 1 && <PixelSprite sprite={SPRITES.trophy} still className="lr-trophy" />}
          <Portrait entry={entry} />
          <span className="lr-place">#{position}</span>
        </div>
        <strong>{entry?.username ?? t('Wolne miejsce')}</strong>
        {entry && <><Score points={entry.points} /><Level points={entry.points} /></>}
        <span className="lr-step" aria-hidden="true">{position}</span>
      </li>)}
    </ol>
    <div className="lr-side">
      <ol className="lr-rows" start={PODIUM + 1}>
        {all.slice(PODIUM).map(({ position, entry }) => <li key={position}>
          <span className="lr-row-place">#{position}</span>
          <Portrait entry={entry} />
          <span className="lr-who"><strong>{entry?.username ?? t('Wolne miejsce')}</strong>{entry && <Level points={entry.points} />}</span>
          {entry && <Score points={entry.points} />}
        </li>)}
      </ol>
      <Link to="/register" className="lr-you"><span className="lr-row-place">#?</span><strong>{t('Tu możesz być Ty')}</strong><span>{t('Dołącz do rankingu')}</span></Link>
    </div>
  </div>;
}

export default function LandingRanking() {
  const ranking = useRanking();
  return (
    <section id="leaderboard" className="landing-ranking">
      <div className="hackademy-container">
        <h2>{t('Top hakerzy')}</h2>
        {ranking === 'error' ? <p className="lr-error">{t('Ranking chwilowo się nie wczytuje. Zajrzyj tu za chwilę.')}</p>
          : ranking ? <Board ranking={ranking} /> : <div className="lr-board lr-loading" role="status" aria-label={t('Ładowanie rankingu')} />}
      </div>
    </section>
  );
}
