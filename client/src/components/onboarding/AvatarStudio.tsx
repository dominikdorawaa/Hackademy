import { t } from '../../i18n';
import { useId, useRef, useState } from 'react';
import type { CSSProperties, KeyboardEvent, ReactNode } from 'react';
import { Check, Lock } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useShop } from '../../context/ShopContext';
import { formatBytes, isLocked, paidItem } from '../../lib/bytes';
import type { ShopCategory } from '../../types/api';
import { AvatarSprite } from '../arena/avatar/AvatarSprite';
import { useAvatarAtlas, useAvatarPortrait } from '../arena/avatar/useAvatarAtlas';
import { AVATAR_POSES, FINISHER_MOVES, HAIR_STYLES, HAT_STYLES, toAvatarConfig, VICTORY_DANCES } from '../arena/avatar/avatarModel';
import type { Avatar } from '../arena/avatar/avatarModel';
import { AVATAR_ATLASES } from '../arena/avatar/fighters';
import { COLOR_GROUPS, DANCE_OPTIONS, FINISHER_OPTIONS, HAIR_NAMES, HAT_NAMES, OUTFITS, POSE_NAMES } from '../arena/avatar/avatarOptions';
import { danceFrame, dancePreview, finisherFrame, finisherPreview } from '../arena/avatar/movePreviews';
import { ColorChoices } from '../arena/avatar/ColorChoices';
import { ArenaLoader } from '../arena/ArenaLoader';
import './AvatarStudio.css';

export type StudioTab = 'outfit' | 'head' | 'colors' | 'finisher' | 'dance' | 'icon';
const TABS: { id: StudioTab; label: string }[] = [
  { id: 'outfit', label: t('Strój') },
  { id: 'head', label: t('Fryzura i czapka') },
  { id: 'colors', label: t('Kolory') },
  { id: 'finisher', label: 'Finisher' },
  { id: 'dance', label: t('Taniec') },
  { id: 'icon', label: t('Ikona profilu') },
];
type View = 'front' | 'fight';
const VIEWS: { id: View; label: string }[] = [
  { id: 'front', label: t('Przód') },
  { id: 'fight', label: t('W walce') },
];
const LOOK_TABS: StudioTab[] = ['outfit', 'head', 'colors'];
const ATTACK = Array.from({ length: 8 }, (_, column) => 9 + column + 1);

function ShopLock({ category, reference }: { category: ShopCategory; reference: string }) {
  const { shop } = useShop();
  if (!isLocked(shop, category, reference)) return null;
  const price = paidItem(category, reference, shop)?.price ?? 0;
  return <span className="studio-card-lock"><Lock size={14} aria-hidden="true" /><span>{formatBytes(price)}</span><Link to="/shop">{t('Kup w Sklepie')}</Link></span>;
}

function Portrait({ avatar, className }: { avatar: Avatar; className: string }) {
  const portrait = useAvatarPortrait(toAvatarConfig(avatar));
  return portrait ? <img className={className} src={portrait} alt="" /> : <span className={className} aria-hidden="true" />;
}

export function AvatarStudio({ avatar, onChange, reducedMotion, tab, onTab, disabled = false, aside }: {
  avatar: Avatar; onChange: (avatar: Avatar) => void; reducedMotion: boolean; tab: StudioTab; onTab: (tab: StudioTab) => void; disabled?: boolean; aside?: ReactNode;
}) {
  const [view, setView] = useState<View>('front');
  const { shop } = useShop();
  const look = LOOK_TABS.includes(tab);
  const height = AVATAR_ATLASES[avatar.outfit].atlasHeight;
  const atlas = useAvatarAtlas(avatar);
  const id = useId();
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const set = (patch: Partial<Avatar>) => onChange({ ...avatar, ...patch });
  const setColor = (key: keyof Avatar['colors'], value: string) => onChange({ ...avatar, colors: { ...avatar.colors, [key]: value } });
  const moveTab = (event: KeyboardEvent, index: number) => {
    const next = event.key === 'ArrowRight' ? index + 1 : event.key === 'ArrowLeft' ? index - 1 : event.key === 'Home' ? 0 : event.key === 'End' ? TABS.length - 1 : null;
    if (next === null) return;
    event.preventDefault();
    const target = (next + TABS.length) % TABS.length;
    onTab(TABS[target].id);
    tabs.current[target]?.focus();
  };

  return <div className="studio">
    <div className="studio-side">
    <section className="studio-stage-card" aria-label={t('Podgląd awatara')}>
      {look && <div className="studio-views" role="group" aria-label={t('Widok podglądu')}>
        {VIEWS.map(item => <button key={item.id} type="button" aria-pressed={view === item.id} onClick={() => setView(item.id)}>{item.label}</button>)}
      </div>}
      <div className="studio-stage" data-view={look ? view : tab}>
        {!atlas ? <ArenaLoader label={t('Przygotowuję postać')} avatar={toAvatarConfig(avatar)} className="studio-loader" />
          : tab === 'icon' ? <span className="studio-icon-frame"><Portrait avatar={avatar} className="studio-icon" /><span className="sr-only">{t('Ikona profilu, poza: {value}', { value: POSE_NAMES[avatar.pose] })}</span></span>
          : tab === 'finisher' ? <AvatarSprite key={`finisher-${avatar.finisher}`} atlas={atlas.atlas} atlasHeight={height}
            frames={finisherPreview(avatar.finisher, reducedMotion)} frameTime={100} reducedMotion={reducedMotion} label={t('Twój finisher: {name}', { name: FINISHER_OPTIONS[avatar.finisher].name })} />
          : tab === 'dance' ? <AvatarSprite key={`dance-${avatar.dance}`} atlas={atlas.atlas} atlasHeight={height}
            frames={dancePreview(avatar.dance, reducedMotion)} frameTime={110} reducedMotion={reducedMotion} label={t('Twój taniec zwycięstwa: {name}', { name: DANCE_OPTIONS[avatar.dance].name })} />
          : view === 'front' && atlas.front ? <span className="studio-front" role="img" aria-label={t('Twój awatar, widok z przodu')} data-still={reducedMotion || undefined}
            style={{ backgroundImage: `url(${atlas.front})`, '--front-frames': atlas.frontFrames ?? 1 } as CSSProperties} />
          : <AvatarSprite key={avatar.outfit} atlas={atlas.atlas} atlasHeight={height}
            frames={[0, 0, 0, 0, 0, 0, ...ATTACK]} frameTime={110} reducedMotion={reducedMotion} label={t('Twój awatar w walce')} />}
      </div>
      <p className="studio-caption">{OUTFITS.find(outfit => outfit.id === avatar.outfit)?.name} · {HAIR_NAMES[avatar.hair]}{avatar.hat !== 'brak' ? ` · ${HAT_NAMES[avatar.hat]}` : ''}</p>
    </section>
    {aside}
    </div>

    <section className="studio-panel" aria-label={t('Wybór wyglądu')}>
      <div className="studio-tabs" role="tablist" aria-label={t('Kategorie')}>
        {TABS.map((item, index) => <button key={item.id} ref={element => { tabs.current[index] = element; }} type="button" role="tab" id={`${id}-tab-${item.id}`}
          aria-selected={tab === item.id} aria-controls={`${id}-panel`} tabIndex={tab === item.id ? 0 : -1}
          onClick={() => onTab(item.id)} onKeyDown={event => moveTab(event, index)}>{item.label}</button>)}
      </div>
      <fieldset className="studio-options color-choices-area" id={`${id}-panel`} role="tabpanel" aria-labelledby={`${id}-tab-${tab}`} disabled={disabled}>
        {tab === 'outfit' && <div className="studio-cards" role="radiogroup" aria-label={t('Strój')}>
          {OUTFITS.map(outfit => <label key={outfit.id} className="studio-card" data-selected={avatar.outfit === outfit.id} data-locked={isLocked(shop, 'OUTFIT', outfit.id) || undefined}>
            <input type="radio" name={`${id}-outfit`} checked={avatar.outfit === outfit.id} disabled={isLocked(shop, 'OUTFIT', outfit.id)} onChange={() => { if (!isLocked(shop, 'OUTFIT', outfit.id)) set({ outfit: outfit.id }); }} />
            <Portrait avatar={{ ...avatar, outfit: outfit.id, pose: 'przod' }} className="studio-card-portrait" />
            <span className="studio-card-text"><strong>{outfit.name}</strong><small>{outfit.description}</small><ShopLock category="OUTFIT" reference={outfit.id} /></span>
            {avatar.outfit === outfit.id && <Check className="studio-card-check" size={18} aria-hidden="true" />}
          </label>)}
        </div>}

        {tab === 'head' && <div className="studio-head">
          {([['hair', t('Fryzura'), HAIR_STYLES, HAIR_NAMES], ['hat', t('Czapka'), HAT_STYLES, HAT_NAMES]] as const).map(([key, legend, options, names]) => <div key={key} className="studio-group">
            <h3 id={`${id}-${key}`}>{legend}</h3>
            <div className="studio-cards is-compact" role="radiogroup" aria-labelledby={`${id}-${key}`}>
              {options.map(option => <label key={option} className="studio-card" data-selected={avatar[key] === option}>
                <input type="radio" name={`${id}-${key}`} checked={avatar[key] === option} onChange={() => set({ [key]: option } as Partial<Avatar>)} />
                <Portrait avatar={{ ...avatar, [key]: option, ...(key === 'hair' ? { hat: 'brak' } : {}), pose: 'przod' } as Avatar} className="studio-card-portrait" />
                <span className="studio-card-text"><strong>{(names as Record<string, string>)[option]}</strong></span>
              </label>)}
            </div>
          </div>)}
          {avatar.hat !== 'brak' && avatar.hair !== 'brak' && <p className="studio-hint">{t('Pod czapką fryzura jest schowana. Zdejmij czapkę, żeby ją zobaczyć.')}</p>}
        </div>}

        {tab === 'colors' && <div className="studio-colors">
          {COLOR_GROUPS.filter(group => group.key !== 'hat' || avatar.hat !== 'brak').map(group => <ColorChoices key={group.key} legend={group.legend}
            value={avatar.colors[group.key]} options={group.options} presets={group.presets} name={`${id}-${group.key}`} onChange={value => setColor(group.key, value)} />)}
          <p className="studio-hint">{t('Kliknij kolorowy kwadracik, żeby wybrać dowolny kolor z koła.')}</p>
        </div>}

        {tab === 'finisher' && <div className="studio-group">
          <h3 id={`${id}-finisher`}>{t('Cios kończący')}</h3>
          <div className="studio-cards" role="radiogroup" aria-labelledby={`${id}-finisher`}>
            {FINISHER_MOVES.map(move => <label key={move} className="studio-card" data-selected={avatar.finisher === move}>
              <input type="radio" name={`${id}-finisher`} checked={avatar.finisher === move} onChange={() => set({ finisher: move })} />
              <span className="studio-card-portrait studio-card-move" aria-hidden="true">{atlas && <AvatarSprite atlas={atlas.atlas} atlasHeight={height} frames={[finisherFrame(move)]} label="" />}</span>
              <span className="studio-card-text"><strong>{FINISHER_OPTIONS[move].name}</strong><small>{FINISHER_OPTIONS[move].description}</small></span>
              {avatar.finisher === move && <Check className="studio-card-check" size={18} aria-hidden="true" />}
            </label>)}
          </div>
          <p className="studio-hint">{t('Tym ciosem kończysz walkę, gdy Twoje trafienie zbije rywalowi ostatnie HP.')}</p>
        </div>}

        {tab === 'dance' && <div className="studio-group">
          <h3 id={`${id}-dance`}>{t('Taniec zwycięstwa')}</h3>
          <div className="studio-cards" role="radiogroup" aria-labelledby={`${id}-dance`}>
            {VICTORY_DANCES.map(dance => <label key={dance} className="studio-card" data-selected={avatar.dance === dance} data-locked={isLocked(shop, 'DANCE', dance) || undefined}>
              <input type="radio" name={`${id}-dance`} checked={avatar.dance === dance} disabled={isLocked(shop, 'DANCE', dance)} onChange={() => { if (!isLocked(shop, 'DANCE', dance)) set({ dance }); }} />
              <span className="studio-card-portrait studio-card-move" aria-hidden="true">{atlas && <AvatarSprite atlas={atlas.atlas} atlasHeight={height} frames={[danceFrame(dance)]} label="" />}</span>
              <span className="studio-card-text"><strong>{DANCE_OPTIONS[dance].name}</strong><small>{DANCE_OPTIONS[dance].description}</small><ShopLock category="DANCE" reference={dance} /></span>
              {avatar.dance === dance && <Check className="studio-card-check" size={18} aria-hidden="true" />}
            </label>)}
          </div>
          <p className="studio-hint">{t('Ten taniec zobaczy rywal po Twojej wygranej walce.')}</p>
        </div>}

        {tab === 'icon' && <div className="studio-group">
          <h3 id={`${id}-pose`}>{t('Poza na ikonie profilu')}</h3>
          <div className="studio-poses" role="radiogroup" aria-labelledby={`${id}-pose`}>
            {AVATAR_POSES.map(pose => <label key={pose} className="studio-pose" data-selected={avatar.pose === pose}>
              <input type="radio" name={`${id}-pose`} checked={avatar.pose === pose} onChange={() => set({ pose })} />
              <Portrait avatar={{ ...avatar, pose }} className="studio-pose-portrait" />
              <span>{POSE_NAMES[pose]}</span>
            </label>)}
          </div>
          <p className="studio-hint">{t('Tę ikonę zobaczą inni w rankingu, u znajomych, w powiadomieniach i w Arenie.')}</p>
        </div>}
      </fieldset>
    </section>
  </div>;
}
