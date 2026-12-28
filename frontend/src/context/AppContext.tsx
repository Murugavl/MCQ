import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type {
  ActiveQuizSession,
  AppSettings,
  DailyQuizProgress,
  OptionKey,
  PageRoute,
  Question,
  QuestionDraft,
  QuizConfig,
  QuizResult,
  ToastItem,
  ToastType,
} from '../types';
import { SAMPLE_QUESTIONS } from '../data/sampleQuestions';
import { api, getStoredAdminToken, setStoredAdminToken } from '../services/api';
import {
  clearAllStoredData,
  DEFAULT_SETTINGS,
  loadActiveSession,
  loadAdminAuth,
  loadDailyQuizProgress,
  loadQuestions,
  loadQuizHistory,
  loadSeenQuestionIds,
  loadSettings,
  saveActiveSession,
  saveAdminAuth,
  saveDailyQuizProgress,
  saveQuestions,
  saveQuizHistory,
  saveSeenQuestionIds,
  saveSettings,
} from '../utils/storage';
import {
  advanceDailyQuizProgress,
  completeDailyQuiz,
  DAILY_QUESTIONS_PER_DAY,
  getLocalDateKey,
  MAX_STREAK_FREEZES,
  restoreStreakFreeze,
} from '../utils/dailyQuiz';
import {
  buildQuizResult,
  createActiveSession,
  createEmptyAttempt,
  generateId,
  getUniqueCategories,
  questionMatchesCategorySelections,
  shuffleArray,
  shuffleQuestionsAndOptions,
} from '../utils/quizHelpers';

const VALID_ROUTES: PageRoute[] = [
  'home',
  'dashboard',
  'daily-quiz',
  'study',
  'start-quiz',
  'quiz',
  'results',
  'admin',
  'settings',
];

function routeToPath(page: PageRoute): string {
  return page === 'home' ? '/' : `/${page}`;
}

function pathToRoute(pathname: string): PageRoute | null {
  const cleaned = pathname.replace(/^\/+|\/+$/g, '').split('/')[0];
  if (!cleaned) return 'home';
  if (cleaned === 'questions') return 'admin';
  if (VALID_ROUTES.includes(cleaned as PageRoute)) {
    return cleaned as PageRoute;
  }
  return null;
}

function getInitialRoute(
  hasActiveSession: boolean,
  hasHistory: boolean
): PageRoute {
  // Gracefully migrate legacy hash URLs (e.g., /#/dashboard -> /dashboard)
  const rawHash = window.location.hash.replace(/^#\/?/, '').split('?')[0];
  const fromHash = rawHash ? pathToRoute(`/${rawHash}`) : null;
  const resolved = fromHash ?? pathToRoute(window.location.pathname) ?? 'home';

  if (fromHash) {
    window.history.replaceState(null, '', routeToPath(resolved));
  }

  if (resolved === 'quiz' && !hasActiveSession) return 'start-quiz';
  if (resolved === 'results' && !hasHistory) return 'dashboard';
  return resolved;
}

export type BackendStatus = 'checking' | 'connected' | 'unconfigured' | 'offline';

interface AppContextValue {
  // Backend / DB status
  backendStatus: BackendStatus;
  backendMessage: string;
  refreshBackendConnection: () => Promise<void>;

  // Navigation
  currentPage: PageRoute;
  navigate: (page: PageRoute) => void;

  // Questions
  questions: Question[];
  categories: string[];
  addQuestion: (draft: QuestionDraft) => Question;
  addQuestionsBulk: (
    drafts: QuestionDraft[],
    skipDuplicates?: boolean
  ) => { added: number; skipped: number };
  updateQuestion: (id: string, draft: QuestionDraft) => void;
  deleteQuestion: (id: string) => void;
  deleteQuestionsBulk: (ids: string[]) => void;
  resetQuestionsToSample: () => void;

  // Admin Auth
  isAdminAuthenticated: boolean;
  loginAdmin: (username: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  logoutAdmin: () => void;

  // Seen-question non-repeating quiz cycle
  seenQuestionIds: string[];
  resetSeenQuestions: (categories?: string[]) => void;

  // Daily quiz and streak
  dailyQuizProgress: DailyQuizProgress | null;
  refreshDailyQuiz: () => DailyQuizProgress | null;
  startDailyQuiz: () => boolean;
  startStreakRecoveryQuiz: () => boolean;

  // Quiz Session
  activeSession: ActiveQuizSession | null;
  startQuiz: (config: QuizConfig) => boolean;
  startCustomQuiz: (questions: Question[], config: QuizConfig) => boolean;
  resumeQuiz: () => void;
  discardActiveSession: () => void;
  selectOption: (option: OptionKey) => void;
  submitAnswer: () => void;
  resetQuestionAnswer: (questionId?: string) => void;
  toggleMarkForReview: (questionId?: string) => void;
  goToQuestion: (index: number) => void;
  nextQuestion: () => void;
  prevQuestion: () => void;
  togglePauseTimer: () => void;
  finishQuiz: (timedOut?: boolean) => QuizResult | null;

  // Results & History
  quizHistory: QuizResult[];
  viewedResult: QuizResult | null;
  viewResult: (result: QuizResult) => void;
  retryIncorrectQuestions: (result: QuizResult) => boolean;
  restartQuiz: (result: QuizResult) => boolean;
  clearHistory: () => void;

  // Settings & Full Data Reset
  settings: AppSettings;
  updateSettings: (partial: Partial<AppSettings>) => void;
  importFullBackup: (data: {
    questions?: Question[];
    history?: QuizResult[];
    settings?: Partial<AppSettings>;
    seenQuestionIds?: string[];
  }) => { questionsCount: number; historyCount: number };
  resetAllData: () => void;

  // Toasts
  toasts: ToastItem[];
  showToast: (type: ToastType, message: string, description?: string) => void;
  dismissToast: (id: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [backendStatus, setBackendStatus] = useState<BackendStatus>('checking');
  const [backendMessage, setBackendMessage] = useState<string>('');
  const [questions, setQuestions] = useState<Question[]>(() => loadQuestions());
  const [activeSession, setActiveSession] = useState<ActiveQuizSession | null>(() =>
    loadActiveSession()
  );
  const [quizHistory, setQuizHistory] = useState<QuizResult[]>(() => loadQuizHistory());
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [seenQuestionIds, setSeenQuestionIds] = useState<string[]>(() => loadSeenQuestionIds());
  const [dailyQuizProgress, setDailyQuizProgress] = useState<DailyQuizProgress | null>(() =>
    loadDailyQuizProgress()
  );
  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState<boolean>(() => loadAdminAuth());
  const [viewedResult, setViewedResult] = useState<QuizResult | null>(() => {
    const initialHistory = loadQuizHistory();
    return initialHistory[0] ?? null;
  });
  const [currentPage, setCurrentPage] = useState<PageRoute>(() =>
    getInitialRoute(Boolean(loadActiveSession()), loadQuizHistory().length > 0)
  );
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const toastTimersRef = useRef<Map<string, number>>(new Map());
  const activeSessionRef = useRef<ActiveQuizSession | null>(activeSession);
  const dailyQuizProgressRef = useRef<DailyQuizProgress | null>(dailyQuizProgress);
  const isDbConnected = backendStatus === 'connected';
  const isDbConnectedRef = useRef<boolean>(isDbConnected);

  useEffect(() => {
    activeSessionRef.current = activeSession;
  }, [activeSession]);

  useEffect(() => {
    isDbConnectedRef.current = isDbConnected;
  }, [isDbConnected]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
    const timer = toastTimersRef.current.get(id);
    if (timer) {
      window.clearTimeout(timer);
      toastTimersRef.current.delete(id);
    }
  }, []);

  const showToast = useCallback(
    (type: ToastType, message: string, description?: string) => {
      const id = generateId('toast');
      setToasts((prev) => [...prev.slice(-3), { id, type, message, description }]);
      const timer = window.setTimeout(() => {
        dismissToast(id);
      }, 3600);
      toastTimersRef.current.set(id, timer);
    },
    [dismissToast]
  );

  const commitDailyQuizProgress = useCallback((progress: DailyQuizProgress | null): boolean => {
    if (!saveDailyQuizProgress(progress)) {
      showToast(
        'error',
        'Daily progress could not be saved',
        'Check browser storage availability before continuing your streak.'
      );
      return false;
    }
    dailyQuizProgressRef.current = progress;
    setDailyQuizProgress(progress);
    return true;
  }, [showToast]);

  const refreshDailyQuiz = useCallback(() => {
    const progress = advanceDailyQuizProgress(
      dailyQuizProgressRef.current,
      questions,
      getLocalDateKey()
    );
    if (progress !== dailyQuizProgressRef.current) {
      if (!commitDailyQuizProgress(progress)) return dailyQuizProgressRef.current;
    }
    return progress;
  }, [commitDailyQuizProgress, questions]);

  // Check FastAPI + MongoDB Atlas health and hydrate data when connected
  const refreshBackendConnection = useCallback(async () => {
    setBackendStatus('checking');
    try {
      const health = await api.health();
      if (health.status === 'ok' && health.database === 'connected') {
        setBackendStatus('connected');
        setBackendMessage('Connected and syncing across devices.');

        const [remoteQuestions, remoteHistory, remoteProgress, remoteSettings] =
          await Promise.all([
            api.getQuestions(),
            api.getHistory(),
            api.getProgress(),
            api.getSettings(),
          ]);

        if (remoteQuestions.length > 0) {
          setQuestions(remoteQuestions);
        }
        setQuizHistory(remoteHistory);
        setViewedResult((prev) => prev ?? remoteHistory[0] ?? null);
        setSeenQuestionIds(remoteProgress.seenQuestionIds);
        setSettings((prev) => ({ ...prev, ...remoteSettings }));

        // Verify persisted admin JWT token
        const token = getStoredAdminToken();
        if (token) {
          try {
            await api.verifyMe();
            setIsAdminAuthenticated(true);
          } catch {
            setStoredAdminToken(null);
            setIsAdminAuthenticated(false);
          }
        } else {
          setIsAdminAuthenticated(false);
        }
      } else {
        setBackendStatus('unconfigured');
        setBackendMessage('Cloud sync is currently unavailable. Your progress is saved in this browser.');
      }
    } catch {
      setBackendStatus('offline');
      setBackendMessage('Cloud sync is currently unavailable. Your progress is saved in this browser.');
    }
  }, []);

  useEffect(() => {
    void refreshBackendConnection();
  }, [refreshBackendConnection]);

  // Always mirror state to LocalStorage so offline reload & active quiz resume stay instant
  useEffect(() => {
    saveQuestions(questions);
  }, [questions]);

  useEffect(() => {
    saveActiveSession(activeSession);
  }, [activeSession]);

  useEffect(() => {
    saveQuizHistory(quizHistory);
  }, [quizHistory]);

  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  useEffect(() => {
    saveSeenQuestionIds(seenQuestionIds);
  }, [seenQuestionIds]);

  useEffect(() => {
    saveAdminAuth(isAdminAuthenticated);
  }, [isAdminAuthenticated]);

  // Keep clean browser pathname synchronized with currentPage (no # hash)
  const navigate = useCallback((page: PageRoute) => {
    setCurrentPage(page);
    const desiredPath = routeToPath(page);
    if (window.location.pathname !== desiredPath || window.location.hash) {
      window.history.pushState(null, '', desiredPath);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const handlePopState = () => {
      const resolved = pathToRoute(window.location.pathname) ?? 'home';
      if (resolved === 'quiz' && !activeSessionRef.current) {
        setCurrentPage('start-quiz');
        return;
      }
      setCurrentPage(resolved);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Finalize quiz helper
  const finishQuiz = useCallback(
    (timedOut = false): QuizResult | null => {
      const session = activeSessionRef.current;
      if (!session) return null;

      const isSpecialQuiz = Boolean(session.config.mode);
      const allQuestionsSubmitted = session.questions.every(
        (question) => session.attempts[question.id]?.submitted
      );
      if (isSpecialQuiz && !allQuestionsSubmitted) {
        showToast(
          'warning',
          'Answer every question first',
          'Daily quizzes and streak recovery challenges count only when all questions are submitted.'
        );
        return null;
      }

      let completedDailyQuiz: DailyQuizProgress | null = null;
      let updatedFreezeProgress: DailyQuizProgress | null = null;
      let dailyQuizIsCurrent = true;
      const progress = isSpecialQuiz ? refreshDailyQuiz() : null;

      if (session.config.mode === 'daily' && progress) {
        const expectedIds = progress.batches
          .flatMap((batch) => batch.questions.map((question) => question.id))
          .sort();
        const sessionIds = session.questions.map((question) => question.id).sort();
        dailyQuizIsCurrent =
          expectedIds.length === sessionIds.length &&
          expectedIds.every((id, index) => id === sessionIds[index]);
        if (dailyQuizIsCurrent) {
          const nextProgress = completeDailyQuiz(progress, getLocalDateKey());
          if (commitDailyQuizProgress(nextProgress)) {
            completedDailyQuiz = nextProgress;
          }
        }
      } else if (session.config.mode === 'streak-recovery' && progress) {
        const recovery = restoreStreakFreeze(progress, session.id);
        if (recovery.restored && commitDailyQuizProgress(recovery.progress)) {
          updatedFreezeProgress = recovery.progress;
        }
      }

      const result = buildQuizResult(session, timedOut);
      setQuizHistory((prev) => [result, ...prev].slice(0, 50));
      setViewedResult(result);
      setActiveSession(null);
      navigate('results');

      if (isDbConnectedRef.current) {
        void api.saveQuizResult(result).catch(() => {
          showToast('warning', 'Saved locally only', 'Unable to sync your result right now.');
        });
      }

      if (timedOut) {
        showToast('warning', 'Time is up!', 'Your quiz has been submitted automatically.');
      } else {
        showToast(
          'success',
          'Quiz completed!',
          `You scored ${result.score} out of ${result.totalQuestions} (${result.accuracy}%).`
        );
      }
      if (completedDailyQuiz) {
        showToast(
          'success',
          'Daily streak updated!',
          `You are on a ${completedDailyQuiz.currentStreak}-day streak.`
        );
      } else if (session.config.mode === 'daily' && !dailyQuizIsCurrent) {
        showToast(
          'warning',
          'Daily quiz updated',
          'This session is from an earlier day. Start the current daily quiz to update your streak.'
        );
      } else if (updatedFreezeProgress) {
        showToast(
          'success',
          'Streak freeze restored!',
          `You now have ${updatedFreezeProgress.freezesAvailable} of ${MAX_STREAK_FREEZES} freezes.`
        );
      }
      return result;
    },
    [commitDailyQuizProgress, navigate, refreshDailyQuiz, showToast]
  );

  // Timer tick when actively on the quiz screen
  const isTimerRunning =
    Boolean(activeSession) &&
    currentPage === 'quiz' &&
    Boolean(activeSession?.config.timerEnabled) &&
    !activeSession?.isPaused;

  useEffect(() => {
    if (!isTimerRunning) return;
    const interval = window.setInterval(() => {
      setActiveSession((prev) => {
        if (!prev || prev.isPaused) return prev;
        return { ...prev, elapsedSeconds: prev.elapsedSeconds + 1 };
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [isTimerRunning]);

  const isUntimedQuizActive =
    Boolean(activeSession) &&
    currentPage === 'quiz' &&
    !activeSession?.config.timerEnabled &&
    !activeSession?.isPaused;

  useEffect(() => {
    if (!isUntimedQuizActive) return;
    const interval = window.setInterval(() => {
      setActiveSession((prev) => {
        if (!prev || prev.isPaused) return prev;
        return { ...prev, elapsedSeconds: prev.elapsedSeconds + 1 };
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [isUntimedQuizActive]);

  useEffect(() => {
    if (!activeSession || !activeSession.config.timerEnabled || currentPage !== 'quiz') return;
    const limitSeconds = Math.max(1, Math.round(activeSession.config.durationMinutes * 60));
    if (activeSession.elapsedSeconds >= limitSeconds) {
      finishQuiz(true);
    }
  }, [activeSession, currentPage, finishQuiz]);

  const categories = useMemo(() => getUniqueCategories(questions), [questions]);

  // Admin authentication — always attempts the live backend so cold-start wakeups work
  const loginAdmin = useCallback(
    async (username: string, password: string): Promise<{ ok: boolean; error?: string }> => {
      try {
        const res = await api.login(username.trim(), password);
        setStoredAdminToken(res.accessToken);
        setIsAdminAuthenticated(true);
        if (!isDbConnectedRef.current) {
          void refreshBackendConnection();
        }
        showToast('success', 'Signed in to Admin Panel');
        return { ok: true };
      } catch (err) {
        const message = err instanceof Error ? err.message : '';
        if (
          message.toLowerCase().includes('invalid username or password') ||
          message.toLowerCase().includes('invalid authentication')
        ) {
          return { ok: false, error: 'Invalid username or password. Please try again.' };
        }
        return {
          ok: false,
          error:
            'Admin sign-in is temporarily unavailable. Please try again later or contact the site administrator.',
        };
      }
    },
    [refreshBackendConnection, showToast]
  );

  const logoutAdmin = useCallback(() => {
    setStoredAdminToken(null);
    setIsAdminAuthenticated(false);
    showToast('info', 'Signed out of Admin Panel');
  }, [showToast]);

  // Question CRUD (synced to MongoDB Atlas when connected)
  const addQuestion = useCallback(
    (draft: QuestionDraft): Question => {
      const now = new Date().toISOString();
      const tempQuestion: Question = {
        id: generateId('q'),
        text: draft.text.trim(),
        options: {
          A: draft.options.A.trim(),
          B: draft.options.B.trim(),
          C: draft.options.C.trim(),
          D: draft.options.D.trim(),
        },
        correctAnswer: draft.correctAnswer,
        explanation: draft.explanation?.trim() || undefined,
        context: draft.context?.trim() || undefined,
        contextImageUrl: draft.contextImageUrl?.trim() || undefined,
        contextImageAlt: draft.contextImageAlt?.trim() || undefined,
        category: draft.category?.trim() || undefined,
        subcategory: draft.subcategory?.trim() || undefined,
        subtopic: draft.subtopic?.trim() || undefined,
        createdAt: now,
        updatedAt: now,
      };

      if (isDbConnectedRef.current) {
        void api
          .createQuestion(draft)
          .then((saved) => {
            setQuestions((prev) => [...prev, saved]);
            showToast('success', 'Question added successfully');
          })
          .catch((err) => {
            showToast(
              'error',
              'Failed to save question',
              err instanceof Error ? err.message : 'Please check admin sign-in.'
            );
          });
        return tempQuestion;
      }

      setQuestions((prev) => [...prev, tempQuestion]);
      showToast('success', 'Question added to local bank');
      return tempQuestion;
    },
    [showToast]
  );

  const addQuestionsBulk = useCallback(
    (drafts: QuestionDraft[], skipDuplicates = false) => {
      if (isDbConnectedRef.current) {
        void api
          .bulkImportQuestions(drafts, skipDuplicates)
          .then((res) => {
            if (res.questions.length > 0) {
              setQuestions((prev) => [...prev, ...res.questions]);
            }
            showToast(
              'success',
              `Imported ${res.added} question${res.added === 1 ? '' : 's'}`,
              res.skipped > 0
                ? `Skipped ${res.skipped} duplicate${res.skipped === 1 ? '' : 's'}.`
                : undefined
            );
          })
          .catch((err) => {
            showToast(
              'error',
              'Bulk import failed',
              err instanceof Error ? err.message : 'Please try again.'
            );
          });
        return { added: drafts.length, skipped: 0 };
      }

      const now = new Date().toISOString();
      let added = 0;
      let skipped = 0;

      setQuestions((prev) => {
        const seen = new Set(prev.map((q) => q.text.trim().toLowerCase()));
        const toAdd: Question[] = [];

        drafts.forEach((draft, idx) => {
          const normalizedText = draft.text.trim().toLowerCase();
          if (skipDuplicates && seen.has(normalizedText)) {
            skipped += 1;
            return;
          }
          seen.add(normalizedText);
          added += 1;
          toAdd.push({
            id: generateId(`q-${idx}`),
            text: draft.text.trim(),
            options: {
              A: draft.options.A.trim(),
              B: draft.options.B.trim(),
              C: draft.options.C.trim(),
              D: draft.options.D.trim(),
            },
            correctAnswer: draft.correctAnswer,
            explanation: draft.explanation?.trim() || undefined,
            context: draft.context?.trim() || undefined,
            contextImageUrl: draft.contextImageUrl?.trim() || undefined,
            contextImageAlt: draft.contextImageAlt?.trim() || undefined,
            category: draft.category?.trim() || undefined,
            subcategory: draft.subcategory?.trim() || undefined,
            subtopic: draft.subtopic?.trim() || undefined,
            createdAt: now,
            updatedAt: now,
          });
        });

        return [...prev, ...toAdd];
      });

      return { added, skipped };
    },
    [showToast]
  );

  const updateQuestion = useCallback(
    (id: string, draft: QuestionDraft) => {
      const now = new Date().toISOString();
      if (isDbConnectedRef.current) {
        void api
          .updateQuestion(id, draft)
          .then((updated) => {
            setQuestions((prev) => prev.map((q) => (q.id === id ? updated : q)));
            showToast('success', 'Question updated successfully');
          })
          .catch((err) => {
            showToast(
              'error',
              'Failed to update question',
              err instanceof Error ? err.message : 'Please try again.'
            );
          });
        return;
      }

      setQuestions((prev) =>
        prev.map((q) =>
          q.id === id
            ? {
                ...q,
                text: draft.text.trim(),
                options: {
                  A: draft.options.A.trim(),
                  B: draft.options.B.trim(),
                  C: draft.options.C.trim(),
                  D: draft.options.D.trim(),
                },
                correctAnswer: draft.correctAnswer,
                explanation: draft.explanation?.trim() || undefined,
                context: draft.context?.trim() || undefined,
                contextImageUrl: draft.contextImageUrl?.trim() || undefined,
                contextImageAlt: draft.contextImageAlt?.trim() || undefined,
                category: draft.category?.trim() || undefined,
                subcategory: draft.subcategory?.trim() || undefined,
                subtopic: draft.subtopic?.trim() || undefined,
                updatedAt: now,
              }
            : q
        )
      );
      showToast('success', 'Question updated');
    },
    [showToast]
  );

  const resetSeenQuestions = useCallback(
    (targetCategories?: string[]) => {
      if (!targetCategories || targetCategories.length === 0) {
        setSeenQuestionIds([]);
        if (isDbConnectedRef.current) {
          void api.resetProgress().catch(() => {});
        }
        showToast('info', 'Question cycle reset', 'All questions are now eligible for new quizzes.');
        return;
      }
      const idsInScope = new Set(
        questions
          .filter((q) => questionMatchesCategorySelections(q, targetCategories))
          .map((q) => q.id)
      );
      setSeenQuestionIds((prev) => {
        const next = prev.filter((id) => !idsInScope.has(id));
        if (isDbConnectedRef.current) {
          void api.saveProgress(next).catch(() => {});
        }
        return next;
      });
      showToast('info', 'Topic cycle reset', 'All questions in selected topic(s) are unseen again.');
    },
    [questions, showToast]
  );

  const deleteQuestion = useCallback(
    (id: string) => {
      if (isDbConnectedRef.current) {
        void api
          .deleteQuestion(id)
          .then(() => {
            setQuestions((prev) => prev.filter((q) => q.id !== id));
            setSeenQuestionIds((prev) => prev.filter((seenId) => seenId !== id));
            showToast('info', 'Question deleted');
          })
          .catch((err) => {
            showToast(
              'error',
              'Failed to delete question',
              err instanceof Error ? err.message : 'Please try again.'
            );
          });
        return;
      }
      setQuestions((prev) => prev.filter((q) => q.id !== id));
      setSeenQuestionIds((prev) => prev.filter((seenId) => seenId !== id));
      showToast('info', 'Question deleted');
    },
    [showToast]
  );

  const deleteQuestionsBulk = useCallback(
    (ids: string[]) => {
      if (isDbConnectedRef.current) {
        void api
          .bulkDeleteQuestions(ids)
          .then(() => {
            const idSet = new Set(ids);
            setQuestions((prev) => prev.filter((q) => !idSet.has(q.id)));
            setSeenQuestionIds((prev) => prev.filter((seenId) => !idSet.has(seenId)));
            showToast('info', `Deleted ${ids.length} question${ids.length === 1 ? '' : 's'}`);
          })
          .catch((err) => {
            showToast(
              'error',
              'Bulk delete failed',
              err instanceof Error ? err.message : 'Please try again.'
            );
          });
        return;
      }
      const idSet = new Set(ids);
      setQuestions((prev) => prev.filter((q) => !idSet.has(q.id)));
      setSeenQuestionIds((prev) => prev.filter((seenId) => !idSet.has(seenId)));
      showToast('info', `Deleted ${ids.length} question${ids.length === 1 ? '' : 's'}`);
    },
    [showToast]
  );

  const resetQuestionsToSample = useCallback(() => {
    if (isDbConnectedRef.current) {
      void api
        .resetQuestions()
        .then((res) => {
          setQuestions(res.questions);
          setSeenQuestionIds([]);
          showToast('success', 'Question bank reset to default questions');
        })
        .catch((err) => {
          showToast(
            'error',
            'Reset failed',
            err instanceof Error ? err.message : 'Please try again.'
          );
        });
      return;
    }
    setQuestions(SAMPLE_QUESTIONS);
    setSeenQuestionIds([]);
    showToast('success', 'Question bank reset to default questions');
  }, [showToast]);

  // Quiz actions
  const startCustomQuiz = useCallback(
    (selectedQuestions: Question[], config: QuizConfig): boolean => {
      if (selectedQuestions.length === 0) {
        showToast('error', 'No questions available', 'Add or select at least one question to start a quiz.');
        return false;
      }
      const randomized = shuffleQuestionsAndOptions(selectedQuestions);
      const session = createActiveSession(randomized, { ...config, order: 'random' });
      setActiveSession(session);
      navigate('quiz');
      return true;
    },
    [navigate, showToast]
  );

  const startDailyQuiz = useCallback((): boolean => {
    if (activeSessionRef.current) {
      showToast('warning', 'Finish or discard your current quiz first');
      return false;
    }

    const progress = refreshDailyQuiz();
    if (!progress) {
      if (questions.length < DAILY_QUESTIONS_PER_DAY) {
        showToast(
          'error',
          'Not enough questions',
          `Add at least ${DAILY_QUESTIONS_PER_DAY} questions to start a daily quiz.`
        );
      }
      return false;
    }

    if (progress.lastCompletedDate === getLocalDateKey()) {
      showToast('info', 'Daily quiz already completed', 'Come back tomorrow for the next 10 questions.');
      return false;
    }

    const questionsById = new Map(questions.map((question) => [question.id, question]));
    const dailyQuestions = progress.batches.flatMap((batch) =>
      batch.questions.flatMap((assignment) => {
        const question = questionsById.get(assignment.questionId);
        return question ? [{ ...question, id: assignment.id }] : [];
      })
    );
    if (dailyQuestions.length === 0) {
      showToast('error', 'No daily questions available', 'The assigned questions are no longer in the question bank.');
      return false;
    }

    return startCustomQuiz(dailyQuestions, {
      categories: [],
      questionCount: dailyQuestions.length,
      order: 'random',
      timerEnabled: false,
      durationMinutes: 15,
      showExplanations: true,
      mode: 'daily',
    });
  }, [questions, refreshDailyQuiz, showToast, startCustomQuiz]);

  const startStreakRecoveryQuiz = useCallback((): boolean => {
    if (activeSessionRef.current) {
      showToast('warning', 'Finish or discard your current quiz first');
      return false;
    }

    const progress = refreshDailyQuiz();
    if (!progress) {
      if (questions.length < DAILY_QUESTIONS_PER_DAY) {
        showToast(
          'error',
          'Not enough questions',
          `A streak recovery challenge requires ${DAILY_QUESTIONS_PER_DAY} questions.`
        );
      }
      return false;
    }
    if (progress.freezesAvailable >= MAX_STREAK_FREEZES) {
      showToast('info', 'You have all your streak freezes already');
      return false;
    }

    const recoveryQuestions = shuffleArray(questions).slice(0, DAILY_QUESTIONS_PER_DAY);
    if (recoveryQuestions.length < DAILY_QUESTIONS_PER_DAY) {
      showToast(
        'error',
        'Not enough questions',
        `A streak recovery challenge requires ${DAILY_QUESTIONS_PER_DAY} questions.`
      );
      return false;
    }

    return startCustomQuiz(recoveryQuestions, {
      categories: [],
      questionCount: DAILY_QUESTIONS_PER_DAY,
      order: 'random',
      timerEnabled: false,
      durationMinutes: 15,
      showExplanations: true,
      mode: 'streak-recovery',
    });
  }, [questions, refreshDailyQuiz, showToast, startCustomQuiz]);

  const startQuiz = useCallback(
    (config: QuizConfig): boolean => {
      const matching =
        config.categories.length === 0
          ? [...questions]
          : questions.filter((q) =>
              questionMatchesCategorySelections(q, config.categories)
            );

      if (matching.length === 0) {
        showToast('error', 'No questions available', 'Select a topic with questions to start a quiz.');
        return false;
      }

      const targetCount =
        config.questionCount > 0 ? Math.min(config.questionCount, matching.length) : matching.length;
      const matchingIds = new Set(matching.map((q) => q.id));
      const seenSet = new Set(seenQuestionIds);

      const unseen = matching.filter((q) => !seenSet.has(q.id));
      const seen = matching.filter((q) => seenSet.has(q.id));

      let picked: Question[] = [];
      let nextSeenIds: string[];

      if (unseen.length >= targetCount) {
        picked = shuffleArray(unseen).slice(0, targetCount);
        nextSeenIds = [...seenQuestionIds, ...picked.map((q) => q.id)];
      } else if (unseen.length === 0) {
        picked = shuffleArray(matching).slice(0, targetCount);
        const otherSeen = seenQuestionIds.filter((id) => !matchingIds.has(id));
        nextSeenIds = [...otherSeen, ...picked.map((q) => q.id)];
        showToast(
          'info',
          'Fresh cycle started!',
          'You visited all questions in this scope, so the pool has been reset.'
        );
      } else {
        const remainingNeed = targetCount - unseen.length;
        const freshFill = shuffleArray(seen).slice(0, remainingNeed);
        picked = [...shuffleArray(unseen), ...freshFill];
        const otherSeen = seenQuestionIds.filter((id) => !matchingIds.has(id));
        nextSeenIds = [...otherSeen, ...freshFill.map((q) => q.id)];
        showToast(
          'info',
          'Completed full question cycle!',
          `Included all ${unseen.length} remaining new question${unseen.length === 1 ? '' : 's'} and refilled ${freshFill.length} from a fresh cycle.`
        );
      }

      setSeenQuestionIds(nextSeenIds);
      if (isDbConnectedRef.current) {
        void api.saveProgress(nextSeenIds).catch(() => {});
      }
      return startCustomQuiz(picked, { ...config, order: 'random' });
    },
    [questions, seenQuestionIds, showToast, startCustomQuiz]
  );

  const resumeQuiz = useCallback(() => {
    if (!activeSessionRef.current) return;
    setActiveSession((prev) => (prev ? { ...prev, isPaused: false } : prev));
    navigate('quiz');
  }, [navigate]);

  const discardActiveSession = useCallback(() => {
    setActiveSession(null);
    showToast('info', 'Active quiz discarded');
    if (currentPage === 'quiz') {
      navigate('dashboard');
    }
  }, [currentPage, navigate, showToast]);

  const selectOption = useCallback((option: OptionKey) => {
    setActiveSession((prev) => {
      if (!prev) return prev;
      const question = prev.questions[prev.currentIndex];
      if (!question) return prev;
      const existing = prev.attempts[question.id] ?? createEmptyAttempt(question.id);
      if (existing.submitted) return prev;

      return {
        ...prev,
        attempts: {
          ...prev.attempts,
          [question.id]: {
            ...existing,
            selectedOption: option,
          },
        },
      };
    });
  }, []);

  const submitAnswer = useCallback(() => {
    setActiveSession((prev) => {
      if (!prev) return prev;
      const question = prev.questions[prev.currentIndex];
      if (!question) return prev;
      const existing = prev.attempts[question.id];
      if (!existing || existing.submitted || !existing.selectedOption) return prev;

      const isCorrect = existing.selectedOption === question.correctAnswer;
      return {
        ...prev,
        attempts: {
          ...prev.attempts,
          [question.id]: {
            ...existing,
            submitted: true,
            isCorrect,
            submittedAt: new Date().toISOString(),
          },
        },
      };
    });
  }, []);

  const resetQuestionAnswer = useCallback((questionId?: string) => {
    setActiveSession((prev) => {
      if (!prev) return prev;
      const targetId = questionId ?? prev.questions[prev.currentIndex]?.id;
      if (!targetId) return prev;
      const existing = prev.attempts[targetId];
      if (!existing) return prev;

      return {
        ...prev,
        attempts: {
          ...prev.attempts,
          [targetId]: {
            ...existing,
            selectedOption: null,
            submitted: false,
            isCorrect: null,
            submittedAt: undefined,
          },
        },
      };
    });
  }, []);

  const toggleMarkForReview = useCallback((questionId?: string) => {
    setActiveSession((prev) => {
      if (!prev) return prev;
      const targetId = questionId ?? prev.questions[prev.currentIndex]?.id;
      if (!targetId) return prev;
      const existing = prev.attempts[targetId] ?? createEmptyAttempt(targetId);

      return {
        ...prev,
        attempts: {
          ...prev.attempts,
          [targetId]: {
            ...existing,
            markedForReview: !existing.markedForReview,
          },
        },
      };
    });
  }, []);

  const goToQuestion = useCallback((index: number) => {
    setActiveSession((prev) => {
      if (!prev) return prev;
      const safeIndex = Math.min(Math.max(0, index), prev.questions.length - 1);
      return { ...prev, currentIndex: safeIndex };
    });
  }, []);

  const nextQuestion = useCallback(() => {
    setActiveSession((prev) => {
      if (!prev) return prev;
      if (prev.currentIndex >= prev.questions.length - 1) return prev;
      return { ...prev, currentIndex: prev.currentIndex + 1 };
    });
  }, []);

  const prevQuestion = useCallback(() => {
    setActiveSession((prev) => {
      if (!prev) return prev;
      if (prev.currentIndex <= 0) return prev;
      return { ...prev, currentIndex: prev.currentIndex - 1 };
    });
  }, []);

  const togglePauseTimer = useCallback(() => {
    setActiveSession((prev) => (prev ? { ...prev, isPaused: !prev.isPaused } : prev));
  }, []);

  // Results & History actions
  const viewResult = useCallback(
    (result: QuizResult) => {
      setViewedResult(result);
      navigate('results');
    },
    [navigate]
  );

  const retryIncorrectQuestions = useCallback(
    (result: QuizResult): boolean => {
      const incorrectQuestions = result.questions.filter((q) => {
        const attempt = result.attempts[q.id];
        return attempt?.submitted && attempt.selectedOption !== q.correctAnswer;
      });
      if (incorrectQuestions.length === 0) {
        showToast('info', 'No incorrect questions to retry');
        return false;
      }
      const nextConfig: QuizConfig = {
        ...result.config,
        questionCount: incorrectQuestions.length,
        order: 'random',
        mode: undefined,
      };
      showToast(
        'info',
        `Retrying ${incorrectQuestions.length} incorrect question${incorrectQuestions.length === 1 ? '' : 's'}`
      );
      return startCustomQuiz(incorrectQuestions, nextConfig);
    },
    [showToast, startCustomQuiz]
  );

  const restartQuiz = useCallback(
    (result: QuizResult): boolean => {
      return startCustomQuiz(result.questions, {
        ...result.config,
        order: 'random',
        mode: undefined,
      });
    },
    [startCustomQuiz]
  );

  const clearHistory = useCallback(() => {
    setQuizHistory([]);
    setViewedResult(null);
    if (isDbConnectedRef.current) {
      void api.clearHistory().catch(() => {});
    }
    showToast('info', 'Quiz history cleared');
  }, [showToast]);

  // Settings & backup
  const updateSettings = useCallback((partial: Partial<AppSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...partial };
      if (isDbConnectedRef.current) {
        void api.saveSettings(next).catch(() => {});
      }
      return next;
    });
  }, []);

  const importFullBackup = useCallback(
    (data: {
      questions?: Question[];
      history?: QuizResult[];
      settings?: Partial<AppSettings>;
      seenQuestionIds?: string[];
    }) => {
      let questionsCount = 0;
      let historyCount = 0;

      if (Array.isArray(data.questions)) {
        setQuestions(data.questions);
        questionsCount = data.questions.length;
      }
      if (Array.isArray(data.history)) {
        setQuizHistory(data.history);
        setViewedResult(data.history[0] ?? null);
        historyCount = data.history.length;
      }
      if (data.settings && typeof data.settings === 'object') {
        setSettings((prev) => ({ ...prev, ...data.settings }));
      }
      if (Array.isArray(data.seenQuestionIds)) {
        setSeenQuestionIds(data.seenQuestionIds);
      }
      if (isDbConnectedRef.current) {
        void api.restoreBackup(data).catch(() => {
          showToast('warning', 'Restored locally only', 'Sign in as admin to sync backup changes.');
        });
      }
      showToast('success', 'Backup restored successfully', `Loaded ${questionsCount} questions.`);
      return { questionsCount, historyCount };
    },
    [showToast]
  );

  const resetAllData = useCallback(() => {
    clearAllStoredData();
    setStoredAdminToken(null);
    setQuestions(SAMPLE_QUESTIONS);
    setActiveSession(null);
    setQuizHistory([]);
    setViewedResult(null);
    setSeenQuestionIds([]);
    commitDailyQuizProgress(null);
    setIsAdminAuthenticated(false);
    setSettings(DEFAULT_SETTINGS);
    if (isDbConnectedRef.current) {
      void api.resetAll().catch(() => {});
    }
    navigate('dashboard');
    showToast('info', 'All data reset to defaults');
  }, [commitDailyQuizProgress, navigate, showToast]);

  useEffect(() => {
    const timers = toastTimersRef.current;
    return () => {
      timers.forEach((timer) => window.clearTimeout(timer));
      timers.clear();
    };
  }, []);

  const value: AppContextValue = {
    backendStatus,
    backendMessage,
    refreshBackendConnection,
    currentPage,
    navigate,
    questions,
    categories,
    addQuestion,
    addQuestionsBulk,
    updateQuestion,
    deleteQuestion,
    deleteQuestionsBulk,
    resetQuestionsToSample,
    isAdminAuthenticated,
    loginAdmin,
    logoutAdmin,
    seenQuestionIds,
    resetSeenQuestions,
    dailyQuizProgress,
    refreshDailyQuiz,
    startDailyQuiz,
    startStreakRecoveryQuiz,
    activeSession,
    startQuiz,
    startCustomQuiz,
    resumeQuiz,
    discardActiveSession,
    selectOption,
    submitAnswer,
    resetQuestionAnswer,
    toggleMarkForReview,
    goToQuestion,
    nextQuestion,
    prevQuestion,
    togglePauseTimer,
    finishQuiz,
    quizHistory,
    viewedResult,
    viewResult,
    retryIncorrectQuestions,
    restartQuiz,
    clearHistory,
    settings,
    updateSettings,
    importFullBackup,
    resetAllData,
    toasts,
    showToast,
    dismissToast,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used inside AppProvider');
  }
  return ctx;
}
