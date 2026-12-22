import { t } from '../i18n';
import type { ReactNode } from 'react';
import UserAvatar from './UserAvatar';
import type { AvatarConfig } from '../types/api';
import './InvitationCard.css';
import { ELO_UNIT, formatNumberPL } from '../lib/units';

export type InvitationKind = 'friend' | 'challenge';

function Fighter({ name, avatar, elo, label, own }: { name: string; avatar?: AvatarConfig | null; elo?: number | null; label: string; own?: boolean }) {
  return <span className="invite-fighter">
    <UserAvatar className={own ? 'invite-portrait invite-portrait-own' : 'invite-portrait'} username={name} avatar={avatar} alt="" />
    {elo != null && <span className="invite-elo" aria-label={`${label}: ${elo}`}><b>{formatNumberPL(elo)}</b> {ELO_UNIT}</span>}
  </span>;
}

export default function InvitationCard({ kind, actor, avatar, elo, ownName, ownAvatar, ownElo, busy, failed, onAccept, onReject, children }: {
  kind: InvitationKind; actor: string; avatar?: AvatarConfig | null; elo?: number | null; ownName?: string; ownAvatar?: AvatarConfig | null; ownElo?: number | null;
  busy?: boolean; failed?: boolean; onAccept?: () => void; onReject?: () => void; children?: ReactNode;
}) {
  const challenge = kind === 'challenge';
  return <div className="invite-card" data-kind={kind}>
    {challenge
      ? <div className="invite-duel">
        <Fighter name={actor} avatar={avatar} elo={elo} label={t('Elo {actor}', { actor })} />
        <span className="invite-versus" aria-hidden="true">{t('VS')}</span>
        <Fighter name={ownName ?? t('Ty')} avatar={ownAvatar} elo={ownElo} label={t('Twoje Elo')} own />
      </div>
      : <UserAvatar className="invite-portrait" username={actor} avatar={avatar} alt="" />}
    <div className="invite-copy">
      <p className="invite-line"><strong className="invite-name">{actor}</strong>
        <span>{challenge ? t('wyzywa Cię na pojedynek') : t('chce dodać Cię do znajomych')}</span></p>
      {failed && <p className="invite-error" role="alert">{t('Nie udało się. Spróbuj ponownie albo użyj dzwonka.')}</p>}
      <div className="invite-actions">
        <button type="button" className="invite-accept" disabled={busy} onClick={onAccept}>{challenge ? t('Przyjmij pojedynek') : t('Akceptuj')}</button>
        <button type="button" className="invite-reject" disabled={busy} onClick={onReject}>{t('Odrzuć')}</button>
      </div>
    </div>
    {children}
  </div>;
}
