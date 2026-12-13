import { useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { PixelSprite, SPRITES } from './PixelSprite';
import { MASCOT_SPRITES } from './mascot/Mascot';
import { useSteps } from './landingMotion';
import { LANDING_PATH } from './landingPath';
import './LandingRooms.css';

export const ROOMS = LANDING_PATH.chapters.flatMap(chapter => chapter.rooms.map(room => ({ ...room, chapter: chapter.title })));
const DIFFICULTY: Record<string, string> = { EASY: 'Łatwy', MEDIUM: 'Średni', HARD: 'Trudny' };

// One point per room, in pixels of the 400 x 200 mountain scene.
export const TRAIL: [number, number][] = [[112, 163], [76, 158], [98, 148], [132, 138], [163, 130], [178, 112], [191, 94], [201, 77], [211, 61], [221, 46], [231, 31], [251, 24]];
const SUMMIT = TRAIL.length - 1;
const FLAG: [number, number] = [240, 17];
export const TRAIL_MS = TRAIL.map((_, index) => index === SUMMIT ? 4200 : 1900);
const WALK_MS = 900;
const at = ([x, y]: [number, number]) => ({ '--x': x, '--y': y }) as CSSProperties;

export default function LandingRooms() {
  const ref = useRef<HTMLDivElement>(null);
  const { step, picked, still, go } = useSteps(TRAIL_MS, ref, 0);
  const [cameFrom, setCameFrom] = useState(0);
  const room = ROOMS[step];
  const top = step === SUMMIT;
  const previous = picked ? cameFrom : Math.max(0, step - 1);
  const back = TRAIL[step][0] < TRAIL[previous][0];
  const [reached, setReached] = useState(0);
  const walking = !still && reached !== step;
  useEffect(() => {
    const timer = setTimeout(() => setReached(step), WALK_MS);
    return () => clearTimeout(timer);
  }, [step]);
  const visit = (index: number) => {
    setCameFrom(step);
    go(index);
  };
  return (
    <section id="rooms" className="landing-rooms">
      <div className="hackademy-container">
        <h2>Dwanaście pokoi na szczyt</h2>
        <div ref={ref} className="landing-trail">
          <div className="landing-trail-view">
            <div className="landing-trail-map" style={{ '--follow': TRAIL[step][0] } as CSSProperties}>
              {TRAIL.map((point, index) => <button key={index} type="button" className="landing-trail-dot" title={ROOMS[index].title} aria-label={`Pokój ${index + 1}: ${ROOMS[index].title}`}
                aria-current={index === step ? 'step' : undefined} data-state={index < step ? 'done' : index === step ? 'here' : undefined} style={at(index === SUMMIT ? FLAG : point)} onClick={() => visit(index)} />)}
              <span className="landing-trail-summit" style={at(FLAG)} aria-hidden="true"><PixelSprite sprite={SPRITES.flag} duration={900} still={still} /></span>
              <span className="landing-trail-climber" data-back={back || undefined} aria-hidden="true" style={at(TRAIL[step])}>
                {walking ? <PixelSprite key="walk" sprite={MASCOT_SPRITES.walkSide} duration={960} /> : top ? <PixelSprite key="dance" sprite={MASCOT_SPRITES.scuba} duration={1760} still={still} /> : <PixelSprite key="calm" sprite={MASCOT_SPRITES.calm} duration={4000} still={still} />}
              </span>
            </div>
          </div>
          <div className="landing-trail-card">
            <p>{room.chapter}</p>
            <h3>{room.title}</h3>
            <p>{room.about}</p>
            <div><span className={`is-${room.difficulty.toLowerCase()}`}>{DIFFICULTY[room.difficulty]}</span><span>{room.points} XP</span></div>
            <nav aria-label="Pokoje na szlaku">
              <button type="button" aria-label="Poprzedni pokój" disabled={step === 0} onClick={() => visit(step - 1)}><ChevronLeft aria-hidden="true" /></button>
              <span>{step + 1}/{ROOMS.length}</span>
              <button type="button" aria-label="Następny pokój" disabled={top} onClick={() => visit(step + 1)}><ChevronRight aria-hidden="true" /></button>
            </nav>
          </div>
          <Link to="/register" className="landing-trail-cta">Zacznij wspinaczkę</Link>
        </div>
      </div>
    </section>
  );
}
