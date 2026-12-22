import { locale, serverText, t } from '../../i18n';
import type { BadgeDto } from '../../types/api';
import { Button } from '../ui/button';
import BadgeIcon from './BadgeIcon';

export default function BadgeShowcase({ badges, selectedIds, own, onEdit }: {
  badges: BadgeDto[]; selectedIds: number[]; own: boolean; onEdit: () => void;
}) {
  const earned = badges.filter(badge => badge.earned);
  const selected = selectedIds.flatMap(id => { const badge = earned.find(item => item.id === id); return badge ? [badge] : []; });
  if (!selected.length) return null;
  return <section className="profile-showcase" aria-labelledby="profile-showcase-title">
    <div className="profile-showcase-heading">
      <h2 id="profile-showcase-title">{t('Wyróżnione osiągnięcia')}</h2>
      {own && <Button variant="ghost" size="sm" onClick={onEdit}>{t('Wybierz odznaki')}</Button>}
    </div>
    <ul className="profile-showcase-grid">{selected.map(badge => <li key={badge.id}>
      <BadgeIcon badge={badge} /><div><h3>{badge.name}</h3><p>{serverText(badge.description)}</p>
        <span>{t('{rarityPercentage}% użytkowników zdobyło tę odznakę', { rarityPercentage: badge.rarityPercentage.toLocaleString(locale, { maximumFractionDigits: 1 }) })}</span></div>
    </li>)}</ul>
  </section>;
}
