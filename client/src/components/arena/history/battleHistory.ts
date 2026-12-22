import { locale, t } from '../../../i18n';
import type { ArenaMatchDetail, ArenaMatchResult, ArenaMatchRound } from '../../../types/api';
import { leagueFor, type League } from '../leagues';
import { formatElo } from '../../../lib/units';

export const RECENT_BATTLES = 5;
export const HISTORY_PAGE = 20;
export const HISTORY_EMPTY = t('Twoje bitwy pojawią się tutaj po pierwszym pojedynku.');
export const HISTORY_FAILED = t('Nie udało się wczytać bitew. Odśwież stronę, żeby spróbować ponownie.');

const RESULTS: Record<ArenaMatchResult, { label: string; tone: 'win' | 'loss' | 'draw' }> = {
  WIN: { label: t('Wygrana'), tone: 'win' },
  LOSS: { label: t('Przegrana'), tone: 'loss' },
  DRAW: { label: t('Remis'), tone: 'draw' },
};

export function resultLabel(result: ArenaMatchResult) {
  return RESULTS[result].label;
}

export function resultTone(result: ArenaMatchResult) {
  return RESULTS[result].tone;
}

const MONTHS = [t('stycznia'), t('lutego'), t('marca'), t('kwietnia'), t('maja'), t('czerwca'), t('lipca'), t('sierpnia'), t('września'), t('października'), t('listopada'), t('grudnia')];

function dayStart(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

export function formatBattleDate(iso: string, now = new Date()) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const time = `${date.getHours()}:${String(date.getMinutes()).padStart(2, '0')}`;
  const days = Math.round((dayStart(now) - dayStart(date)) / 86_400_000);
  if (days === 0) return t('dziś, {time}', { time });
  if (days === 1) return t('wczoraj, {time}', { time });
  const year = date.getFullYear() === now.getFullYear() ? '' : ` ${date.getFullYear()}`;
  return `${date.getDate()} ${MONTHS[date.getMonth()]}${year}, ${time}`;
}

export function formatAnswerTime(millis: number) {
  return `${(Math.round(millis / 100) / 10).toLocaleString(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 })} s`;
}

export function formatDuration(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  if (minutes === 0) return `${rest} s`;
  return rest === 0 ? t('{minutes} min', { minutes }) : t('{minutes} min {rest} s', { minutes, rest });
}

export function finishLine(detail: ArenaMatchDetail) {
  const won = detail.summary.result === 'WIN';
  const rounds = detail.rounds.length;
  switch (detail.finishReason) {
    case 'KNOCKOUT': return rounds > 0 ? t('nokaut w {rounds}. rundzie', { rounds }) : t('nokaut');
    case 'SURRENDER': return won ? t('rywal się poddał') : t('poddanie walki');
    case 'DISCONNECT': return won ? t('rywal był nieobecny przez 30 sekund') : t('nieobecność przez 30 sekund');
    case 'ROUNDS': {
      const end = rounds > 0 ? t('koniec po {rounds} rundach', { rounds }) : t('koniec rund');
      return detail.summary.result === 'DRAW' ? t('{end}, tyle samo HP', { end }) : won ? t('{end}, masz więcej HP', { end }) : t('{end}, rywal ma więcej HP', { end });
    }
    default: return null;
  }
}

export function correctCount(rounds: ArenaMatchRound[], side: 'me' | 'opponent') {
  return rounds.filter(round => (side === 'me' ? round.choice : round.opponentChoice) === round.correctAnswer).length;
}

export type LeagueNote = { kind: 'up' | 'down' | 'gap' | 'top'; league: League; text: string };

export function leagueNote(eloBefore: number, eloChange: number): LeagueNote {
  const after = eloBefore + eloChange;
  const was = leagueFor(eloBefore).league;
  const { league, next } = leagueFor(after);
  if (league.min > was.min) return { kind: 'up', league, text: t('Awans do ligi {name}.', { name: league.name }) };
  if (league.min < was.min) return { kind: 'down', league, text: t('Spadek do ligi {name}.', { name: league.name }) };
  if (!next) return { kind: 'top', league, text: t('Zostajesz w najwyższej lidze, {name}.', { name: league.name }) };
  const missing = next.min - after;
  const before = next.min - eloBefore;
  const change = before === missing ? '' : t(' Przed bitwą brakowało {before}.', { before: formatElo(before) });
  return { kind: 'gap', league: next, text: t('Do ligi {name} brakuje Ci teraz {missing}.{change}', { name: next.name, missing: formatElo(missing), change }) };
}

const DELETED_PLAYER = 'Usunięte konto';

export const opponentLabel = (name: string) => name === DELETED_PLAYER ? t(DELETED_PLAYER) : name;
