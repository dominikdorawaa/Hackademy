import { t } from '../../i18n';
import type { ArenaQuestionCategory } from '../../types/api';

export const arenaCategoryLabels: Record<ArenaQuestionCategory, string> = {
  WEB: 'Web',
  SIECI: t('Sieci'),
  KRYPTOGRAFIA: t('Kryptografia'),
  LINUX: 'Linux',
  OGOLNE: t('Ogólne'),
  WINDOWS: t('Windows i Active Directory'),
  BLUE_TEAM: 'Blue Team',
  CHMURA: t('Chmura'),
};

export const arenaCategories = Object.keys(arenaCategoryLabels) as ArenaQuestionCategory[];

export function arenaCategoryLabel(category: string): string {
  return arenaCategoryLabels[category as ArenaQuestionCategory] ?? category;
}
