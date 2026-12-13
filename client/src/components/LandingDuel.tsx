import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { AvatarSprite } from './arena/avatar/AvatarSprite';
import { AVATAR_ATLASES, KNOCKED_OUT, runFrames, victoryDance } from './arena/avatar/fighters';
import { useAvatarAtlas } from './arena/avatar/useAvatarAtlas';
import { DEFAULT_AVATAR, toAvatarConfig } from './arena/avatar/avatarModel';
import type { Avatar } from './arena/avatar/avatarModel';
import UserAvatar from './UserAvatar';

type Side = 'me' | 'rival';
interface Pose { key: string; frames: number[]; loop: boolean }

const FRAME_MS = 110;
const idle = (count: number) => Array<number>(count).fill(0);
const row = (index: number, count = 8) => Array.from({ length: count }, (_, column) => index * 9 + column + 1);
// The hit fighter waits this many frames for the packet to cross the stage.
const FLIGHT_FRAMES = 9;
const IDLE: Pose = { key: 'idle', frames: [0], loop: true };
// Frame 38 tilts the head so far that the hair frays, so the flinch skips it.
const HURT = [37, 39, 39, 40];
// The Crab turns to face the viewer once and turns back before the next rival runs in.
const { turn: TURN, loop: CRAB } = victoryDance('crab');
const VICTORY = [...TURN, ...CRAB, ...CRAB, ...CRAB.slice(0, 8), ...[...TURN].reverse(), 0];

export const DUEL_FIGHTERS: Record<Side, Avatar> = {
  // The cap keeps its shape from the side and from the front, while the short hair changes length between the two.
  me: { ...DEFAULT_AVATAR, outfit: 'bluza', hair: 'krotkie', hat: 'daszek', colors: { hair: 'brazowe', skin: 'jasna', top: 'granatowy', bottom: 'grafitowy', shoes: 'bialy', hat: '#2f74ff' } },
  rival: { ...DEFAULT_AVATAR, outfit: 'dres', hair: 'kucyk', hat: 'brak', colors: { hair: 'rude', skin: 'oliwkowa', top: 'bordowy', bottom: 'granatowy', shoes: 'bialy', hat: 'czerwony' } },
};

// Real questions from the arena bank. The blows are stronger than in a real duel, so the whole match fits into two rounds.
export const DUEL_ROUNDS: { category: string; question: string; answers: string[]; correct: number; picks: Record<Side, number>; damage: Record<Side, number> }[] = [
  { category: 'Linux', question: 'Plik ma tryb 640. Jakie prawa ma grupa właścicielska?', answers: ['Odczyt i zapis', 'Tylko odczyt', 'Odczyt i wykonanie', 'Brak uprawnień'], correct: 1, picks: { me: 1, rival: 1 }, damage: { me: 35, rival: 55 } },
  { category: 'Blue Team', question: 'Atak wystąpił, lecz reguła go nie wykryła. Jak nazywa się taki wynik detekcji?', answers: ['False negative', 'True negative', 'False positive', 'True positive'], correct: 0, picks: { me: 0, rival: 2 }, damage: { me: 0, rival: 45 } },
];
const SIDES: Side[] = ['me', 'rival'];
const LETTERS = ['A', 'B', 'C', 'D'];
const other = (side: Side): Side => side === 'me' ? 'rival' : 'me';

type Phase = 'enter' | 'question' | 'blow' | 'landed' | 'arrive' | 'drag';
export const PHASE_MS: Record<Phase, number> = { enter: 1100, question: 2200, blow: FLIGHT_FRAMES * FRAME_MS, landed: 1600, arrive: 1800, drag: 3600 };

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';
// Without motion the duel rests on its clearest moment: my right answer flies at the rival who got it wrong.
const STILL: { turn: number; phase: Phase } = { turn: 1, phase: 'blow' };
const STILL_FRAMES: Record<Side, number> = { me: 14, rival: 39 };
const prefersStill = () => document.documentElement.dataset.reducedMotion === 'true'
  || (typeof window.matchMedia === 'function' && window.matchMedia(REDUCED_MOTION_QUERY).matches);
const subscribeStill = (onChange: () => void) => {
  const query = typeof window.matchMedia === 'function' ? window.matchMedia(REDUCED_MOTION_QUERY) : null;
  const observer = new MutationObserver(onChange);
  query?.addEventListener('change', onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-reduced-motion'] });
  return () => { query?.removeEventListener('change', onChange); observer.disconnect(); };
};
export const useStill = () => useSyncExternalStore(subscribeStill, prefersStill, () => false);

export function DuelFighter({ side, pose = IDLE, still }: { side: Side; pose?: Pose; still: boolean }) {
  const look = DUEL_FIGHTERS[side];
  const atlas = useAvatarAtlas(look);
  return (
    <div className={`landing-fighter is-${side}`} data-ready={Boolean(atlas)} aria-hidden="true">
      {atlas && <AvatarSprite key={pose.key} atlas={atlas.atlas} atlasHeight={AVATAR_ATLASES[look.outfit].atlasHeight}
        frames={pose.frames} loop={pose.loop} frameTime={FRAME_MS} reducedMotion={still} label={side === 'me' ? 'Twój awatar' : 'Awatar rywala'} />}
    </div>
  );
}

const PORTRAITS = { me: toAvatarConfig(DUEL_FIGHTERS.me), rival: toAvatarConfig(DUEL_FIGHTERS.rival) };
function Portrait({ side }: { side: Side }) {
  return <UserAvatar className={`landing-duel-portrait is-${side}`} username={side === 'me' ? 'Ty' : 'Rywal'} avatar={PORTRAITS[side]} alt="" />;
}

function Plate({ side, hp }: { side: Side; hp: number }) {
  return (
    <div className={`landing-duel-plate is-${side}`}>
      <Portrait side={side} />
      <span>{side === 'me' ? 'Ty' : 'Rywal'}</span>
      <span>{hp} HP</span>
      <span className="landing-duel-hp"><span style={{ transform: `scaleX(${hp / 100})` }} /></span>
    </div>
  );
}

function usePlaying() {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (!ref.current) return;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: 0.2 });
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);
  return { ref, visible };
}

export default function LandingDuel() {
  const still = useStill();
  const { ref, visible } = usePlaying();
  const [state, setState] = useState<{ turn: number; phase: Phase }>({ turn: 0, phase: 'question' });
  useEffect(() => {
    if (still || !visible) return;
    const timer = setTimeout(() => setState(({ turn, phase }) => {
      if (phase === 'enter') return { turn, phase: 'question' };
      if (phase === 'question') return { turn, phase: 'blow' };
      if (phase === 'blow') return { turn, phase: 'landed' };
      if (phase === 'arrive') return { turn, phase: 'drag' };
      if (phase === 'drag') return { turn: 0, phase: 'enter' };
      return turn === DUEL_ROUNDS.length - 1 ? { turn, phase: 'arrive' } : { turn: turn + 1, phase: 'question' };
    }), PHASE_MS[state.phase]);
    return () => clearTimeout(timer);
  }, [still, visible, state]);

  const { turn, phase } = still ? STILL : state;
  const round = DUEL_ROUNDS[turn];
  const answered = phase === 'blow' || phase === 'landed';
  const over = phase === 'arrive' || phase === 'drag';
  const hp = (side: Side) => DUEL_ROUNDS.slice(0, phase === 'landed' || over ? turn + 1 : turn)
    .reduce((left, blow) => Math.max(0, left - blow.damage[side]), 100);
  const pose = (side: Side): Pose => {
    if (still) return { key: 'still', frames: [STILL_FRAMES[side]], loop: true };
    if (phase === 'enter' && side === 'rival') return { key: 'run', frames: runFrames(AVATAR_ATLASES[DUEL_FIGHTERS.rival.outfit].run), loop: true };
    if (phase === 'enter' || phase === 'question') return IDLE;
    if (over && side === 'me') return { key: 'victory', frames: VICTORY, loop: false };
    if (over) return { key: phase, frames: [phase === 'drag' ? AVATAR_ATLASES[DUEL_FIGHTERS.rival.outfit].dragged : KNOCKED_OUT], loop: true };
    const casts = round.damage[other(side)] > 0;
    const falls = hp(side) - (phase === 'blow' ? round.damage[side] : 0) <= 0;
    const taken = round.damage[side] === 0 ? [] : falls ? row(5) : [...HURT, 0];
    return { key: `round-${turn}`, frames: [...(casts ? row(1) : idle(FLIGHT_FRAMES - 1)), 0, ...taken], loop: false };
  };

  return (
    <div ref={ref} className="landing-duel" aria-hidden="true">
      <Plate side="me" hp={hp('me')} />
      <Plate side="rival" hp={hp('rival')} />
      <div className="landing-duel-screen" data-message={over || phase === 'enter' || undefined}>
        {over || phase === 'enter' ? <p className="landing-duel-ko">{over ? `Nokaut w ${DUEL_ROUNDS.length}. rundzie` : 'Następny rywal'}</p> : <>
          <p className="landing-duel-round"><span>Runda {turn + 1}</span><span>{round.category}</span></p>
          <p className="landing-duel-question">{round.question}</p>
          <ul>{round.answers.map((answer, index) => {
            const pickers = answered ? SIDES.filter(side => round.picks[side] === index) : [];
            const verdict = !answered ? undefined : index === round.correct ? 'correct' : pickers.length ? 'wrong' : undefined;
            return <li key={answer} data-verdict={verdict}>
              {pickers.length ? <span className="landing-duel-pickers">{pickers.map(side => <Portrait key={side} side={side} />)}</span>
                : <span className="landing-duel-letter">{LETTERS[index]}</span>}
              <span>{answer}</span>
            </li>;
          })}</ul>
        </>}
      </div>
      <DuelFighter side="me" pose={pose('me')} still={still} />
      <div className="landing-duel-rival" data-phase={over || phase === 'enter' ? phase : undefined}>
        <DuelFighter side="rival" pose={pose('rival')} still={still} />
        {over && <span className="landing-duel-bit" />}
      </div>
      {(phase === 'blow' || phase === 'landed') && SIDES.filter(side => round.damage[other(side)] > 0).map(side => (
        <div key={`${turn}-${side}`} className={`landing-duel-shot from-${side}`} data-still={still || undefined}>
          <img className="landing-duel-packet" src="/assets/arena/effects/data-packet.png" alt="" />
          <img className="landing-duel-burst" src="/assets/arena/effects/data-burst.png" alt="" />
          <span className="landing-duel-damage">-{round.damage[other(side)]}</span>
        </div>
      ))}
    </div>
  );
}
