import type { Question } from '../types';
import { RRB_CURRENT_AFFAIRS_2026 } from './rrbCurrentAffairs2026';

export const DATASET_VERSION = 'rrb-2026-v9';

export const LEGACY_SAMPLE_IDS = new Set([
  'sample-python-1',
  'sample-python-2',
  'sample-sql-1',
]);

export const SAMPLE_QUESTIONS: Question[] = RRB_CURRENT_AFFAIRS_2026;

export const SAMPLE_JSON_TEMPLATE = JSON.stringify(
  RRB_CURRENT_AFFAIRS_2026.slice(0, 3).map((q) => ({
    question: q.text,
    optionA: q.options.A,
    optionB: q.options.B,
    optionC: q.options.C,
    optionD: q.options.D,
    correctAnswer: q.correctAnswer,
    explanation: q.explanation ?? '',
    category: q.category ?? '',
  })),
  null,
  2
);

export const SAMPLE_CSV_TEMPLATE = [
  'question,optionA,optionB,optionC,optionD,correctAnswer,explanation,category',
  ...RRB_CURRENT_AFFAIRS_2026.slice(0, 3).map((q) =>
    [
      q.text,
      q.options.A,
      q.options.B,
      q.options.C,
      q.options.D,
      q.correctAnswer,
      q.explanation ?? '',
      q.category ?? '',
    ]
      .map((cell) => `"${cell.replace(/"/g, '""')}"`)
      .join(',')
  ),
].join('\n');
