import { t } from '../../i18n';
import type { ArenaQuestionDifficulty } from '../../types/api';

export const arenaDifficultyLabels: Record<ArenaQuestionDifficulty, string> = {
  VERY_EASY: t('Bardzo łatwy'),
  EASY: t('Łatwy'),
  MEDIUM: t('Średni'),
  HARD: t('Trudny'),
  VERY_HARD: t('Bardzo trudny'),
};

export const arenaDifficulties = Object.keys(arenaDifficultyLabels) as ArenaQuestionDifficulty[];
