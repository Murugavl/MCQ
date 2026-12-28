import {
  OPTION_KEYS,
  type ActiveQuizSession,
  type CategoryBreakdown,
  type OptionKey,
  type Question,
  type QuestionAttempt,
  type QuestionOptions,
  type QuizConfig,
  type QuizResult,
} from '../types';

export function generateId(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function formatDuration(seconds: number): string {
  const clamped = Math.max(0, Math.floor(seconds));
  const hrs = Math.floor(clamped / 3600);
  const mins = Math.floor((clamped % 3600) / 60);
  const secs = clamped % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  if (hrs > 0) {
    return `${pad(hrs)}:${pad(mins)}:${pad(secs)}`;
  }
  return `${pad(mins)}:${pad(secs)}`;
}

export function formatRelativeDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  const now = Date.now();
  const diffSec = Math.floor((now - date.getTime()) / 1000);
  if (diffSec < 60) return 'Just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  if (diffSec < 604800) return `${Math.floor(diffSec / 86400)}d ago`;
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

const MONTH_ORDER: Record<string, number> = {
  january: 0,
  february: 1,
  march: 2,
  april: 3,
  may: 4,
  june: 5,
  july: 6,
  august: 7,
  september: 8,
  october: 9,
  november: 10,
  december: 11,
};

function parseMonthYearKey(label: string): number | null {
  const match = label.trim().toLowerCase().match(/^([a-z]+)\s+(\d{4})$/);
  if (!match) return null;
  const monthIdx = MONTH_ORDER[match[1]];
  if (monthIdx === undefined) return null;
  return Number(match[2]) * 12 + monthIdx;
}

export function compareCategories(a: string, b: string): number {
  const ka = parseMonthYearKey(a);
  const kb = parseMonthYearKey(b);
  if (ka !== null && kb !== null) return ka - kb;
  if (ka !== null) return -1;
  if (kb !== null) return 1;
  return a.localeCompare(b);
}

export function getUniqueCategories(questions: Question[]): string[] {
  const set = new Set<string>();
  questions.forEach((q) => {
    const trimmed = q.category?.trim();
    if (trimmed) set.add(getCategoryLabel(trimmed));
  });
  return Array.from(set).sort(compareCategories);
}

export interface CategoryGroup {
  name: string;
  count: number;
  subcategories: { name: string; count: number }[];
}

const SUBCATEGORY_SELECTION_PREFIX = 'subcategory:';

export function getSubcategorySelectionKey(category: string, subcategory: string): string {
  return `${SUBCATEGORY_SELECTION_PREFIX}${encodeURIComponent(getCategoryLabel(category))}:${encodeURIComponent(subcategory)}`;
}

export function getCategorySelectionLabel(selection: string): string {
  if (!selection.startsWith(SUBCATEGORY_SELECTION_PREFIX)) return getCategoryLabel(selection);
  const parts = selection.slice(SUBCATEGORY_SELECTION_PREFIX.length).split(':');
  if (parts.length !== 2) return selection;
  try {
    return `${getCategoryLabel(decodeURIComponent(parts[0]))} › ${decodeURIComponent(parts[1])}`;
  } catch {
    return selection;
  }
}

export function getCategoryHierarchy(questions: Question[]): CategoryGroup[] {
  const groups = new Map<string, { count: number; subcategories: Map<string, number> }>();
  questions.forEach((question) => {
    const category = getCategoryLabel(question.category);
    const group = groups.get(category) ?? { count: 0, subcategories: new Map<string, number>() };
    group.count += 1;
    const subcategory = question.subcategory?.trim();
    if (subcategory) {
      group.subcategories.set(subcategory, (group.subcategories.get(subcategory) ?? 0) + 1);
    }
    groups.set(category, group);
  });

  return Array.from(groups.entries())
    .map(([name, group]) => ({
      name,
      count: group.count,
      subcategories: Array.from(group.subcategories.entries())
        .map(([subcategoryName, count]) => ({ name: subcategoryName, count }))
        .sort((a, b) => compareCategories(a.name, b.name)),
    }))
    .sort((a, b) => compareCategories(a.name, b.name));
}

export function getCategoryLabel(category?: string): string {
  const trimmed = category?.trim();
  if (!trimmed) return 'Uncategorized';
  return trimmed === 'RRB Station Master' ? 'Data Analysis and Interpretation' : trimmed;
}

export function questionMatchesCategorySelections(
  question: Question,
  selections: string[]
): boolean {
  const category = getCategoryLabel(question.category);
  if (selections.includes(category)) return true;
  const subcategory = question.subcategory?.trim();
  return Boolean(
    subcategory &&
      selections.includes(getSubcategorySelectionKey(category, subcategory))
  );
}

export function shuffleQuestionOptions(question: Question): Question {
  const entries = OPTION_KEYS.map((key) => ({
    text: question.options[key],
    isCorrect: key === question.correctAnswer,
  }));
  const shuffled = shuffleArray(entries);

  const newOptions = {} as QuestionOptions;
  let newCorrectAnswer: OptionKey = question.correctAnswer;

  OPTION_KEYS.forEach((key, index) => {
    newOptions[key] = shuffled[index].text;
    if (shuffled[index].isCorrect) {
      newCorrectAnswer = key;
    }
  });

  return {
    ...question,
    options: newOptions,
    correctAnswer: newCorrectAnswer,
  };
}

export function shuffleQuestionsAndOptions(questions: Question[]): Question[] {
  return shuffleArray(questions).map(shuffleQuestionOptions);
}

export function filterQuestionsForQuiz(questions: Question[], config: QuizConfig): Question[] {
  const filtered =
    config.categories.length === 0
      ? [...questions]
      : questions.filter((q) => questionMatchesCategorySelections(q, config.categories));

  // Always shuffle question order and options on every quiz attempt
  const ordered = shuffleQuestionsAndOptions(filtered);
  if (config.questionCount > 0 && config.questionCount < ordered.length) {
    return ordered.slice(0, config.questionCount);
  }
  return ordered;
}

export function createEmptyAttempt(questionId: string): QuestionAttempt {
  return {
    questionId,
    selectedOption: null,
    submitted: false,
    isCorrect: null,
    markedForReview: false,
  };
}

export function createActiveSession(
  questions: Question[],
  config: QuizConfig
): ActiveQuizSession {
  const attempts: Record<string, QuestionAttempt> = {};
  questions.forEach((q) => {
    attempts[q.id] = createEmptyAttempt(q.id);
  });
  return {
    id: generateId('session'),
    startedAt: new Date().toISOString(),
    config,
    questions,
    currentIndex: 0,
    attempts,
    elapsedSeconds: 0,
    isPaused: false,
  };
}

export function buildQuizResult(
  session: ActiveQuizSession,
  timedOut = false
): QuizResult {
  let correctCount = 0;
  let incorrectCount = 0;
  let unansweredCount = 0;

  const categoryMap = new Map<string, { total: number; correct: number; incorrect: number; unanswered: number }>();

  session.questions.forEach((question) => {
    const attempt = session.attempts[question.id];
    const cat = getCategoryLabel(question.category);
    const entry = categoryMap.get(cat) ?? { total: 0, correct: 0, incorrect: 0, unanswered: 0 };
    entry.total += 1;

    if (attempt?.submitted && attempt.selectedOption) {
      if (attempt.selectedOption === question.correctAnswer) {
        correctCount += 1;
        entry.correct += 1;
      } else {
        incorrectCount += 1;
        entry.incorrect += 1;
      }
    } else {
      unansweredCount += 1;
      entry.unanswered += 1;
    }

    categoryMap.set(cat, entry);
  });

  const totalQuestions = session.questions.length;
  const accuracy = totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;

  const categoryBreakdown: CategoryBreakdown[] = Array.from(categoryMap.entries())
    .map(([category, stats]) => ({
      category,
      ...stats,
      accuracy: stats.total > 0 ? Math.round((stats.correct / stats.total) * 100) : 0,
    }))
    .sort((a, b) => a.category.localeCompare(b.category));

  return {
    id: generateId('result'),
    completedAt: new Date().toISOString(),
    startedAt: session.startedAt,
    config: session.config,
    questions: session.questions,
    attempts: session.attempts,
    totalQuestions,
    correctCount,
    incorrectCount,
    unansweredCount,
    score: correctCount,
    accuracy,
    timeTakenSeconds: Math.max(0, session.elapsedSeconds),
    categoryBreakdown,
    timedOut,
  };
}

export function triggerDownload(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

function escapeCsvCell(value: string): string {
  const safe = value.replace(/"/g, '""');
  return `"${safe}"`;
}

export function questionsToCsv(questions: Question[]): string {
  const header =
    'question,optionA,optionB,optionC,optionD,correctAnswer,explanation,context,contextImageUrl,contextImageAlt,category,subcategory,subtopic';
  const rows = questions.map((q) =>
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
      .map(escapeCsvCell)
      .join(',')
  );
  return [header, ...rows].join('\n');
}

export function questionsToJson(questions: Question[]): string {
  const clean = questions.map((q) => ({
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
  }));
  return JSON.stringify(clean, null, 2);
}
