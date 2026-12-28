import type {
  ImportRowError,
  ImportValidationResult,
  OptionKey,
  Question,
  QuestionDraft,
} from '../types';
import { getQuestionDuplicateKey } from './questionIdentity';

function normalizeKey(raw: string): string {
  return raw.toLowerCase().replace(/[^a-z0-9]/g, '');
}

function normalizeCorrectAnswer(raw: unknown): OptionKey | null {
  if (typeof raw === 'number') {
    if (raw >= 0 && raw <= 3) return (['A', 'B', 'C', 'D'] as OptionKey[])[raw];
    if (raw >= 1 && raw <= 4) return (['A', 'B', 'C', 'D'] as OptionKey[])[raw - 1];
    return null;
  }
  if (typeof raw !== 'string') return null;
  const cleaned = raw.trim().toUpperCase();
  if (cleaned === 'A' || cleaned === 'B' || cleaned === 'C' || cleaned === 'D') {
    return cleaned;
  }
  const optionPrefix = cleaned.match(/^(?:OPTION\s*)?([ABCD])(?:[.):\s]|$)/);
  if (optionPrefix) {
    return optionPrefix[1] as OptionKey;
  }
  if (cleaned === '1') return 'A';
  if (cleaned === '2') return 'B';
  if (cleaned === '3') return 'C';
  if (cleaned === '4') return 'D';
  return null;
}

function getStringValue(obj: Record<string, unknown>, aliases: string[]): string {
  const entries = new Map<string, unknown>();
  Object.entries(obj).forEach(([k, v]) => entries.set(normalizeKey(k), v));
  for (const alias of aliases) {
    const val = entries.get(normalizeKey(alias));
    if (val !== undefined && val !== null) {
      const str = String(val).trim();
      if (str.length > 0) return str;
    }
  }
  return '';
}

function getRawValue(obj: Record<string, unknown>, aliases: string[]): unknown {
  const entries = new Map<string, unknown>();
  Object.entries(obj).forEach(([k, v]) => entries.set(normalizeKey(k), v));
  for (const alias of aliases) {
    const val = entries.get(normalizeKey(alias));
    if (val !== undefined && val !== null && String(val).trim() !== '') {
      return val;
    }
  }
  return undefined;
}

function validateRecord(
  record: Record<string, unknown>,
  rowNumber: number
): { draft?: QuestionDraft; error?: ImportRowError } {
  const text = getStringValue(record, [
    'question',
    'questionText',
    'question_text',
    'text',
    'prompt',
    'title',
  ]);

  let optionA = getStringValue(record, ['optionA', 'option_a', 'a', 'choiceA', 'choice_a']);
  let optionB = getStringValue(record, ['optionB', 'option_b', 'b', 'choiceB', 'choice_b']);
  let optionC = getStringValue(record, ['optionC', 'option_c', 'c', 'choiceC', 'choice_c']);
  let optionD = getStringValue(record, ['optionD', 'option_d', 'd', 'choiceD', 'choice_d']);

  // Also support nested `options` object or array in JSON imports
  const nestedOptions = record.options;
  if (nestedOptions && typeof nestedOptions === 'object') {
    if (Array.isArray(nestedOptions)) {
      if (!optionA && nestedOptions[0] !== undefined) optionA = String(nestedOptions[0]).trim();
      if (!optionB && nestedOptions[1] !== undefined) optionB = String(nestedOptions[1]).trim();
      if (!optionC && nestedOptions[2] !== undefined) optionC = String(nestedOptions[2]).trim();
      if (!optionD && nestedOptions[3] !== undefined) optionD = String(nestedOptions[3]).trim();
    } else {
      const optObj = nestedOptions as Record<string, unknown>;
      if (!optionA) optionA = getStringValue(optObj, ['A', 'a', 'optionA']);
      if (!optionB) optionB = getStringValue(optObj, ['B', 'b', 'optionB']);
      if (!optionC) optionC = getStringValue(optObj, ['C', 'c', 'optionC']);
      if (!optionD) optionD = getStringValue(optObj, ['D', 'd', 'optionD']);
    }
  }

  const rawCorrect = getRawValue(record, [
    'correctAnswer',
    'correct_answer',
    'answer',
    'correctOption',
    'correct_option',
    'correct',
    'ans',
  ]);

  const explanation = getStringValue(record, [
    'explanation',
    'rationale',
    'reason',
    'note',
    'notes',
  ]);
  const context = getStringValue(record, ['context', 'sharedContext', 'stimulus', 'data']);
  const contextImageUrl = getStringValue(record, [
    'contextImageUrl',
    'imageUrl',
    'diagramUrl',
    'chartUrl',
  ]);
  const contextImageAlt = getStringValue(record, ['contextImageAlt', 'imageAlt', 'diagramAlt']);
  const category = getStringValue(record, [
    'category',
    'topic',
    'subject',
    'tag',
    'section',
  ]);
  const subcategory = getStringValue(record, [
    'subcategory',
    'sub_category',
  ]);
  const subtopic = getStringValue(record, [
    'subtopic',
    'sub_topic',
  ]);

  const missing: string[] = [];
  if (!text) missing.push('question');
  if (!optionA) missing.push('optionA');
  if (!optionB) missing.push('optionB');
  if (!optionC) missing.push('optionC');
  if (!optionD) missing.push('optionD');

  const correctAnswer = normalizeCorrectAnswer(rawCorrect);

  if (missing.length > 0) {
    return {
      error: {
        row: rowNumber,
        message: `Missing required field(s): ${missing.join(', ')}.`,
      },
    };
  }

  if (!correctAnswer) {
    return {
      error: {
        row: rowNumber,
        message: `Invalid correct answer "${String(rawCorrect ?? '')}". Expected A, B, C, or D.`,
      },
    };
  }

  return {
    draft: {
      text,
      options: {
        A: optionA,
        B: optionB,
        C: optionC,
        D: optionD,
      },
      correctAnswer,
      explanation: explanation || undefined,
      context: context || undefined,
      contextImageUrl: contextImageUrl || undefined,
      contextImageAlt: contextImageAlt || undefined,
      category: category || undefined,
      subcategory: subcategory || undefined,
      subtopic: subtopic || undefined,
    },
  };
}

function countDuplicates(drafts: QuestionDraft[], existing: Question[]): number {
  const existingQuestions = new Set(existing.map(getQuestionDuplicateKey));
  const seen = new Set<string>();
  let dupes = 0;
  drafts.forEach((d) => {
    const key = getQuestionDuplicateKey(d);
    if (existingQuestions.has(key) || seen.has(key)) {
      dupes += 1;
    }
    seen.add(key);
  });
  return dupes;
}

/**
 * RFC-4180 compliant CSV parser handling quoted fields, escaped quotes (""),
 * embedded commas, and CRLF/LF newlines inside quotes.
 */
function parseCsvRows(input: string): string[][] {
  const cleaned = input.replace(/^\uFEFF/, '');
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < cleaned.length; i += 1) {
    const char = cleaned[i];
    const next = cleaned[i + 1];

    if (inQuotes) {
      if (char === '"') {
        if (next === '"') {
          field += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        field += char;
      }
    } else if (char === '"') {
      inQuotes = true;
    } else if (char === ',') {
      row.push(field);
      field = '';
    } else if (char === '\r' && next === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
      i += 1;
    } else if (char === '\n' || char === '\r') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else {
      field += char;
    }
  }

  // Flush final cell / row
  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  // Remove completely empty trailing rows
  return rows.filter((r) => r.some((cell) => cell.trim() !== ''));
}

export function parseCsvImport(
  rawText: string,
  existingQuestions: Question[]
): ImportValidationResult {
  const errors: ImportRowError[] = [];
  const valid: QuestionDraft[] = [];

  if (!rawText.trim()) {
    return {
      format: 'csv',
      valid: [],
      errors: [{ row: 0, message: 'CSV input is empty.' }],
      duplicates: 0,
    };
  }

  const rows = parseCsvRows(rawText);
  if (rows.length < 2) {
    return {
      format: 'csv',
      valid: [],
      errors: [
        {
          row: 1,
          message: 'CSV must include a header row and at least one question row.',
        },
      ],
      duplicates: 0,
    };
  }

  const headers = rows[0].map((h) => h.trim());
  const normalizedHeaders = headers.map(normalizeKey);

  const hasQuestionCol = normalizedHeaders.some((h) =>
    ['question', 'questiontext', 'text', 'prompt', 'title'].includes(h)
  );
  if (!hasQuestionCol) {
    return {
      format: 'csv',
      valid: [],
      errors: [
        {
          row: 1,
          message:
            'Could not find a "question" column in the CSV header. Download the sample CSV template for the expected format.',
        },
      ],
      duplicates: 0,
    };
  }

  for (let i = 1; i < rows.length; i += 1) {
    const cells = rows[i];
    const record: Record<string, unknown> = {};
    headers.forEach((header, idx) => {
      record[header] = cells[idx] ?? '';
    });

    const { draft, error } = validateRecord(record, i + 1);
    if (error) {
      errors.push(error);
    } else if (draft) {
      valid.push(draft);
    }
  }

  return {
    format: 'csv',
    valid,
    errors,
    duplicates: countDuplicates(valid, existingQuestions),
  };
}

export function parseJsonImport(
  rawText: string,
  existingQuestions: Question[]
): ImportValidationResult {
  const errors: ImportRowError[] = [];
  const valid: QuestionDraft[] = [];

  const trimmed = rawText.replace(/^\uFEFF/, '').trim();
  if (!trimmed) {
    return {
      format: 'json',
      valid: [],
      errors: [{ row: 0, message: 'JSON input is empty.' }],
      duplicates: 0,
    };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch (err) {
    return {
      format: 'json',
      valid: [],
      errors: [
        {
          row: 0,
          message: `Invalid JSON syntax: ${err instanceof Error ? err.message : 'Unable to parse JSON.'}`,
        },
      ],
      duplicates: 0,
    };
  }

  // Allow either top-level array or { questions: [...] } wrapper
  let items: unknown[] | null = null;
  if (Array.isArray(parsed)) {
    items = parsed;
  } else if (
    parsed &&
    typeof parsed === 'object' &&
    Array.isArray((parsed as Record<string, unknown>).questions)
  ) {
    items = (parsed as Record<string, unknown>).questions as unknown[];
  }

  if (!items) {
    return {
      format: 'json',
      valid: [],
      errors: [
        {
          row: 0,
          message:
            'JSON must be an array of question objects, or an object with a "questions" array.',
        },
      ],
      duplicates: 0,
    };
  }

  if (items.length === 0) {
    return {
      format: 'json',
      valid: [],
      errors: [{ row: 0, message: 'The JSON array contains no questions.' }],
      duplicates: 0,
    };
  }

  items.forEach((item, index) => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      errors.push({
        row: index + 1,
        message: 'Each entry must be a JSON object.',
      });
      return;
    }

    const { draft, error } = validateRecord(item as Record<string, unknown>, index + 1);
    if (error) {
      errors.push(error);
    } else if (draft) {
      valid.push(draft);
    }
  });

  return {
    format: 'json',
    valid,
    errors,
    duplicates: countDuplicates(valid, existingQuestions),
  };
}

export function parseBulkImport(
  rawText: string,
  format: 'json' | 'csv',
  existingQuestions: Question[]
): ImportValidationResult {
  return format === 'json'
    ? parseJsonImport(rawText, existingQuestions)
    : parseCsvImport(rawText, existingQuestions);
}
