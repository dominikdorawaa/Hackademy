import { t } from '../../i18n';
import type { ArenaQuestionAdmin, ArenaQuestionCategory, ArenaQuestionDifficulty, ArenaQuestionRequest } from '../../types/api';
import type { FieldErrors } from '../../components/admin/ContentFields';
import { arenaDifficulties, arenaDifficultyLabels } from '../../components/arena/arenaDifficulty';

export const CONTENT_LIMIT = 500;
export const ANSWER_LIMIT = 200;
export const WRONG_ANSWERS = 3;

export { arenaCategoryLabels as categoryLabels, arenaCategories as categories } from '../../components/arena/arenaCategory';
export { arenaDifficultyLabels };

export const difficulties = arenaDifficulties;

export interface QuestionForm {
  content: string;
  correctAnswer: string;
  wrongAnswers: string[];
  category: ArenaQuestionCategory | '';
  difficulty: ArenaQuestionDifficulty | '';
}

export function formFor(question?: ArenaQuestionAdmin | null): QuestionForm {
  if (!question) return { content: '', correctAnswer: '', wrongAnswers: Array(WRONG_ANSWERS).fill(''), category: '', difficulty: '' };
  const { content, correctAnswer, wrongAnswers, category, difficulty } = question;
  return { content, correctAnswer, wrongAnswers: [...wrongAnswers], category, difficulty };
}

function answerProblem(answer: string, missing: string) {
  if (!answer.trim()) return missing;
  if (answer.length > ANSWER_LIMIT) return t('Odpowiedź może mieć najwyżej {ANSWER_LIMIT} znaków.', { ANSWER_LIMIT });
  return undefined;
}

export function validateQuestion(form: QuestionForm): FieldErrors {
  const errors: FieldErrors = {};
  if (!form.content.trim()) errors.content = t('Treść pytania jest wymagana.');
  else if (form.content.length > CONTENT_LIMIT) errors.content = t('Treść pytania może mieć najwyżej {CONTENT_LIMIT} znaków.', { CONTENT_LIMIT });
  const correct = answerProblem(form.correctAnswer, t('Poprawna odpowiedź jest wymagana.'));
  if (correct) errors.correctAnswer = correct;
  form.wrongAnswers.forEach((answer, index) => {
    const problem = answerProblem(answer, t('Ta odpowiedź jest wymagana.'));
    if (problem) errors[`wrong-${index}`] = problem;
  });
  const all = [form.correctAnswer, ...form.wrongAnswers];
  const filled = all.map((answer) => answer.trim().toLowerCase()).filter(Boolean);
  if (filled.length === all.length && new Set(filled).size !== filled.length) errors.answers = t('Odpowiedzi muszą się od siebie różnić.');
  if (!form.category) errors.category = t('Wybierz kategorię.');
  if (!form.difficulty) errors.difficulty = t('Wybierz trudność.');
  return errors;
}

export function requestFrom(form: QuestionForm, version?: number): ArenaQuestionRequest {
  return {
    content: form.content.trim(),
    correctAnswer: form.correctAnswer.trim(),
    wrongAnswers: form.wrongAnswers.map((answer) => answer.trim()),
    category: form.category as ArenaQuestionCategory,
    difficulty: form.difficulty as ArenaQuestionDifficulty,
    version,
  };
}
