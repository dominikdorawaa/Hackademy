import { useEffect, useRef, useState } from 'react';
import { PixelSprite } from './PixelSprite';
import type { SpriteSheet } from './PixelSprite';
import { MASCOT_SPRITES } from './mascot/Mascot';
import { useReducedMotion } from '../hooks/useReducedMotion';
import './LandingBit.css';

export const LINE_MS = 3600;
const peek = (pose: string): SpriteSheet => ({ src: `/assets/mascot/bit-peek/side-${pose}.png`, frames: 12, width: 64, height: 64 });

// Bit acts out what he says with the same moves he uses in the app.
export const BIT_LINES: { text: string; sprite: SpriteSheet; duration: number }[] = [
  { text: 'Hej, tu Bit!', sprite: MASCOT_SPRITES.wave, duration: 1000 },
  { text: 'Pokażę Ci, co tu gdzie jest.', sprite: MASCOT_SPRITES.talk, duration: 900 },
  { text: 'Trafisz flagę? Cieszę się z Tobą!', sprite: peek('finish'), duration: 1200 },
  { text: 'Pudło? Nic nie widziałem.', sprite: peek('wrong'), duration: 1800 },
  { text: 'Utkniesz? Zerknij na podpowiedź.', sprite: peek('hint'), duration: 1800 },
];

export default function LandingBit() {
  const still = useReducedMotion();
  const desk = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const [at, setAt] = useState(0);
  useEffect(() => {
    if (!desk.current) return;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: 0.3 });
    observer.observe(desk.current);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    if (still || !visible) return;
    const timer = setTimeout(() => setAt((at + 1) % BIT_LINES.length), LINE_MS);
    return () => clearTimeout(timer);
  }, [still, visible, at]);
  useEffect(() => {
    if (visible) BIT_LINES.forEach(({ sprite }) => { new Image().src = sprite.src; });
  }, [visible]);
  const line = BIT_LINES[still ? 0 : at];

  return (
    <section id="bit" className="landing-bit" aria-labelledby="landing-bit-title">
      <div className="hackademy-container">
        <h2 id="landing-bit-title">Bit uczy się z Tobą</h2>
        <p className="landing-bit-lead">Podpowiada, gdy utkniesz, i cieszy się z każdej flagi.</p>
        <div ref={desk} className="landing-bit-desk" aria-hidden="true">
          <p key={line.text} className="landing-bit-bubble">{line.text}</p>
          <div className="landing-bit-penguin" data-tall={line.sprite.height === 64 || undefined}><PixelSprite key={line.text} sprite={line.sprite} scale={5} duration={line.duration} still={still} /></div>
        </div>
      </div>
    </section>
  );
}
