import { t } from '../../../i18n';
import { DEFAULT_AVATAR, fromAvatarConfig } from '../avatar/avatarModel';
import type { Avatar, FinisherMove } from '../avatar/avatarModel';
import { FINISHER_OPTIONS } from '../avatar/avatarOptions';
import { danceFrames, victoryDance } from '../avatar/fighters';
import type { ArenaAbsence, GameSession, RoundResult } from '../../../types/api';

export interface Fighter {
  id: number
  username: string
  elo: number
  hp: number
  seed?: string
  look: Avatar
  avatar: GameSession['player1Avatar']
}

export type Outcome = 'win' | 'loss' | 'draw' | 'cancelled';

const row = (index: number, count = 8) => Array.from({ length: count }, (_, column) => index * 9 + column + 1);
const ATTACK = row(1);
const HURT = row(4, 4);
const DEFEAT = row(5);

export const MAX_HP = 100;

function fighter(session: GameSession, slot: 1 | 2): Fighter {
  const id = slot === 1 ? session.player1Id : session.player2Id;
  const avatar = slot === 1 ? session.player1Avatar : session.player2Avatar;
  return {
    id,
    username: slot === 1 ? session.player1Username : session.player2Username,
    elo: (slot === 1 ? session.player1Elo : session.player2Elo) ?? 500,
    hp: session.hp?.[id] ?? MAX_HP,
    look: fromAvatarConfig(avatar) ?? DEFAULT_AVATAR,
    avatar,
  };
}

export function perspective(session: GameSession, meId: number) {
  const mine = session.player2Id === meId ? 2 : 1;
  return { me: fighter(session, mine), rival: fighter(session, mine === 1 ? 2 : 1) };
}

export function outcome(session: GameSession, meId: number): Outcome {
  if (session.finishReason === 'CANCELLED' || session.finishReason === 'ABANDONED') return 'cancelled';
  if (session.winnerId == null) return 'draw';
  return session.winnerId === meId ? 'win' : 'loss';
}

export function outcomeTitle(result: Outcome) {
  if (result === 'cancelled') return t('Mecz anulowany');
  return result === 'win' ? t('Zwycięstwo') : result === 'loss' ? t('Porażka') : t('Remis');
}

export function finishText(session: GameSession, meId: number) {
  const won = session.winnerId === meId;
  switch (session.finishReason) {
    case 'KNOCKOUT': {
      const finish = finisher(session);
      if (finish) return won ? t('Rywal padł po Twoim ciosie kończącym: {name}.', { name: FINISHERS[finish.move].name }) : t('Twój awatar padł po ciosie kończącym: {name}.', { name: FINISHERS[finish.move].name });
      return won ? t('Rywal padł po Twoim ciosie.') : t('Twój awatar został znokautowany.');
    }
    case 'SURRENDER': return won ? t('Rywal się poddał.') : t('Poddałeś walkę.');
    case 'CANCELLED': return t('Serwer został zrestartowany w trakcie walki, więc mecz anulowano. Elo się nie zmienia.');
    case 'DISCONNECT': return won ? t('Rywal był nieobecny przez 30 sekund.') : t('Byłeś nieobecny przez 30 sekund.');
    case 'ABANDONED': return t('Oboje byliście nieobecni przez 30 sekund, więc mecz anulowano. Elo się nie zmienia.');
    default: return session.winnerId == null ? t('Po 10 rundach macie tyle samo HP. Elo się nie zmienia.') : won ? t('Po 10 rundach masz więcej HP.') : t('Po 10 rundach rywal ma więcej HP.');
  }
}

export function eloChange(session: GameSession, meId: number) {
  return (session.player2Id === meId ? session.player2EloChange : session.player1EloChange) ?? 0;
}

export function roundSummary(result: RoundResult, meId: number, rivalId: number) {
  const iHit = (result.damage[rivalId] ?? 0) > 0;
  const rivalHit = (result.damage[meId] ?? 0) > 0;
  if (iHit && rivalHit) return t('Oboje trafiliście. Tracisz {value} HP, rywal traci {value2} HP.', { value: result.damage[meId], value2: result.damage[rivalId] });
  if (iHit) return t('Trafiasz! Rywal traci {value} HP.', { value: result.damage[rivalId] });
  if (rivalHit) return t('Rywal trafia. Tracisz {value} HP.', { value: result.damage[meId] });
  return t('Nikt nie trafił w tej rundzie.');
}

export const ABSENCE_MS = 30_000;
export const ROUND_MS = 15_000;
export const BANNER_MS = 1_800;
export const LOW_HP = 20;
export const INTRO_EXIT_MS = 900;

export function roundBanner(session: GameSession, serverNow: number) {
  if (session.status !== 'ACTIVE' || session.phase !== 'QUESTION' || session.pause) return null;
  if (session.roundEndsAt - serverNow <= (session.roundMillis ?? ROUND_MS) - BANNER_MS) return null;
  return session.round === session.totalRounds ? t('Ostatnia runda') : null;
}

export const PAUSE_SECONDS = 10;

export interface PauseSide { paused: boolean; used: boolean; status: string | null }
export interface PauseNotice { reason: string; secondsLeft: number; cause: 'me' | 'rival' | 'both'; me: PauseSide; rival: PauseSide }

function absenceText(absence: ArenaAbsence | undefined, mine: boolean) {
  if (!absence) return mine ? t('Wróciłeś do walki.') : t('Rywal wrócił do walki.');
  if (absence.reason === 'LEFT') return mine ? t('Opuściłeś widok walki.') : t('Rywal opuścił widok walki.');
  return mine ? t('Straciłeś połączenie.') : t('Rywal stracił połączenie.');
}

function absenceStatus(absence: ArenaAbsence | undefined) {
  if (!absence) return null;
  return absence.reason === 'LEFT' ? t('Poza widokiem walki') : t('Brak połączenia');
}

export function pauseNotice(session: GameSession, meId: number, serverNow: number): PauseNotice | null {
  const pause = session.pause;
  if (!pause || session.status !== 'ACTIVE') return null;
  const rivalId = session.player1Id === meId ? session.player2Id : session.player1Id;
  const absences = session.absences ?? {};
  const reason = [rivalId, meId].filter(id => pause.players.includes(id))
    .map(id => absenceText(absences[id], id === meId)).join(' ');
  const side = (id: number): PauseSide => ({
    paused: pause.players.includes(id), used: session.pausesUsed?.includes(id) ?? false, status: absenceStatus(absences[id]),
  });
  const me = side(meId), rival = side(rivalId);
  return {
    reason,
    secondsLeft: Math.min(PAUSE_SECONDS, Math.max(0, Math.ceil((pause.endsAt - serverNow) / 1000))),
    cause: me.paused && rival.paused ? 'both' : me.paused ? 'me' : 'rival',
    me, rival,
  };
}

export function absenceNotice(session: GameSession, meId: number, serverNow: number) {
  if (session.pause || session.status !== 'ACTIVE') return null;
  const rivalId = session.player1Id === meId ? session.player2Id : session.player1Id;
  const absence = session.absences?.[rivalId];
  if (!absence) return null;
  const left = Math.max(0, Math.ceil((absence.since + ABSENCE_MS - serverNow) / 1000));
  return t('{absenceText} Pauza rywala jest już wykorzystana. Jeśli nie wróci w ciągu {left} s, przegra walkę.', { absenceText: absenceText(absence, false), left });
}

export function frozenSecondsLeft(session: GameSession, deadline: number) {
  return session.pause ? Math.max(0, Math.ceil((deadline - session.pause.startedAt) / 1000)) : null;
}

export interface Segment { frames: number[]; loop: boolean; frameTime: number; ms?: number }

export const ATTACK_FRAME_MS = 90;
export const HURT_FRAME_MS = 110;
export const CAST_MS = ATTACK.length * ATTACK_FRAME_MS;
export const HURT_MS = HURT.length * HURT_FRAME_MS;
export const LAUNCH_MS = 380;
export const IMPACT_MS = 900;
export const KNOCKBACK_MS = 620;

const IDLE: Segment = { frames: [0], loop: true, frameTime: 110 };

export interface FinisherSpec { name: string; frames: number[]; impact: number; hits: number[] }
export interface Finisher { move: FinisherMove; winnerId: number; loserId: number; start: number; impact: number; end: number }

const hold = (frames: number[], index: number, times: number) => [...frames.slice(0, index + 1), ...Array<number>(times).fill(frames[index]), ...frames.slice(index + 1)];
export const FINISHER_FRAME_MS = 100;
export const FINISHERS: Record<FinisherMove, FinisherSpec> = {
  beam: { name: FINISHER_OPTIONS.beam.name, frames: hold(danceFrames(2), 11, 5), impact: 9, hits: [] },
  combo: { name: FINISHER_OPTIONS.combo.name, frames: hold(danceFrames(11), 10, 3), impact: 10, hits: [2, 6] },
};

function lookOf(session: GameSession, fighterId: number) {
  return fromAvatarConfig(fighterId === session.player1Id ? session.player1Avatar : session.player2Avatar) ?? DEFAULT_AVATAR;
}

function victory(session: GameSession, fighterId: number): Segment[] {
  const { turn, loop } = victoryDance(lookOf(session, fighterId).dance);
  const dance: Segment = { frames: loop, loop: true, frameTime: 110 };
  return turn.length ? [{ frames: turn, loop: false, frameTime: 110, ms: turn.length * 110 }, dance] : [dance];
}

export function finisher(session: GameSession): Finisher | null {
  const round = session.lastRound;
  if (session.status !== 'FINISHED' || session.finishReason !== 'KNOCKOUT' || session.winnerId == null || !round) return null;
  const winnerId = session.winnerId;
  const loserId = winnerId === session.player1Id ? session.player2Id : session.player1Id;
  if (!((round.damage[loserId] ?? 0) > 0)) return null;
  const move = lookOf(session, winnerId).finisher;
  const spec = FINISHERS[move];
  const start = (round.damage[winnerId] ?? 0) > 0 ? IMPACT_MS + HURT_MS : 0;
  return { move, winnerId, loserId, start, impact: start + spec.impact * FINISHER_FRAME_MS, end: start + spec.frames.length * FINISHER_FRAME_MS };
}

export const PODIUM_PAUSE_MS = 2000;
export const PODIUM_QUIET_MS = 900;

export function podiumDelay(session: GameSession, watched: boolean, still: boolean) {
  if (!watched || still) return 0;
  if (session.finishReason !== 'KNOCKOUT' && session.finishReason !== 'ROUNDS') return PODIUM_QUIET_MS;
  const finish = finisher(session);
  const end = finish ? Math.max(finish.end, finish.impact + KNOCKBACK_MS) : IMPACT_MS + HURT_MS;
  return end + PODIUM_PAUSE_MS;
}

export function impactAt(session: GameSession, fighterId: number) {
  const finish = finisher(session);
  return finish?.loserId === fighterId ? finish.impact : IMPACT_MS;
}

function finishing(finish: Finisher, round: RoundResult, fighterId: number, rest: Segment[]): Segment[] {
  const segments: Segment[] = [];
  if (fighterId === finish.winnerId) {
    if (finish.start > 0) segments.push({ ...IDLE, ms: IMPACT_MS }, { frames: HURT, loop: false, frameTime: HURT_FRAME_MS, ms: HURT_MS });
    const frames = FINISHERS[finish.move].frames;
    segments.push({ frames, loop: false, frameTime: FINISHER_FRAME_MS, ms: frames.length * FINISHER_FRAME_MS });
  } else {
    const attacked = (round.damage[finish.winnerId] ?? 0) > 0;
    if (attacked) segments.push({ frames: ATTACK, loop: false, frameTime: ATTACK_FRAME_MS, ms: CAST_MS });
    segments.push({ ...IDLE, ms: finish.impact - (attacked ? CAST_MS : 0) }, { frames: HURT, loop: false, frameTime: HURT_FRAME_MS, ms: HURT_MS });
  }
  segments.push(...rest);
  return segments;
}

export function animatedRound(session: GameSession): RoundResult | null {
  if (!session.lastRound) return null;
  if (session.status === 'ACTIVE') return session.phase === 'REVEAL' ? session.lastRound : null;
  return session.finishReason === 'KNOCKOUT' || session.finishReason === 'ROUNDS' ? session.lastRound : null;
}

export function choreography(session: GameSession, fighterId: number, opponentId: number): Segment[] {
  const rest: Segment[] = session.status !== 'FINISHED' ? [IDLE]
    : session.winnerId === fighterId ? victory(session, fighterId)
    : session.winnerId === opponentId ? [{ frames: DEFEAT, loop: false, frameTime: 120 }]
    : [IDLE];
  const round = animatedRound(session);
  if (!round) return rest;
  const finish = finisher(session);
  if (finish) return finishing(finish, round, fighterId, rest);
  const attacks = (round.damage[opponentId] ?? 0) > 0;
  const hurt = (round.damage[fighterId] ?? 0) > 0;
  const segments: Segment[] = [];
  if (attacks) segments.push({ frames: ATTACK, loop: false, frameTime: ATTACK_FRAME_MS, ms: CAST_MS });
  if (hurt) {
    const wait = IMPACT_MS - (attacks ? CAST_MS : 0);
    if (wait > 0) segments.push({ ...IDLE, ms: wait });
    segments.push({ frames: HURT, loop: false, frameTime: HURT_FRAME_MS, ms: HURT_MS });
  } else if (attacks && session.status === 'FINISHED') {
    segments.push({ ...IDLE, ms: IMPACT_MS + HURT_MS - CAST_MS });
  }
  segments.push(...rest);
  return segments;
}

export function strikeChoreography(attacker: boolean): Segment[] {
  return attacker
    ? [{ frames: ATTACK, loop: false, frameTime: ATTACK_FRAME_MS, ms: CAST_MS }, IDLE]
    : [{ ...IDLE, ms: IMPACT_MS }, { frames: HURT, loop: false, frameTime: HURT_FRAME_MS, ms: HURT_MS }, IDLE];
}

export function missChoreography(): Segment[] {
  return [{ frames: HURT, loop: false, frameTime: HURT_FRAME_MS, ms: HURT_MS }, IDLE];
}


export function strikeRound(session: GameSession, attackerId: number, targetId: number, damage: number): RoundResult {
  return { round: session.round, questionId: 0, content: '', answers: [], correctAnswer: -1, choices: {}, damage: { [attackerId]: 0, [targetId]: damage } };
}

export function withoutStrike(session: GameSession, targetId: number): GameSession {
  if (!session.lastRound) return session;
  return { ...session, lastRound: { ...session.lastRound, damage: { ...session.lastRound.damage, [targetId]: 0 } } };
}

export function secondsLeft(deadline: number, serverTime: number, receivedAt: number, now: number) {
  const serverNow = now + (serverTime - receivedAt);
  return Math.max(0, Math.ceil((deadline - serverNow) / 1000));
}
