import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  Flag,
  GraduationCap,
  Grid2x2,
  Lightbulb,
  Pause,
  Play,
  RotateCcw,
  Send,
  X,
  XCircle,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { OPTION_KEYS, type OptionKey } from '../types';
import { ConfirmModal } from '../components/ConfirmModal';
import { QuestionStimulus } from '../components/QuestionStimulus';
import { formatDuration, getCategoryLabel } from '../utils/quizHelpers';

export const QuizScreen: React.FC = () => {
  const {
    activeSession,
    settings,
    selectOption,
    submitAnswer,
    resetQuestionAnswer,
    toggleMarkForReview,
    goToQuestion,
    nextQuestion,
    prevQuestion,
    togglePauseTimer,
    finishQuiz,
    navigate,
  } = useApp();

  const [navigatorOpen, setNavigatorOpen] = useState(false);
  const [finishModalOpen, setFinishModalOpen] = useState(false);
  const [exitModalOpen, setExitModalOpen] = useState(false);

  const session = activeSession;
  const totalQuestions = session?.questions.length ?? 0;
  const currentIndex = session?.currentIndex ?? 0;
  const currentQuestion = session?.questions[currentIndex] ?? null;
  const currentAttempt = currentQuestion && session ? session.attempts[currentQuestion.id] : null;

  const isSubmitted = Boolean(currentAttempt?.submitted);
  const selectedOption = currentAttempt?.selectedOption ?? null;
  const isCorrect = isSubmitted && currentQuestion && selectedOption === currentQuestion.correctAnswer;
  const isMarked = Boolean(currentAttempt?.markedForReview);

  // Summary counts for progress & navigator
  const statusCounts = useMemo(() => {
    if (!session) {
      return { answered: 0, unanswered: 0, marked: 0, correct: 0, incorrect: 0 };
    }
    let answered = 0;
    let marked = 0;
    let correct = 0;
    let incorrect = 0;
    session.questions.forEach((q) => {
      const a = session.attempts[q.id];
      if (a?.markedForReview) marked += 1;
      if (a?.submitted && a.selectedOption) {
        answered += 1;
        if (a.selectedOption === q.correctAnswer) correct += 1;
        else incorrect += 1;
      }
    });
    return {
      answered,
      unanswered: session.questions.length - answered,
      marked,
      correct,
      incorrect,
    };
  }, [session]);

  // Keyboard shortcuts
  useEffect(() => {
    if (!settings.keyboardShortcuts || !session || !currentQuestion) return;
    if (finishModalOpen || exitModalOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')
      ) {
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      const key = e.key.toUpperCase();
      if (key === 'A' || key === '1') {
        if (!isSubmitted) selectOption('A');
      } else if (key === 'B' || key === '2') {
        if (!isSubmitted) selectOption('B');
      } else if (key === 'C' || key === '3') {
        if (!isSubmitted) selectOption('C');
      } else if (key === 'D' || key === '4') {
        if (!isSubmitted) selectOption('D');
      } else if (key === 'ENTER') {
        if (!isSubmitted && selectedOption) {
          e.preventDefault();
          submitAnswer();
        }
      } else if (e.key === 'ArrowRight') {
        if (currentIndex < totalQuestions - 1) nextQuestion();
      } else if (e.key === 'ArrowLeft') {
        if (currentIndex > 0) prevQuestion();
      } else if (key === 'F') {
        toggleMarkForReview();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    settings.keyboardShortcuts,
    session,
    currentQuestion,
    finishModalOpen,
    exitModalOpen,
    isSubmitted,
    selectedOption,
    currentIndex,
    totalQuestions,
    selectOption,
    submitAnswer,
    nextQuestion,
    prevQuestion,
    toggleMarkForReview,
  ]);

  if (!session || !currentQuestion) {
    return (
      <div className="flex min-h-screen items-center justify-center p-6">
        <div className="max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <h1 className="text-lg font-semibold text-slate-900">No active quiz session</h1>
          <p className="mt-2 text-sm text-slate-500">
            Configure a new practice quiz to get started.
          </p>
          <button
            type="button"
            onClick={() => navigate('start-quiz')}
            className="mt-5 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            Start a Quiz
          </button>
        </div>
      </div>
    );
  }

  const timerEnabled = session.config.timerEnabled;
  const totalSecondsLimit = Math.max(1, Math.round(session.config.durationMinutes * 60));
  const remainingSeconds = Math.max(0, totalSecondsLimit - session.elapsedSeconds);
  const isLowTime = timerEnabled && remainingSeconds <= 60;

  const progressPercent =
    totalQuestions > 0 ? Math.round((statusCounts.answered / totalQuestions) * 100) : 0;

  const isLastQuestion = currentIndex === totalQuestions - 1;

  const handleExitClick = () => {
    if (settings.confirmBeforeExit) {
      setExitModalOpen(true);
    } else {
      navigate('dashboard');
    }
  };

  const getOptionStyles = (option: OptionKey) => {
    const isSelected = selectedOption === option;
    const isCorrectOption = currentQuestion.correctAnswer === option;

    if (!isSubmitted) {
      if (isSelected) {
        return {
          container:
            'border-indigo-600 bg-indigo-50/70 ring-1 ring-indigo-600/30 shadow-sm cursor-pointer',
          badge: 'bg-indigo-600 text-white border-indigo-600',
          text: 'text-slate-900 font-medium',
          trailing: null,
        };
      }
      return {
        container:
          'border-slate-200 bg-white hover:border-indigo-300 hover:bg-slate-50/80 cursor-pointer',
        badge: 'bg-slate-100 text-slate-600 border-slate-200 group-hover:bg-indigo-50 group-hover:text-indigo-700',
        text: 'text-slate-800',
        trailing: null,
      };
    }

    // After submission
    if (isCorrectOption) {
      return {
        container: 'border-emerald-500 bg-emerald-50 ring-1 ring-emerald-500/20 cursor-default',
        badge: 'bg-emerald-600 text-white border-emerald-600',
        text: 'text-emerald-950 font-medium',
        trailing: (
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
            <Check className="h-3.5 w-3.5" />
            Correct
          </span>
        ),
      };
    }

    if (isSelected && !isCorrectOption) {
      return {
        container: 'border-rose-500 bg-rose-50 ring-1 ring-rose-500/20 cursor-default',
        badge: 'bg-rose-600 text-white border-rose-600',
        text: 'text-rose-950 font-medium',
        trailing: (
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-semibold text-rose-700">
            <X className="h-3.5 w-3.5" />
            Your Answer
          </span>
        ),
      };
    }

    return {
      container: 'border-slate-200/70 bg-slate-50/50 opacity-65 cursor-default',
      badge: 'bg-slate-100 text-slate-400 border-slate-200',
      text: 'text-slate-500',
      trailing: null,
    };
  };

  const renderNavigatorGrid = (closeOnSelect = false) => (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-slate-900">Question Navigator</h3>
        <span className="text-xs font-medium text-slate-500 tabular-nums">
          {statusCounts.answered}/{totalQuestions} answered
        </span>
      </div>

      <div className="grid max-h-[50vh] grid-cols-5 gap-2 overflow-y-auto p-1">
        {session.questions.map((q, idx) => {
          const attempt = session.attempts[q.id];
          const isCurrent = idx === currentIndex;
          const submitted = Boolean(attempt?.submitted);
          const flagged = Boolean(attempt?.markedForReview);
          const correct = submitted && attempt?.selectedOption === q.correctAnswer;

          let btnClass = 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50';
          if (submitted && correct) {
            btnClass = 'border-emerald-300 bg-emerald-50 text-emerald-700 font-semibold';
          } else if (submitted && !correct) {
            btnClass = 'border-rose-300 bg-rose-50 text-rose-700 font-semibold';
          } else if (attempt?.selectedOption) {
            btnClass = 'border-indigo-300 bg-indigo-50 text-indigo-700 font-semibold';
          }

          if (isCurrent) {
            btnClass += ' ring-2 ring-indigo-600 ring-offset-1';
          }

          return (
            <button
              key={q.id}
              type="button"
              onClick={() => {
                goToQuestion(idx);
                if (closeOnSelect) setNavigatorOpen(false);
              }}
              aria-label={`Go to question ${idx + 1}${flagged ? ', marked for review' : ''}`}
              className={`relative flex h-10 items-center justify-center rounded-xl border text-xs tabular-nums transition-all ${btnClass}`}
            >
              {idx + 1}
              {flagged && (
                <span
                  className="absolute -right-1 -top-1 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-amber-500 text-white shadow-sm"
                  aria-hidden="true"
                >
                  <Flag className="h-2 w-2 fill-current" />
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Status Legend */}
      <div className="space-y-2 border-t border-slate-100 pt-3 text-xs text-slate-600">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
            Answered (Correct)
          </span>
          <span className="font-semibold tabular-nums">{statusCounts.correct}</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-rose-500" />
            Answered (Incorrect)
          </span>
          <span className="font-semibold tabular-nums">{statusCounts.incorrect}</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
            Unanswered
          </span>
          <span className="font-semibold tabular-nums">{statusCounts.unanswered}</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
            Marked for Review
          </span>
          <span className="font-semibold tabular-nums">{statusCounts.marked}</span>
        </div>
      </div>

      <button
        type="button"
        onClick={() => {
          if (closeOnSelect) setNavigatorOpen(false);
          setFinishModalOpen(true);
        }}
        className="w-full rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-slate-800"
      >
        Finish &amp; View Results
      </button>
    </div>
  );

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      {/* Minimal Top Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleExitClick}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Dashboard</span>
            </button>

            <div className="hidden items-center gap-2 sm:flex">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-600 text-white">
                <GraduationCap className="h-4 w-4" />
              </div>
              <span className="text-sm font-bold text-slate-900">PrepDesk</span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {/* Timer / Elapsed */}
            <div
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold tabular-nums ${
                isLowTime
                  ? 'border-rose-200 bg-rose-50 text-rose-700'
                  : 'border-slate-200 bg-slate-50 text-slate-700'
              }`}
            >
              <Clock className={`h-3.5 w-3.5 ${isLowTime ? 'text-rose-600' : 'text-slate-400'}`} />
              <span>
                {timerEnabled
                  ? formatDuration(remainingSeconds)
                  : formatDuration(session.elapsedSeconds)}
              </span>
              {timerEnabled && (
                <button
                  type="button"
                  onClick={togglePauseTimer}
                  aria-label={session.isPaused ? 'Resume timer' : 'Pause timer'}
                  className="ml-0.5 rounded p-0.5 text-slate-500 hover:bg-white hover:text-slate-900"
                >
                  {session.isPaused ? <Play className="h-3 w-3" /> : <Pause className="h-3 w-3" />}
                </button>
              )}
            </div>

            {/* Mobile navigator trigger */}
            <button
              type="button"
              onClick={() => setNavigatorOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 lg:hidden"
            >
              <Grid2x2 className="h-3.5 w-3.5" />
              <span>
                {currentIndex + 1}/{totalQuestions}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setFinishModalOpen(true)}
              className="hidden rounded-xl bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-slate-800 sm:inline-flex"
            >
              Finish Quiz
            </button>
          </div>
        </div>

        {/* Thin Progress Bar */}
        <div className="h-1 w-full bg-slate-100">
          <div
            className="h-full bg-indigo-600 transition-all duration-300"
            style={{ width: `${progressPercent}%` }}
            role="progressbar"
            aria-valuenow={progressPercent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Quiz progress"
          />
        </div>
      </header>

      {/* Main Quiz Body */}
      <main className="mx-auto flex w-full max-w-6xl flex-1 gap-6 px-4 py-6 sm:px-6 lg:py-8">
        {/* Focused Single Question Card */}
        <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col">
          {/* Paused Overlay Banner */}
          {session.isPaused && (
            <div className="mb-4 flex items-center justify-between rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
              <span className="font-medium">Quiz timer is paused.</span>
              <button
                type="button"
                onClick={togglePauseTimer}
                className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-600"
              >
                <Play className="h-3.5 w-3.5" />
                Resume
              </button>
            </div>
          )}

          <div
            key={currentQuestion.id}
            className="animate-fade-in rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-8"
          >
            {/* Question Header Row */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-semibold text-indigo-600 tabular-nums">
                  Question {currentIndex + 1} of {totalQuestions}
                </span>
                <span className="text-slate-300">·</span>
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
                  {getCategoryLabel(currentQuestion.category)}
                </span>
                {session.config.mode && (
                  <span className="rounded-full bg-orange-50 px-2.5 py-0.5 text-xs font-semibold text-orange-700">
                    {session.config.mode === 'daily' ? 'Daily Quiz' : 'Streak Recovery'}
                  </span>
                )}
                {currentQuestion.subcategory && (
                  <span className="rounded-full bg-violet-50 px-2.5 py-0.5 text-xs font-medium text-violet-700">
                    {currentQuestion.subcategory}
                  </span>
                )}
                {isMarked && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-700 border border-amber-200">
                    <Flag className="h-3 w-3 fill-current" />
                    Marked for Review
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={() => toggleMarkForReview()}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
                  isMarked
                    ? 'border-amber-300 bg-amber-50 text-amber-700 hover:bg-amber-100'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                <Flag className={`h-3.5 w-3.5 ${isMarked ? 'fill-current' : ''}`} />
                {isMarked ? 'Marked' : 'Mark for Review'}
              </button>
            </div>

            {/* Question Prompt */}
            <h1 className="mt-5 text-lg font-semibold leading-relaxed text-slate-900 sm:text-xl">
              {currentQuestion.text}
            </h1>

            <QuestionStimulus
              context={currentQuestion.context}
              imageUrl={currentQuestion.contextImageUrl}
              imageAlt={currentQuestion.contextImageAlt}
            />

            {/* Options List */}
            <div className="mt-6 space-y-3" role="radiogroup" aria-label="Answer options">
              {OPTION_KEYS.map((option) => {
                const styles = getOptionStyles(option);
                const isSelected = selectedOption === option;
                return (
                  <button
                    key={option}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    disabled={isSubmitted}
                    onClick={() => selectOption(option)}
                    className={`group flex w-full items-center justify-between gap-3 rounded-2xl border p-4 text-left transition-all duration-150 ${styles.container}`}
                  >
                    <div className="flex min-w-0 items-center gap-3.5">
                      <span
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border text-sm font-bold transition-colors ${styles.badge}`}
                      >
                        {option}
                      </span>
                      <span className={`text-sm leading-snug sm:text-base ${styles.text}`}>
                        {currentQuestion.options[option]}
                      </span>
                    </div>
                    {styles.trailing}
                  </button>
                );
              })}
            </div>

            {/* Validation Feedback Banner */}
            {isSubmitted && (
              <div className="animate-fade-in mt-6 space-y-3">
                {isCorrect ? (
                  <div
                    role="status"
                    className="flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4"
                  >
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                    <div>
                      <p className="text-sm font-bold text-emerald-800">Correct Answer!</p>
                      <p className="mt-0.5 text-xs text-emerald-700">
                        Great job — Option {currentQuestion.correctAnswer} is right.
                      </p>
                    </div>
                  </div>
                ) : (
                  <div
                    role="status"
                    className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4"
                  >
                    <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
                    <div>
                      <p className="text-sm font-bold text-rose-800">Incorrect Answer!</p>
                      <p className="mt-0.5 text-xs text-rose-700">
                        The correct answer is{' '}
                        <span className="font-semibold">
                          Option {currentQuestion.correctAnswer}:{' '}
                          {currentQuestion.options[currentQuestion.correctAnswer]}
                        </span>
                      </p>
                    </div>
                  </div>
                )}

                {/* Explanation (only shown after submission when enabled) */}
                {session.config.showExplanations && currentQuestion.explanation && (
                  <div className="flex items-start gap-3 rounded-2xl border border-indigo-100 bg-indigo-50/50 p-4">
                    <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
                    <div className="text-sm leading-relaxed text-slate-700">
                      <span className="font-semibold text-slate-900">Explanation: </span>
                      {currentQuestion.explanation}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Action & Navigation Footer */}
            <div className="mt-7 flex flex-col gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
              <button
                type="button"
                onClick={prevQuestion}
                disabled={currentIndex === 0}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ArrowLeft className="h-4 w-4" />
                Previous
              </button>

              <div className="flex flex-wrap items-center justify-center gap-2.5">
                {!isSubmitted ? (
                  <button
                    type="button"
                    onClick={submitAnswer}
                    disabled={!selectedOption}
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-45 sm:flex-initial"
                  >
                    <Send className="h-4 w-4" />
                    Submit Answer
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => resetQuestionAnswer(currentQuestion.id)}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900"
                  >
                    <RotateCcw className="h-4 w-4" />
                    Reset Question
                  </button>
                )}

                {isLastQuestion ? (
                  <button
                    type="button"
                    onClick={() => setFinishModalOpen(true)}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-emerald-700"
                  >
                    Finish Quiz
                    <CheckCircle2 className="h-4 w-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={nextQuestion}
                    className={`inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold transition-colors ${
                      isSubmitted
                        ? 'bg-indigo-600 text-white shadow-sm hover:bg-indigo-700'
                        : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    Next
                    <ArrowRight className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Subtle keyboard hint */}
          {settings.keyboardShortcuts && (
            <p className="mt-4 hidden text-center text-xs text-slate-400 sm:block">
              Shortcuts: <kbd className="rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[11px] font-medium text-slate-500">A–D</kbd> select ·{' '}
              <kbd className="rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[11px] font-medium text-slate-500">Enter</kbd> submit ·{' '}
              <kbd className="rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[11px] font-medium text-slate-500">←/→</kbd> navigate ·{' '}
              <kbd className="rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[11px] font-medium text-slate-500">F</kbd> mark for review
            </p>
          )}
        </div>

        {/* Desktop Question Navigator Sidebar */}
        <aside className="hidden w-72 shrink-0 lg:block">
          <div className="sticky top-24 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
            {renderNavigatorGrid(false)}
          </div>
        </aside>
      </main>

      {/* Mobile Question Navigator Drawer */}
      {navigatorOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-slate-900/40 backdrop-blur-[1px]"
            onClick={() => setNavigatorOpen(false)}
          />
          <div className="animate-fade-in absolute bottom-0 left-0 right-0 max-h-[80vh] overflow-y-auto rounded-t-3xl bg-white p-6 shadow-2xl">
            <div className="mb-3 flex justify-end">
              <button
                type="button"
                onClick={() => setNavigatorOpen(false)}
                aria-label="Close question navigator"
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {renderNavigatorGrid(true)}
          </div>
        </div>
      )}

      {/* Finish Confirmation Modal */}
      <ConfirmModal
        open={finishModalOpen}
        title="Finish this quiz?"
        description={
          session.config.mode
            ? 'Submit every question before finishing this challenge. Your streak or freeze is awarded after all answers are submitted.'
            : 'Submit your quiz now to view your full score breakdown, accuracy, and question explanations.'
        }
        confirmLabel="Submit & View Results"
        cancelLabel="Continue Quiz"
        variant={statusCounts.unanswered > 0 ? 'warning' : 'primary'}
        details={
          <div className="grid grid-cols-3 gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-center text-xs">
            <div>
              <p className="font-bold text-slate-900 tabular-nums">{statusCounts.answered}</p>
              <p className="text-slate-500">Answered</p>
            </div>
            <div>
              <p className="font-bold text-amber-600 tabular-nums">{statusCounts.unanswered}</p>
              <p className="text-slate-500">Unanswered</p>
            </div>
            <div>
              <p className="font-bold text-indigo-600 tabular-nums">{statusCounts.marked}</p>
              <p className="text-slate-500">Marked</p>
            </div>
          </div>
        }
        onCancel={() => setFinishModalOpen(false)}
        onConfirm={() => {
          setFinishModalOpen(false);
          finishQuiz(false);
        }}
      />

      {/* Exit Confirmation Modal */}
      <ConfirmModal
        open={exitModalOpen}
        title="Return to Dashboard?"
        description="Your progress is saved automatically. You can resume this exact quiz anytime from the Dashboard or sidebar."
        confirmLabel="Go to Dashboard"
        cancelLabel="Stay in Quiz"
        onCancel={() => setExitModalOpen(false)}
        onConfirm={() => {
          setExitModalOpen(false);
          navigate('dashboard');
        }}
      />
    </div>
  );
};
