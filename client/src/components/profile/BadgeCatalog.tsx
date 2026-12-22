import { locale, serverText, t } from '../../i18n';
import ProfileIcon from './ProfileIcon';
import { useEffect, useRef, useState } from 'react';
import type { BadgeDto } from '../../types/api';
import { Button } from '../ui/button';
import BadgeIcon, { AchievementGlyph } from './BadgeIcon';
import BadgeProgress from './BadgeProgress';
import type { BadgeFilter } from './ProfileBadges';

const PAGE_SIZE = 6;

export function pageSlots(current: number, count: number): (number | 'gap')[] {
  if (count <= 7) return Array.from({ length: count }, (_, index) => index);
  if (current < 4) return [0, 1, 2, 3, 4, 'gap', count - 1];
  if (current > count - 5) return [0, 'gap', count - 5, count - 4, count - 3, count - 2, count - 1];
  return [0, 'gap', current - 1, current, current + 1, 'gap', count - 1];
}

export default function BadgeCatalog({ badges, initialFilter, own, onClose }: {
  badges: BadgeDto[];
  initialFilter: BadgeFilter;
  own: boolean;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const pagination = useRef<HTMLElement>(null);
  const focusCurrentPage = useRef(false);
  const [view, setView] = useState<'personal' | 'global'>('personal');
  const [filter, setFilter] = useState(initialFilter);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const earnedCount = badges.filter(badge => badge.earned).length;
  const percent = Math.round(earnedCount / badges.length * 100);
  const query = search.trim().toLocaleLowerCase(locale);
  const filtered = badges.filter(badge =>
    (view === 'global' || filter === 'all' || (filter === 'earned' ? badge.earned : !badge.earned)) &&
    `${badge.name} ${serverText(badge.description)}`.toLocaleLowerCase(locale).includes(query),
  ).sort((a, b) => view === 'global'
    ? b.rarityPercentage - a.rarityPercentage || a.id - b.id
    : Number(b.earned) - Number(a.earned) || (b.earnedAt ?? '').localeCompare(a.earnedAt ?? '') || a.id - b.id,
  );
  const pageCount = Math.ceil(filtered.length / PAGE_SIZE);
  const currentPage = Math.min(page, Math.max(0, pageCount - 1));
  const start = currentPage * PAGE_SIZE;

  useEffect(() => {
    const element = dialog.current!;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    element.showModal();
    return () => {
      element.close();
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  useEffect(() => {
    if (!focusCurrentPage.current) return;
    focusCurrentPage.current = false;
    pagination.current?.querySelector<HTMLButtonElement>('[aria-current="page"]')?.focus();
  }, [currentPage]);

  function switchView(next: 'personal' | 'global') {
    setView(next); setPage(0);
  }

  function step(next: number) {
    focusCurrentPage.current = next === 0 || next === pageCount - 1;
    setPage(next);
  }

  return <dialog ref={dialog} className="badge-catalog" aria-labelledby="badge-catalog-title"
    onCancel={event => { event.preventDefault(); onClose(); }}
    onClick={event => { if (event.target === event.currentTarget) onClose(); }}>
    <header className="badge-catalog-header">
      <div className="badge-catalog-title-row">
        <h2 id="badge-catalog-title"><AchievementGlyph /> {t('Osiągnięcia Hackademy')}</h2>
        <Button variant="ghost" size="sm" aria-label={t('Zamknij osiągnięcia')} onClick={onClose}>
          <ProfileIcon kind="close" weight="bold" />
        </Button>
      </div>
      <div className="badge-catalog-progress">
        <p>{t('Zdobyto')} <strong>{t('{part} z {total}', { part: earnedCount, total: badges.length })}</strong> {t('osiągnięć')} <span>({percent}%)</span></p>
        <progress aria-label={t('Zdobyte osiągnięcia')} max={badges.length} value={earnedCount} />
      </div>
      <div className="badge-catalog-tabs" role="tablist" aria-label={t('Widok osiągnięć')}>
        <button role="tab" id="badge-personal-tab" aria-controls="badge-catalog-panel" aria-selected={view === 'personal'}
          tabIndex={view === 'personal' ? 0 : -1} onClick={() => switchView('personal')}
          onKeyDown={event => { if (['ArrowLeft', 'ArrowRight'].includes(event.key)) { event.preventDefault(); switchView('global'); document.getElementById('badge-global-tab')?.focus(); } }}>
          {own ? t('Moje osiągnięcia') : t('Osiągnięcia użytkownika')}
        </button>
        <button role="tab" id="badge-global-tab" aria-controls="badge-catalog-panel" aria-selected={view === 'global'}
          tabIndex={view === 'global' ? 0 : -1} onClick={() => switchView('global')}
          onKeyDown={event => { if (['ArrowLeft', 'ArrowRight'].includes(event.key)) { event.preventDefault(); switchView('personal'); document.getElementById('badge-personal-tab')?.focus(); } }}>
          {t('Osiągnięcia globalne')}
        </button>
      </div>
    </header>
    <div className="badge-catalog-body" id="badge-catalog-panel" role="tabpanel"
      aria-labelledby={view === 'personal' ? 'badge-personal-tab' : 'badge-global-tab'}>
      <div className="badge-catalog-toolbar">
        <input type="search" aria-label={t('Szukaj osiągnięć')} placeholder={t('Szukaj osiągnięcia…')} value={search}
          onChange={event => { setSearch(event.target.value); setPage(0); }} />
        {view === 'personal' ? <select aria-label={t('Filtr odznak')} value={filter}
          onChange={event => { setFilter(event.target.value as BadgeFilter); setPage(0); }}>
          <option value="all">{t('Wszystkie ({count})', { count: badges.length })}</option>
          <option value="earned">{t('Zdobyte ({earnedCount})', { earnedCount })}</option>
          <option value="locked">{t('Do zdobycia ({value})', { value: badges.length - earnedCount })}</option>
        </select> : <p>{t('Od najczęściej zdobywanych')}</p>}
      </div>
      {filtered.length ? <ul className="badge-catalog-list" aria-label={t('Lista odznak')}>
        {filtered.slice(start, start + PAGE_SIZE).map(badge => <li key={badge.id} className="badge-catalog-item">
          <BadgeIcon badge={view === 'global' ? { ...badge, earned: true } : badge} showStatus={view === 'personal'} />
          <div className="badge-catalog-item-copy">
            <h3>{badge.name}</h3>
            <p>{serverText(badge.description)}</p>
            <span>{t('{rarityPercentage}% graczy zdobyło to osiągnięcie', { rarityPercentage: badge.rarityPercentage.toLocaleString(locale, { maximumFractionDigits: 1 }) })}</span>
          </div>
          <div className="badge-catalog-item-status">
            {view === 'global' ? <>
              <strong>{badge.rarityPercentage.toLocaleString(locale, { maximumFractionDigits: 1 })}%</strong>
              <progress max={100} value={badge.rarityPercentage} aria-label={t('Popularność: {name}', { name: badge.name })} />
            </> : badge.earned ? <>
              <span className="badge-catalog-unlocked">{t('Zdobyta')}</span>
              {badge.earnedAt && <time dateTime={badge.earnedAt}>{t('Odblokowano: {value}', { value: new Date(badge.earnedAt).toLocaleString(locale, { dateStyle: 'medium', timeStyle: 'short' }) })}</time>}
            </> : <span>{t('Do zdobycia')}</span>}
            {view === 'personal' && <BadgeProgress badge={badge} />}
          </div>
        </li>)}
      </ul> : <p role="status" className="profile-muted">{t('Brak osiągnięć pasujących do wyszukiwania i filtra.')}</p>}
      {pageCount > 1 && <nav ref={pagination} className="profile-badge-pagination" aria-label={t('Strony odznak')}>
        <p className="profile-muted" aria-live="polite">{t('{value}–{min} z {count} odznak', { value: start + 1, min: Math.min(start + PAGE_SIZE, filtered.length), count: filtered.length })}</p>
        <div className="profile-badge-page-controls">
          <Button variant="outline" size="sm" disabled={currentPage === 0} aria-label={t('Poprzednia strona odznak')} onClick={() => step(currentPage - 1)}>
            <ProfileIcon kind="left" weight="bold" />
          </Button>
          <ol className="profile-badge-pages">{pageSlots(currentPage, pageCount).map((slot, index) => slot === 'gap'
            ? <li key={`gap-${index}`} className="profile-badge-page-gap" aria-hidden="true">…</li>
            : <li key={slot}><Button variant={slot === currentPage ? 'default' : 'outline'} size="sm" className="min-w-8 px-2 max-sm:min-w-7 max-sm:px-1"
              aria-label={t('Strona {value} z {pageCount}', { value: slot + 1, pageCount })} aria-current={slot === currentPage ? 'page' : undefined}
              onClick={() => setPage(slot)}>{slot + 1}</Button></li>)}</ol>
          <Button variant="outline" size="sm" disabled={currentPage === pageCount - 1} aria-label={t('Następna strona odznak')} onClick={() => step(currentPage + 1)}>
            <ProfileIcon kind="right" weight="bold" />
          </Button>
        </div>
      </nav>}
    </div>
  </dialog>;
}
