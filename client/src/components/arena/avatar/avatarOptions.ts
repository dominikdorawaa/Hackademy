import { t } from '../../../i18n';
import { CLOTH_RAMPS, HAIR_RAMPS, SKIN_RAMPS } from './avatarModel';
import type { Avatar, FinisherMove, Ramp, VictoryDance } from './avatarModel';

export const OUTFITS: { id: Avatar['outfit']; name: string; description: string }[] = [
  { id: 'baza', name: t('Klasyczna'), description: t('Koszulka i proste spodnie.') },
  { id: 'bluza', name: t('Bluza'), description: t('Bluza z opuszczonym kapturem, jeansy i trampki.') },
  { id: 'dres', name: t('Dres'), description: t('Kurtka dresowa z paskami i spodnie z lampasem.') },
  { id: 'plaszcz', name: t('Płaszcz netrunnera'), description: t('Długi płaszcz z opuszczonym kapturem i świecącymi lamówkami.') },
];
const SKIN_PRESETS = ['porcelanowa', 'jasna', 'oliwkowa', 'brazowa', 'ciemna', 'heban'];
const HAIR_PRESETS = ['czarne', 'brazowe', 'blond', 'rude', 'siwe', 'niebieskie'];
const CLOTH_PRESETS = ['bialy', 'grafitowy', 'granatowy', 'czerwony', 'bordowy', 'oliwkowy', 'piaskowy'];

export const COLOR_GROUPS: { key: keyof Avatar['colors']; legend: string; options: Record<string, Ramp>; presets: string[] }[] = [
  { key: 'skin', legend: t('Skóra'), options: SKIN_RAMPS, presets: SKIN_PRESETS },
  { key: 'hair', legend: t('Włosy'), options: HAIR_RAMPS, presets: HAIR_PRESETS },
  { key: 'top', legend: t('Góra'), options: CLOTH_RAMPS, presets: CLOTH_PRESETS },
  { key: 'bottom', legend: t('Dół'), options: CLOTH_RAMPS, presets: CLOTH_PRESETS },
  { key: 'shoes', legend: t('Buty'), options: CLOTH_RAMPS, presets: CLOTH_PRESETS },
  { key: 'hat', legend: t('Kolor czapki'), options: CLOTH_RAMPS, presets: CLOTH_PRESETS },
];

export const colorName = (value: string) => COLOR_NAMES[value] ?? t('Własny {hex}', { hex: value.toUpperCase() });
export const HAIR_NAMES: Record<Avatar['hair'], string> = { brak: t('Bez włosów'), krotkie: t('Krótkie'), irokez: t('Irokez'), kucyk: t('Kucyk') };
export const HAT_NAMES: Record<Avatar['hat'], string> = { brak: t('Bez czapki'), czapka: t('Czapka zimowa'), daszek: t('Daszek') };
export const COLOR_NAMES: Record<string, string> = {
  porcelanowa: t('Porcelanowa'), jasna: t('Jasna'), oliwkowa: t('Oliwkowa'), brazowa: t('Brązowa'), ciemna: t('Ciemna'), heban: t('Hebanowa'),
  czarne: t('Czarne'), brazowe: t('Brązowe'), rude: t('Rude'), blond: t('Blond'), siwe: t('Siwe'), niebieskie: t('Niebieskie'),
  granatowy: t('Granatowy'), grafitowy: t('Grafitowy'), bordowy: t('Bordowy'), turkusowy: t('Turkusowy'), piaskowy: t('Piaskowy'), oliwkowy: t('Oliwkowy'), czerwony: t('Czerwony'), bialy: t('Biały'),
};
export const LIGHT_COLORS = ['bialy', 'blond', 'siwe', 'jasna', 'porcelanowa', 'piaskowy'];
export const FINISHER_OPTIONS: Record<FinisherMove, { name: string; description: string }> = {
  beam: { name: t('Przeciążenie'), description: t('Kumuluje energię i powala rywala jednym wyładowaniem.') },
  combo: { name: 'Ctrl+Alt+Del', description: t('Szybka seria trzech ciosów zakończona nokautem.') },
};
export const DANCE_OPTIONS: Record<VictoryDance, { name: string; description: string }> = {
  groove: { name: t('Luz'), description: t('Swobodny taniec bokiem do rywala.') },
  sixseven: { name: 'Six-seven', description: t('Obrót do widowni i ręce ważące: sześć, siedem.') },
  scuba: { name: 'Scuba', description: t('Obrót do widowni, zatkany nos i fala ręką.') },
  crab: { name: t('Krab'), description: t('Szeroki przysiad, szczypce w górze i dreptanie w bok.') },
};
export const POSE_NAMES: Record<Avatar['pose'], string> = { przod: t('Przód'), postawa: t('Postawa'), profil: t('Profil') };
