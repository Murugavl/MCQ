import React, { useEffect } from 'react';
import {
  CalendarDays,
  CheckCircle2,
  Flame,
  Play,
  Shield,
  Snowflake,
  Trophy,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { DAILY_QUESTIONS_PER_DAY, getLocalDateKey, MAX_STREAK_FREEZES } from '../utils/dailyQuiz';

export const DailyQuiz: React.FC = () => {
  const {
    activeSession,
    dailyQuizProgress,
    discardActiveSession,
    navigate,
    questions,
    refreshDailyQuiz,
    resumeQuiz,
    startDailyQuiz,
    startStreakRecoveryQuiz,
  } = useApp();

  useEffect(() => {
    refreshDailyQuiz();
    const interval = window.setInterval(refreshDailyQuiz, 60_000);
    return () => window.clearInterval(interval);
  }, [refreshDailyQuiz]);

  const today = getLocalDateKey();
  const completedToday = dailyQuizProgress?.lastCompletedDate === today;
  const totalDailyQuestions =
    dailyQuizProgress?.batches.reduce((sum, batch) => sum + batch.questions.length, 0) ?? 0;
  const expectedDailyIds =
    dailyQuizProgress?.batches
      .flatMap((batch) => batch.questions.map((question) => question.id))
      .sort() ?? [];
  const activeDailyIds =
    activeSession?.questions.map((question) => question.id).sort() ?? [];
  const activeDailyQuizIsStale =
    activeSession?.config.mode === 'daily' &&
    (expectedDailyIds.length !== activeDailyIds.length ||
      expectedDailyIds.some((id, index) => id !== activeDailyIds[index]));
  const activeAnsweredCount = activeSession
    ? Object.values(activeSession.attempts).filter((attempt) => attempt.submitted).length
    : 0;

  return (
    <div className="animate-fade-in mx-auto max-w-4xl space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full bg-orange-50 px-3 py-1 text-xs font-semibold text-orange-700">
            <Flame className="h-3.5 w-3.5" />
            Build your daily streak
          </div>
          <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Daily Quiz
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-500">
            Ten random questions are added each day. Complete the full accumulated quiz to keep
            your streak going.
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate('dashboard')}
          className="self-start rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 sm:self-auto"
        >
          Dashboard
        </button>
      </header>

      <section className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-orange-200 bg-gradient-to-br from-orange-50 to-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-orange-800">Current streak</span>
            <Flame className="h-5 w-5 text-orange-500" />
          </div>
          <p className="mt-3 text-4xl font-bold tracking-tight text-slate-900 tabular-nums">
            {dailyQuizProgress?.currentStreak ?? 0}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {(dailyQuizProgress?.currentStreak ?? 0) === 1 ? 'day' : 'days'}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-600">Best streak</span>
            <Trophy className="h-5 w-5 text-amber-500" />
          </div>
          <p className="mt-3 text-4xl font-bold tracking-tight text-slate-900 tabular-nums">
            {dailyQuizProgress?.bestStreak ?? 0}
          </p>
          <p className="mt-1 text-xs text-slate-500">days</p>
        </div>
        <div className="rounded-2xl border border-sky-200 bg-sky-50/60 p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-sky-900">Streak freezes</span>
            <Snowflake className="h-5 w-5 text-sky-600" />
          </div>
          <p className="mt-3 text-4xl font-bold tracking-tight text-slate-900 tabular-nums">
            {dailyQuizProgress?.freezesAvailable ?? MAX_STREAK_FREEZES}
            <span className="ml-1 text-lg font-semibold text-slate-400">/ {MAX_STREAK_FREEZES}</span>
          </p>
          <p className="mt-1 text-xs text-slate-500">available to cover a missed day</p>
        </div>
      </section>

      {activeSession && (
        <section className="flex flex-col gap-4 rounded-2xl border border-indigo-200 bg-indigo-50/70 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-sm font-semibold text-indigo-950">
              {activeDailyQuizIsStale
                ? 'An earlier daily set is in progress'
                : activeSession.config.mode === 'daily'
                ? 'Daily quiz in progress'
                : activeSession.config.mode === 'streak-recovery'
                  ? 'Streak recovery challenge in progress'
                  : 'Another quiz is in progress'}
            </h2>
            <p className="mt-1 text-xs text-indigo-800/80 tabular-nums">
              Question {activeSession.currentIndex + 1} of {activeSession.questions.length} ·{' '}
              {activeAnsweredCount} answered
            </p>
            <p className="mt-1 text-xs text-indigo-800/80">
              {activeDailyQuizIsStale
                ? 'Today’s quiz has grown. Discard this session and start the current set to count today’s streak.'
                : 'Resume or discard it before starting a different quiz.'}
            </p>
          </div>
          <div className="flex shrink-0 gap-2">
            <button
              type="button"
              onClick={discardActiveSession}
              className="rounded-xl border border-indigo-200 bg-white px-3.5 py-2 text-xs font-semibold text-indigo-800 hover:bg-indigo-100"
            >
              Discard
            </button>
            <button
              type="button"
              onClick={resumeQuiz}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              <Play className="h-3.5 w-3.5" />
              Resume quiz
            </button>
          </div>
        </section>
      )}

      <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm sm:p-7">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <CalendarDays className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-slate-900">Today’s accumulated quiz</h2>
              <p className="mt-1 text-sm text-slate-500">
                {totalDailyQuestions > 0
                  ? `Day ${dailyQuizProgress?.batches.length ?? 1} · ${totalDailyQuestions} questions from all topics`
                  : questions.length < DAILY_QUESTIONS_PER_DAY
                    ? `Add at least ${DAILY_QUESTIONS_PER_DAY} questions to your bank to begin.`
                    : 'Daily progress could not be loaded. Check browser storage and refresh.'}
              </p>
              {completedToday && (
                <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                  <CheckCircle2 className="h-4 w-4" />
                  Completed for today. Another 10 questions arrive tomorrow.
                </p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={startDailyQuiz}
            disabled={completedToday || Boolean(activeSession) || totalDailyQuestions === 0}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Play className="h-4 w-4" />
            {completedToday ? 'Completed today' : 'Start daily quiz'}
          </button>
        </div>
      </section>

      <section className="flex flex-col gap-4 rounded-2xl border border-sky-200 bg-sky-50/50 p-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-sky-600 shadow-sm">
            <Shield className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Restore a streak freeze</h2>
            <p className="mt-1 max-w-xl text-xs leading-relaxed text-slate-600">
              Complete a separate 10-question random challenge to restore one freeze you’ve used.
              You can hold up to {MAX_STREAK_FREEZES}.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={startStreakRecoveryQuiz}
          disabled={
            Boolean(activeSession) ||
            !dailyQuizProgress ||
            dailyQuizProgress.freezesAvailable >= MAX_STREAK_FREEZES ||
            questions.length < DAILY_QUESTIONS_PER_DAY
          }
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-sky-300 bg-white px-4 py-2.5 text-sm font-semibold text-sky-800 transition-colors hover:bg-sky-100 disabled:cursor-not-allowed disabled:opacity-45"
        >
          <Snowflake className="h-4 w-4" />
          {dailyQuizProgress?.freezesAvailable === MAX_STREAK_FREEZES
            ? 'All freezes available'
            : 'Start 10-question challenge'}
        </button>
      </section>
    </div>
  );
};
