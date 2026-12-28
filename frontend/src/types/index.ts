export type OptionKey = 'A' | 'B' | 'C' | 'D';

export const OPTION_KEYS: OptionKey[] = ['A', 'B', 'C', 'D'];

export interface QuestionOptions {
  A: string;
  B: string;
  C: string;
  D: string;
}

export interface Question {
  id: string;
  text: string;
  options: QuestionOptions;
  correctAnswer: OptionKey;
  explanation?: string;
  context?: string;
  contextImageUrl?: string;
  contextImageAlt?: string;
  category?: string;
  subcategory?: string;
  subtopic?: string;
  createdAt: string;
  updatedAt: string;
}

export interface QuestionDraft {
  text: string;
  options: QuestionOptions;
  correctAnswer: OptionKey;
  explanation?: string;
  context?: string;
  contextImageUrl?: string;
  contextImageAlt?: string;
  category?: string;
  subcategory?: string;
  subtopic?: string;
}

export type QuizOrder = 'random' | 'sequential';

export type QuizMode = 'daily' | 'streak-recovery';

export interface QuizConfig {
  categories: string[]; // empty array = all categories
  questionCount: number; // 0 or >= total = all matching
  order: QuizOrder;
  timerEnabled: boolean;
  durationMinutes: number;
  showExplanations: boolean;
  mode?: QuizMode;
}

export interface DailyQuizBatch {
  date: string;
  questions: { id: string; questionId: string }[];
}

export interface DailyQuizProgress {
  batches: DailyQuizBatch[];
  lastAssignedDate: string;
  lastCompletedDate: string | null;
  lastFreezeUsedDate: string | null;
  currentStreak: number;
  bestStreak: number;
  freezesAvailable: number;
  rewardedRecoverySessionIds: string[];
}

export interface QuestionAttempt {
  questionId: string;
  selectedOption: OptionKey | null;
  submitted: boolean;
  isCorrect: boolean | null;
  markedForReview: boolean;
  submittedAt?: string;
}

export interface ActiveQuizSession {
  id: string;
  startedAt: string;
  config: QuizConfig;
  questions: Question[]; // snapshot of questions for this session so edits don't corrupt an active run
  currentIndex: number;
  attempts: Record<string, QuestionAttempt>;
  elapsedSeconds: number;
  isPaused: boolean;
}

export interface CategoryBreakdown {
  category: string;
  total: number;
  correct: number;
  incorrect: number;
  unanswered: number;
  accuracy: number;
}

export interface QuizResult {
  id: string;
  completedAt: string;
  startedAt: string;
  config: QuizConfig;
  questions: Question[];
  attempts: Record<string, QuestionAttempt>;
  totalQuestions: number;
  correctCount: number;
  incorrectCount: number;
  unansweredCount: number;
  score: number;
  accuracy: number; // 0 - 100
  timeTakenSeconds: number;
  categoryBreakdown: CategoryBreakdown[];
  timedOut?: boolean;
}

export interface AppSettings {
  defaultOrder: QuizOrder;
  defaultTimerEnabled: boolean;
  defaultDurationMinutes: number;
  defaultShowExplanations: boolean;
  defaultQuestionCount: number; // 0 means all
  keyboardShortcuts: boolean;
  confirmBeforeExit: boolean;
}

export type PageRoute =
  | 'home'
  | 'dashboard'
  | 'daily-quiz'
  | 'study'
  | 'start-quiz'
  | 'quiz'
  | 'results'
  | 'admin'
  | 'settings';

export interface ImportRowError {
  row: number;
  message: string;
  raw?: string;
}

export interface ImportValidationResult {
  valid: QuestionDraft[];
  errors: ImportRowError[];
  duplicates: number;
  format: 'json' | 'csv';
}

export type ToastType = 'success' | 'error' | 'info' | 'warning';

export interface ToastItem {
  id: string;
  type: ToastType;
  message: string;
  description?: string;
}
