import type { OptionKey, QuestionDraft } from '../types';

const OPTION_KEYS: OptionKey[] = ['A', 'B', 'C', 'D'];

function normalize(value: string | undefined): string {
  return (value ?? '').trim().toLowerCase().replace(/\s+/g, ' ');
}

export function getQuestionDuplicateKey(
  question: Pick<QuestionDraft, 'text' | 'options' | 'context' | 'contextImageUrl'>
): string {
  return JSON.stringify([
    normalize(question.text),
    ...OPTION_KEYS.map((key) => normalize(question.options[key])),
    normalize(question.context),
    question.contextImageUrl?.trim() ?? '',
  ]);
}
