import type {
  ActiveQuizSession,
  AppSettings,
  DailyQuizProgress,
  Question,
  QuizResult,
} from '../types';
import {
  DATASET_VERSION,
  LEGACY_SAMPLE_IDS,
  SAMPLE_QUESTIONS,
} from '../data/sampleQuestions';
import { getQuestionDuplicateKey } from './questionIdentity';

const KEYS = {
  questions: 'prepdesk_questions_v1',
  activeSession: 'prepdesk_active_session_v1',
  history: 'prepdesk_quiz_history_v1',
  settings: 'prepdesk_settings_v1',
  initialized: 'prepdesk_initialized_v1',
  datasetVersion: 'prepdesk_dataset_version_v1',
  seenQuestionIds: 'prepdesk_seen_question_ids_v1',
  dailyQuizProgress: 'prepdesk_daily_quiz_progress_v1',
  adminAuth: 'prepdesk_admin_auth_v1',
} as const;

export const DEFAULT_SETTINGS: AppSettings = {
  defaultOrder: 'random',
  defaultTimerEnabled: false,
  defaultDurationMinutes: 15,
  defaultShowExplanations: true,
  defaultQuestionCount: 0,
  keyboardShortcuts: true,
  confirmBeforeExit: true,
};

function safeRead<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWrite<T>(key: string, value: T): boolean {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

function isDateKey(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(year, month - 1, day, 12);
  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  );
}

export function loadQuestions(): Question[] {
  const isInitialized = window.localStorage.getItem(KEYS.initialized);
  const storedVersion = window.localStorage.getItem(KEYS.datasetVersion);

  if (!isInitialized) {
    saveQuestions(SAMPLE_QUESTIONS);
    try {
      window.localStorage.setItem(KEYS.initialized, 'true');
      window.localStorage.setItem(KEYS.datasetVersion, DATASET_VERSION);
    } catch {
      // ignore storage quota error
    }
    return SAMPLE_QUESTIONS;
  }

  const parsed = safeRead<unknown>(KEYS.questions, SAMPLE_QUESTIONS);
  const existing = Array.isArray(parsed)
    ? parsed.filter(
        (q): q is Question =>
          Boolean(q) &&
          typeof q === 'object' &&
          typeof (q as Question).id === 'string' &&
          typeof (q as Question).text === 'string' &&
          Boolean((q as Question).options)
      )
    : [];
  const migratedExisting = existing.map((question) =>
    question.category === 'RRB Station Master'
      ? { ...question, category: 'Data Analysis and Interpretation' }
      : question
  );

  // Upgrade users coming from an earlier bundled dataset version
  // while preserving any custom non-duplicate questions they added manually.
  if (storedVersion !== DATASET_VERSION) {
    const sampleIds = new Set(SAMPLE_QUESTIONS.map((q) => q.id));
    const sampleQuestionKeys = new Set(SAMPLE_QUESTIONS.map(getQuestionDuplicateKey));
    const customQuestions = migratedExisting.filter(
      (q) =>
        !LEGACY_SAMPLE_IDS.has(q.id) &&
        !sampleIds.has(q.id) &&
        !sampleQuestionKeys.has(getQuestionDuplicateKey(q))
    );
    const merged = [...SAMPLE_QUESTIONS, ...customQuestions];
    saveQuestions(merged);
    try {
      window.localStorage.setItem(KEYS.datasetVersion, DATASET_VERSION);
      // Clear stale active session referencing removed legacy sample questions
      const active = safeRead<ActiveQuizSession | null>(KEYS.activeSession, null);
      if (active?.questions.some((q) => LEGACY_SAMPLE_IDS.has(q.id))) {
        window.localStorage.removeItem(KEYS.activeSession);
      }
    } catch {
      // ignore storage quota error
    }
    return merged;
  }

  if (migratedExisting.some((question, index) => question !== existing[index])) {
    saveQuestions(migratedExisting);
  }
  return migratedExisting;
}

export function saveQuestions(questions: Question[]): boolean {
  return safeWrite(KEYS.questions, questions);
}

export function loadActiveSession(): ActiveQuizSession | null {
  const session = safeRead<ActiveQuizSession | null>(KEYS.activeSession, null);
  if (
    !session ||
    !Array.isArray(session.questions) ||
    session.questions.length === 0 ||
    typeof session.currentIndex !== 'number'
  ) {
    return null;
  }
  const safeIndex = Math.min(Math.max(0, session.currentIndex), session.questions.length - 1);
  return { ...session, currentIndex: safeIndex };
}

export function saveActiveSession(session: ActiveQuizSession | null): boolean {
  if (!session) {
    try {
      window.localStorage.removeItem(KEYS.activeSession);
      return true;
    } catch {
      return false;
    }
  }
  return safeWrite(KEYS.activeSession, session);
}

export function loadQuizHistory(): QuizResult[] {
  const parsed = safeRead<unknown>(KEYS.history, []);
  if (!Array.isArray(parsed)) return [];
  return parsed as QuizResult[];
}

export function saveQuizHistory(history: QuizResult[]): boolean {
  // Keep latest 50 attempts so localStorage stays lean
  return safeWrite(KEYS.history, history.slice(0, 50));
}

export function loadSettings(): AppSettings {
  const parsed = safeRead<Partial<AppSettings>>(KEYS.settings, {});
  return { ...DEFAULT_SETTINGS, ...parsed };
}

export function saveSettings(settings: AppSettings): boolean {
  return safeWrite(KEYS.settings, settings);
}

export function loadSeenQuestionIds(): string[] {
  const parsed = safeRead<unknown>(KEYS.seenQuestionIds, []);
  if (!Array.isArray(parsed)) return [];
  return parsed.filter((id): id is string => typeof id === 'string');
}

export function saveSeenQuestionIds(ids: string[]): boolean {
  return safeWrite(KEYS.seenQuestionIds, ids);
}

export function loadDailyQuizProgress(): DailyQuizProgress | null {
  const value = safeRead<unknown>(KEYS.dailyQuizProgress, null);
  if (!value || typeof value !== 'object') return null;

  const progress = value as Partial<DailyQuizProgress>;
  if (
    !isDateKey(progress.lastAssignedDate) ||
    !Array.isArray(progress.batches) ||
    !Array.isArray(progress.rewardedRecoverySessionIds) ||
    typeof progress.currentStreak !== 'number' ||
    !Number.isFinite(progress.currentStreak) ||
    typeof progress.bestStreak !== 'number' ||
    !Number.isFinite(progress.bestStreak) ||
    typeof progress.freezesAvailable !== 'number' ||
    !Number.isFinite(progress.freezesAvailable)
  ) {
    return null;
  }

  const batches = progress.batches.filter(
    (batch): batch is DailyQuizProgress['batches'][number] =>
      Boolean(batch) &&
      isDateKey(batch.date) &&
      Array.isArray(batch.questions) &&
      batch.questions.every(
        (question) =>
          Boolean(question) &&
          typeof question.id === 'string' &&
          typeof question.questionId === 'string'
      )
  );
  if (batches.length === 0) return null;

  return {
    batches,
    lastAssignedDate: progress.lastAssignedDate,
    lastCompletedDate:
      isDateKey(progress.lastCompletedDate) ? progress.lastCompletedDate : null,
    lastFreezeUsedDate:
      isDateKey(progress.lastFreezeUsedDate) ? progress.lastFreezeUsedDate : null,
    currentStreak: Math.max(0, progress.currentStreak),
    bestStreak: Math.max(0, progress.bestStreak),
    freezesAvailable: Math.min(2, Math.max(0, progress.freezesAvailable)),
    rewardedRecoverySessionIds: progress.rewardedRecoverySessionIds.filter(
      (id): id is string => typeof id === 'string'
    ),
  };
}

export function saveDailyQuizProgress(progress: DailyQuizProgress | null): boolean {
  return safeWrite(KEYS.dailyQuizProgress, progress);
}

export function loadAdminAuth(): boolean {
  try {
    return window.localStorage.getItem(KEYS.adminAuth) === 'true';
  } catch {
    return false;
  }
}

export function saveAdminAuth(authenticated: boolean): boolean {
  try {
    if (authenticated) {
      window.localStorage.setItem(KEYS.adminAuth, 'true');
    } else {
      window.localStorage.removeItem(KEYS.adminAuth);
    }
    return true;
  } catch {
    return false;
  }
}

export function getStorageUsageBytes(): number {
  let total = 0;
  try {
    Object.values(KEYS).forEach((key) => {
      const value = window.localStorage.getItem(key);
      if (value) {
        total += (key.length + value.length) * 2; // UTF-16 approximate bytes
      }
    });
  } catch {
    return 0;
  }
  return total;
}

export function clearAllStoredData(): void {
  try {
    Object.values(KEYS).forEach((key) => window.localStorage.removeItem(key));
    window.localStorage.setItem(KEYS.initialized, 'true');
    window.localStorage.setItem(KEYS.datasetVersion, DATASET_VERSION);
  } catch {
    // ignore
  }
}
