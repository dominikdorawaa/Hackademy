import { t } from '../../i18n';
import { LeagueIcon } from '../arena/LeagueIcon';
import { leagueFor } from '../arena/leagues';
import { levelFromPoints, rankTitleFromPoints } from '../../lib/level';
import { formatElo } from '../../lib/units';

export default function ProfileRank({ points, elo }: { points: number; elo?: number }) {
  const league = elo === undefined ? null : leagueFor(elo).league;
  return <dl className="profile-rank">
    <div><dt>{t('Ranga nauki')}</dt>
      <dd><strong>{rankTitleFromPoints(points)}</strong><span>{t('Poziom {level}', { level: levelFromPoints(points) })}</span></dd></div>
    {league && <div><dt>{t('Liga areny')}</dt>
      <dd><LeagueIcon league={league} className="profile-rank-league" /><strong>{league.name}</strong><span>{formatElo(elo!)}</span></dd></div>}
  </dl>;
}
