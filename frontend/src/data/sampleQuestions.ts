import type { Question } from '../types';
import { RRB_CURRENT_AFFAIRS_2026 } from './rrbCurrentAffairs2026';
import { BSM_BASIC_SCIENCE_2026 } from './bsmBasicScience';
import { RRB_DATA_ANALYSIS_2026 } from './rrbDataAnalysis2026';
import { RRB_DATA_ANALYSIS_2026_PART2 } from './rrbDataAnalysis2026Part2';
import { RRB_DATA_ANALYSIS_2026_PART3 } from './rrbDataAnalysis2026Part3';
import { RRB_DATA_ANALYSIS_2026_PART4 } from './rrbDataAnalysis2026Part4';
import { RRB_LOGICAL_CAPABILITY_2026 } from './rrbLogicalCapability2026';
import { RRB_MENTAL_REASONING_2026 } from './rrbMentalReasoning2026';
import { RRB_MENTAL_REASONING_2026_PART2 } from './rrbMentalReasoning2026Part2';
import { RRB_LOGICAL_CAPABILITY_TOPICS_2026 } from './rrbLogicalCapabilityTopics2026';

export const DATASET_VERSION = 'rrb-bsm-2026-v21';

export const LEGACY_SAMPLE_IDS = new Set([
  'sample-python-1',
  'sample-python-2',
  'sample-sql-1',
]);

export const SAMPLE_QUESTIONS: Question[] = [
  ...RRB_CURRENT_AFFAIRS_2026,
  ...BSM_BASIC_SCIENCE_2026,
  ...RRB_DATA_ANALYSIS_2026,
  ...RRB_DATA_ANALYSIS_2026_PART2,
  ...RRB_DATA_ANALYSIS_2026_PART3,
  ...RRB_DATA_ANALYSIS_2026_PART4,
  ...RRB_LOGICAL_CAPABILITY_2026,
  ...RRB_MENTAL_REASONING_2026,
  ...RRB_MENTAL_REASONING_2026_PART2,
  ...RRB_LOGICAL_CAPABILITY_TOPICS_2026,
];

export const SAMPLE_JSON_TEMPLATE = JSON.stringify(
  RRB_CURRENT_AFFAIRS_2026.slice(0, 3).map((q) => ({
    question: q.text,
    optionA: q.options.A,
    optionB: q.options.B,
    optionC: q.options.C,
    optionD: q.options.D,
    correctAnswer: q.correctAnswer,
    explanation: q.explanation ?? '',
    context: q.context ?? '',
    contextImageUrl: q.contextImageUrl ?? '',
    contextImageAlt: q.contextImageAlt ?? '',
    category: q.category ?? '',
    subcategory: q.subcategory ?? '',
    subtopic: q.subtopic ?? '',
  })),
  null,
  2
);

export const SAMPLE_CSV_TEMPLATE = [
  'question,optionA,optionB,optionC,optionD,correctAnswer,explanation,context,contextImageUrl,contextImageAlt,category,subcategory,subtopic',
  ...RRB_CURRENT_AFFAIRS_2026.slice(0, 3).map((q) =>
    [
      q.text,
      q.options.A,
      q.options.B,
      q.options.C,
      q.options.D,
      q.correctAnswer,
      q.explanation ?? '',
      q.context ?? '',
      q.contextImageUrl ?? '',
      q.contextImageAlt ?? '',
      q.category ?? '',
      q.subcategory ?? '',
      q.subtopic ?? '',
    ]
      .map((cell) => `"${cell.replace(/"/g, '""')}"`)
      .join(',')
  ),
].join('\n');
