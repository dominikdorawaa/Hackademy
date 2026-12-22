import { t } from '../../../i18n';
import { turnedDance } from '../avatar/fighters';
import type { VictoryDance } from '../avatar/avatarModel';
import type { SpriteSheet } from '../../PixelSprite';
import type { ArenaReaction, GameSession, ShopState } from '../../../types/api';
import { isLocked } from '../../../lib/bytes';

export type ReactionKind = 'emote' | 'text' | 'animation';

export interface QuickReaction { id: string; kind: ReactionKind; text: string; name: string; meaning?: string; sprite?: SpriteSheet; frames?: number[] }

export const REACTION_GROUPS: { kind: ReactionKind; label: string }[] = [
  { kind: 'emote', label: t('Emotki') },
  { kind: 'text', label: t('Teksty') },
  { kind: 'animation', label: t('Tańce') },
];

const EMOTES = '/assets/arena/emotes/';
export const EMOTE_SPRITES = {
  ez: { src: `${EMOTES}ez.png`, frames: 8, width: 38, height: 29 },
  gg: { src: `${EMOTES}gg.png`, frames: 8, width: 36, height: 26 },
  laugh: { src: `${EMOTES}laugh.png`, frames: 8, width: 44, height: 44 },
  shock: { src: `${EMOTES}shock.png`, frames: 7, width: 42, height: 44 },
  glhf: { src: `${EMOTES}glhf.png`, frames: 8, width: 79, height: 27 },
  wp: { src: `${EMOTES}wp.png`, frames: 8, width: 37, height: 26 },
  nt: { src: `${EMOTES}nt.png`, frames: 8, width: 39, height: 29 },
  rip: { src: `${EMOTES}rip.png`, frames: 8, width: 51, height: 26 },
} satisfies Record<string, SpriteSheet>;

export const QUICK_REACTIONS: QuickReaction[] = [
  { id: 'ez', kind: 'emote', text: 'EZ', name: 'EZ', sprite: EMOTE_SPRITES.ez },
  { id: 'gg', kind: 'emote', text: 'GG', name: 'GG', sprite: EMOTE_SPRITES.gg },
  { id: 'laugh', kind: 'emote', text: t('Śmiech'), name: t('Śmiech'), sprite: EMOTE_SPRITES.laugh },
  { id: 'shock', kind: 'emote', text: t('Szok'), name: t('Szok'), sprite: EMOTE_SPRITES.shock },
  { id: 'glhf', kind: 'text', text: 'GL HF', name: 'GL HF', meaning: t('Good luck, have fun. Na start walki.'), sprite: EMOTE_SPRITES.glhf },
  { id: 'wp', kind: 'text', text: 'WP', name: 'WP', meaning: t('Well played. Gdy rywal zagrał świetnie.'), sprite: EMOTE_SPRITES.wp },
  { id: 'nt', kind: 'text', text: 'NT', name: 'NT', meaning: t('Nice try. Gdy było naprawdę blisko.'), sprite: EMOTE_SPRITES.nt },
  { id: 'rip', kind: 'text', text: 'RIP', name: 'RIP', meaning: t('Gdy ktoś poległ z hukiem, RIP z nagrobkiem.'), sprite: EMOTE_SPRITES.rip },
  { id: '67', kind: 'animation', text: '67', name: 'Six-seven', frames: turnedDance('sixseven') },
  { id: 'groove', kind: 'animation', text: t('Luz'), name: t('Taniec Luz'), frames: turnedDance('groove') },
  { id: 'scuba', kind: 'animation', text: 'Scuba', name: 'Scuba', frames: turnedDance('scuba') },
  { id: 'crab', kind: 'animation', text: t('Krab'), name: t('Krab'), frames: turnedDance('crab') },
];

export const REACTION_MS = 3000;
export const REACTION_FRAME_MS = 110;
export const REACTION_SLACK_MS = 500;

export interface ShownReaction { key: number; reaction: QuickReaction; age: number }

export function findReaction(id: string) {
  return QUICK_REACTIONS.find(reaction => reaction.id === id) ?? null;
}

export function shownReaction(session: GameSession, senderId: number, serverNow: number): ShownReaction | null {
  const latest = (session.reactions ?? []).reduce<ArenaReaction | null>((found, item) => item.senderId === senderId && (!found || item.id > found.id) ? item : found, null);
  if (!latest) return null;
  const reaction = findReaction(latest.reaction);
  const age = serverNow - latest.sentAt;
  if (!reaction || age < 0 || age >= Math.max(REACTION_MS, (reaction.frames?.length ?? 0) * REACTION_FRAME_MS + REACTION_SLACK_MS)) return null;
  return { key: latest.id, reaction, age };
}

export const DANCE_BY_REACTION: Record<string, VictoryDance> = { '67': 'sixseven', groove: 'groove', scuba: 'scuba', crab: 'crab' };
export const PODIUM_DANCES: { id: string; dance: VictoryDance; name: string }[] = [
  { id: 'groove', dance: 'groove', name: t('Luz') },
  { id: '67', dance: 'sixseven', name: 'Six-seven' },
  { id: 'scuba', dance: 'scuba', name: 'Scuba' },
  { id: 'crab', dance: 'crab', name: t('Krab') },
];
export const PODIUM_EMOTES = QUICK_REACTIONS.filter(reaction => reaction.kind !== 'animation');

export function podiumDance(session: GameSession, playerId: number): VictoryDance | null {
  const since = session.finishedAt ?? Infinity;
  const latest = (session.reactions ?? []).reduce<ArenaReaction | null>((found, item) =>
    item.senderId === playerId && item.sentAt >= since && DANCE_BY_REACTION[item.reaction] && (!found || item.id > found.id) ? item : found, null);
  return latest ? DANCE_BY_REACTION[latest.reaction] : null;
}

export function podiumEmote(session: GameSession, playerId: number, serverNow: number): ShownReaction | null {
  const shown = shownReaction(session, playerId, serverNow);
  if (!shown || shown.reaction.kind === 'animation') return null;
  const sent = (session.reactions ?? []).find(item => item.id === shown.key);
  return sent && sent.sentAt >= (session.finishedAt ?? Infinity) ? shown : null;
}

export function reactionDance(shown: ShownReaction | null) {
  const frames = shown?.reaction.frames;
  if (!shown || !frames || shown.age >= frames.length * REACTION_FRAME_MS + REACTION_SLACK_MS) return null;
  return { key: shown.key, frames };
}

export function reactionLocked(shop: ShopState | null, id: string) {
  const reaction = findReaction(id);
  if (!reaction) return false;
  if (reaction.kind === 'text') return isLocked(shop, 'QUICK_CHAT', id);
  return reaction.kind === 'animation' && isLocked(shop, 'DANCE', DANCE_BY_REACTION[id]);
}

export function reactionRefusal(status: number, body: Record<string, unknown> | null) {
  const retryAfter = typeof body?.retryAfter === 'number' ? body.retryAfter : 1;
  if (status === 429) return t('Za szybko. Kolejna reakcja za {max} s.', { max: Math.max(1, retryAfter) });
  if (status === 404) return t('Ta walka nie jest już dostępna.');
  if (status === 403) return t('Tę reakcję kupisz w Sklepie.');
  return t('Nie udało się wysłać reakcji.');
}
