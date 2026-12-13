import { useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { Check } from 'lucide-react';
import UserAvatar from './UserAvatar';
import { DUEL_FIGHTERS } from './LandingDuel';
import { AvatarSprite } from './arena/avatar/AvatarSprite';
import { AVATAR_ATLASES, RUN_FRAME_TIME, runFrames, victoryDance } from './arena/avatar/fighters';
import { DEFAULT_AVATAR, toAvatarConfig } from './arena/avatar/avatarModel';
import type { Avatar } from './arena/avatar/avatarModel';
import { useAvatarAtlas } from './arena/avatar/useAvatarAtlas';
import ProfileIcon from './profile/ProfileIcon';
import type { ProfileIconKind } from './profile/ProfileIcon';
import { levelFromPoints } from '../lib/level';
import { useSteps } from './landingMotion';
import './LandingSteps.css';

const ME = DUEL_FIGHTERS.me;
const STANDING = [73];
const GUARD = [0];
const SCENES = ['avatar', 'learn', 'ranking'];
export const FLAG = 'flag{witaj_w_grze}';

const LOOKS: Avatar[] = [
  { ...DEFAULT_AVATAR, outfit: 'baza', hair: 'irokez', colors: { ...DEFAULT_AVATAR.colors, hair: 'rude', skin: 'oliwkowa', top: 'turkusowy', bottom: 'grafitowy' } },
  { ...DEFAULT_AVATAR, outfit: 'dres', hair: 'kucyk', colors: { ...DEFAULT_AVATAR.colors, hair: 'brazowe', top: 'czerwony', bottom: 'granatowy' } },
  { ...DEFAULT_AVATAR, outfit: 'bluza', hair: 'krotkie', hat: 'czapka', colors: { ...DEFAULT_AVATAR.colors, top: 'piaskowy', bottom: 'granatowy', hat: 'turkusowy' } },
  ME,
];
const CHOSEN = LOOKS.length - 1;

export const ACTS = [
  { title: 'Tworzysz postać', text: 'Wybierasz strój, fryzurę i kolory.' },
  { title: 'Zdobywasz nią XP', text: 'Za każdą flagę wpadają punkty do kolejnego poziomu.' },
  { title: 'Zbierasz odznaki', text: 'Za zadania, passę i znajomych. Pokażesz je w profilu.' },
];

// Four real badges, in the order a new player tends to earn them.
export const BADGES: { name: string; text: string; icon: ProfileIconKind }[] = [
  { name: 'Hello World', text: 'Pierwsze zadanie', icon: 'terminal' },
  { name: 'Streak Novice', text: '3 dni z rzędu', icon: 'flame' },
  { name: 'Social Butterfly', text: 'Pierwszy znajomy', icon: 'network' },
  { name: 'Script Kiddie', text: '100 XP', icon: 'code' },
];

interface Beat { act: number; ms: number; look?: number; run?: boolean; flag?: 'typing' | 'accepted'; badges?: number; gain?: string; xp?: number }
// Outfits first, then a run to the campus for a flag and on to the trophy hall for badges.
export const BEATS: Beat[] = [
  { act: 0, look: 0, ms: 1100 }, { act: 0, look: 1, ms: 1100 }, { act: 0, look: 2, ms: 1100 }, { act: 0, ms: 1700 },
  { act: 1, run: true, ms: 1000 }, { act: 1, flag: 'typing', ms: 2600 }, { act: 1, flag: 'accepted', gain: '+50 XP', xp: 50, ms: 3000 },
  { act: 2, run: true, badges: 0, xp: 50, ms: 1000 }, { act: 2, badges: 1, xp: 50, ms: 650 },
  { act: 2, badges: 2, xp: 50, ms: 650 }, { act: 2, badges: 3, xp: 50, ms: 650 }, { act: 2, badges: 4, xp: 100, ms: 4000 },
];
const BEATS_MS = BEATS.map(beat => beat.ms);
const firstOf = (act: number) => BEATS.findIndex(beat => beat.act === act);
const lastOf = (act: number) => firstOf(act) + BEATS.filter(beat => beat.act === act).length - 1;

function Figure({ look, frames, frameTime, still, hidden }: { look: Avatar; frames: number[]; frameTime?: number; still: boolean; hidden: boolean }) {
  const atlas = useAvatarAtlas(look);
  return (
    <div className="landing-steps-figure" hidden={hidden}>
      {atlas && <AvatarSprite key={frames.join()} atlas={atlas.atlas} atlasHeight={AVATAR_ATLASES[look.outfit].atlasHeight} frames={frames} frameTime={frameTime} reducedMotion={still} label="" />}
    </div>
  );
}

export default function LandingSteps() {
  const ref = useRef<HTMLDivElement>(null);
  const { step, picked, still, go } = useSteps(BEATS_MS, ref, lastOf(0));
  const [cameFrom, setCameFrom] = useState(0);
  const { act, look = CHOSEN, run, flag, badges, gain, xp = 0 } = BEATS[step];
  useEffect(() => {
    SCENES.forEach(scene => { new Image().src = `/assets/scenery/${scene}-dark.webp`; });
  }, []);

  const pick = (choice: number) => {
    setCameFrom(act);
    go(firstOf(choice), lastOf(choice));
  };
  const frames = run ? runFrames(AVATAR_ATLASES[ME.outfit].run) : act === 1 ? GUARD
    : badges === BADGES.length && !still ? victoryDance('crab').loop : STANDING;
  const earned = badges ? BADGES[badges - 1] : null;

  return (
    <section id="steps" className="landing-steps">
      <div className="hackademy-container">
        <h2>Jak to działa?</h2>
        <div ref={ref} className="landing-steps-screen">
          <div className="landing-steps-world" data-act={act} aria-hidden="true">
            {SCENES.map(scene => <div key={scene} className={`is-${scene}`} />)}
          </div>
          <div className="landing-steps-player" data-back={(run && picked && cameFrom > act) || undefined} aria-hidden="true">
            {LOOKS.map((item, index) => <Figure key={index} look={item} hidden={index !== look} frames={index === CHOSEN ? frames : STANDING} frameTime={run ? RUN_FRAME_TIME : undefined} still={still} />)}
            {gain && <b key={gain}>{gain}</b>}
          </div>
          {flag && <div className="landing-steps-panel landing-steps-flag" data-state={flag} aria-hidden="true">
            <p>{flag === 'accepted' ? 'Flaga przyjęta' : 'Wpisz flagę'}</p>
            <div><span><i style={{ '--length': FLAG.length } as CSSProperties}>{FLAG}</i></span><b>{flag === 'accepted' ? <Check /> : 'Sprawdź'}</b></div>
          </div>}
          {badges !== undefined && <div className="landing-steps-panel landing-steps-badges" aria-hidden="true">
            <p>{earned ? <><strong>{earned.name}</strong><span>{earned.text}</span></> : <strong>Twoje odznaki</strong>}</p>
            <div>{BADGES.map((badge, index) => <i key={badge.name} data-icon={badge.icon} data-earned={index < badges || undefined} data-new={index === badges - 1 || undefined}>
              <ProfileIcon kind={index < badges ? badge.icon : 'lock'} />
            </i>)}</div>
          </div>}
          <div className="landing-steps-hud" aria-hidden="true">
            <UserAvatar username="Ty" avatar={toAvatarConfig(LOOKS[look])} alt="" />
            <div><span>Poziom {levelFromPoints(xp)}</span><span>{xp} XP</span><em><i style={{ transform: `scaleX(${(xp % 100) / 100})` }} /></em></div>
          </div>
          <ol className="landing-steps-acts">
            {ACTS.map((item, index) => <li key={item.title}>
              <button type="button" aria-pressed={index === act} onClick={() => pick(index)}><strong>{item.title}</strong><span>{item.text}</span></button>
            </li>)}
          </ol>
        </div>
      </div>
    </section>
  );
}
