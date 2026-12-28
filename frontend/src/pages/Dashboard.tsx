import React, { useMemo } from 'react';
import {
  ArrowRight,
  BookOpen,
  BookOpenCheck,
  CalendarDays,
  CheckCircle2,
  Clock,
  FolderKanban,
  Play,
  RotateCcw,
  Target,
  TrendingUp,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  formatDuration,
  formatRelativeDate,
  getCategoryHierarchy,
  getCategorySelectionLabel,
  getSubcategorySelectionKey,
} from '../utils/quizHelpers';

export const Dashboard: React.FC = () => {
  const {
    questions,
    quizHistory,
    activeSession,
    seenQuestionIds,
    resetSeenQuestions,
    navigate,
    resumeQuiz,
    viewResult,
    discardActiveSession,
    startQuiz,
    settings,
  } = useApp();

  const seenCount = useMemo(() => {
    const validIds = new Set(questions.map((q) => q.id));
    return seenQuestionIds.filter((id) => validIds.has(id)).length;
  }, [questions, seenQuestionIds]);
  const unseenCount = Math.max(0, questions.length - seenCount);
  const seenPercent = questions.length > 0 ? Math.round((seenCount / questions.length) * 100) : 0;

  const stats = useMemo(() => {
    const totalQuizzes = quizHistory.length;
    const totalAnswered = quizHistory.reduce(
      (sum, r) => sum + r.correctCount + r.incorrectCount,
      0
    );
    const averageAccuracy =
      totalQuizzes > 0
        ? Math.round(quizHistory.reduce((sum, r) => sum + r.accuracy, 0) / totalQuizzes)
        : 0;

    const bestScore =
      totalQuizzes > 0 ? Math.max(...quizHistory.map((r) => r.accuracy)) : 0;

    return { totalQuizzes, totalAnswered, averageAccuracy, bestScore };
  }, [quizHistory]);

  const categoryGroups = useMemo(() => getCategoryHierarchy(questions), [questions]);
  const subcategoryCount = categoryGroups.reduce(
    (sum, category) => sum + category.subcategories.length,
    0
  );

  const handleQuickPracticeCategory = (categoryName: string) => {
    startQuiz({
      categories: [categoryName],
      questionCount: 0,
      order: settings.defaultOrder,
      timerEnabled: settings.defaultTimerEnabled,
      durationMinutes: settings.defaultDurationMinutes,
      showExplanations: settings.defaultShowExplanations,
    });
  };

  const activeAnsweredCount = activeSession
    ? Object.values(activeSession.attempts).filter((a) => a.submitted).length
    : 0;

  return (
    <div className="animate-fade-in space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage your question bank, configure practice sessions, and track your accuracy.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => navigate('daily-quiz')}
            className="inline-flex items-center gap-2 rounded-xl border border-orange-200 bg-orange-50 px-4 py-2.5 text-sm font-semibold text-orange-800 shadow-sm transition-colors hover:bg-orange-100"
          >
            <CalendarDays className="h-4 w-4" />
            Daily Quiz
          </button>
          <button
            type="button"
            onClick={() => navigate('study')}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-sm transition-colors hover:bg-slate-50"
          >
            <BookOpenCheck className="h-4 w-4 text-indigo-600" />
            Study Q&amp;A
          </button>
          <button
            type="button"
            onClick={() => navigate('start-quiz')}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-indigo-700"
          >
            <Play className="h-4 w-4" />
            Start Practice
          </button>
        </div>
      </div>

      {/* Resume Active Session Banner */}
      {activeSession && (
        <div className="flex flex-col gap-4 rounded-2xl border border-indigo-200 bg-indigo-50/70 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 rounded-full bg-indigo-100 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
              <span className="h-1.5 w-1.5 rounded-full bg-indigo-600" />
              Session in progress
            </div>
            <h2 className="text-base font-semibold text-slate-900">
              Continue where you left off
            </h2>
            <p className="text-sm text-slate-600 tabular-nums">
              Question {activeSession.currentIndex + 1} of {activeSession.questions.length} ·{' '}
              {activeAnsweredCount} answered · {formatDuration(activeSession.elapsedSeconds)} elapsed
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={discardActiveSession}
              className="rounded-xl border border-indigo-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-50"
            >
              Discard
            </button>
            <button
              type="button"
              onClick={resumeQuiz}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-indigo-700"
            >
              Resume Quiz
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Total Questions</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <BookOpen className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-3xl font-bold tracking-tight text-slate-900 tabular-nums">
            {questions.length}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Ready to practice across {categoryGroups.length} categor
            {categoryGroups.length === 1 ? 'y' : 'ies'} and {subcategoryCount} subcategor
            {subcategoryCount === 1 ? 'y' : 'ies'}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Categories</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
              <FolderKanban className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-3xl font-bold tracking-tight text-slate-900 tabular-nums">
            {categoryGroups.length}
          </p>
          <p className="mt-1 truncate text-xs text-slate-500">
            {categoryGroups.length > 0
              ? `${subcategoryCount} subcategories · ${categoryGroups.slice(0, 2).map((c) => c.name).join(', ')}`
              : 'No topics yet'}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Quizzes Taken</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
              <CheckCircle2 className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-3xl font-bold tracking-tight text-slate-900 tabular-nums">
            {stats.totalQuizzes}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {stats.totalAnswered} total answer{stats.totalAnswered === 1 ? '' : 's'} submitted
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Average Accuracy</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <Target className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-3xl font-bold tracking-tight text-slate-900 tabular-nums">
            {stats.totalQuizzes > 0 ? `${stats.averageAccuracy}%` : '—'}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {stats.totalQuizzes > 0 ? `Best score: ${stats.bestScore}%` : 'Complete a quiz to track'}
          </p>
        </div>
      </div>

      {/* Non-repeating Question Cycle Progress */}
      {questions.length > 0 && (
        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Quiz Question Coverage</h2>
              <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
                {seenCount} of {questions.length} questions visited · {unseenCount} unseen remaining
                before any question repeats
              </p>
            </div>
            {seenCount > 0 && (
              <button
                type="button"
                onClick={() => resetSeenQuestions()}
                className="inline-flex self-start items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-50 sm:self-auto"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Cycle
              </button>
            )}
          </div>
          <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-indigo-600 transition-all duration-300"
              style={{ width: `${seenPercent}%` }}
            />
          </div>
        </section>
      )}

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        {/* Category Breakdown */}
        <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm lg:col-span-2">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Categories &amp; Subcategories</h2>
                <p className="text-xs text-slate-500">Choose a category or a specific subcategory to practice</p>
            </div>
          </div>

          {categoryGroups.length === 0 ? (
            <div className="mt-6 rounded-xl border border-dashed border-slate-200 p-6 text-center">
              <p className="text-sm font-medium text-slate-700">Your question bank is empty</p>
              <p className="mt-1 text-xs text-slate-500">
                Add questions manually or import a CSV / JSON file.
              </p>
              <button
                type="button"
                onClick={() => navigate('admin')}
                className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
              >
                <BookOpenCheck className="h-3.5 w-3.5" />
                Open Admin Panel
              </button>
            </div>
          ) : (
            <div className="mt-5 space-y-3">
              {categoryGroups.map((cat) => {
                const percent =
                  questions.length > 0 ? Math.round((cat.count / questions.length) * 100) : 0;
                return (
                  <div key={cat.name} className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5">
                    <button
                      type="button"
                      onClick={() => handleQuickPracticeCategory(cat.name)}
                      className="group w-full text-left"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-semibold text-slate-900 group-hover:text-indigo-700">
                          {cat.name}
                        </span>
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 tabular-nums">
                          {cat.count} Q{cat.count === 1 ? '' : 's'}
                          <ArrowRight className="h-3.5 w-3.5 opacity-0 transition-opacity group-hover:opacity-100 text-indigo-600" />
                        </span>
                      </div>
                      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200/80">
                        <div
                          className="h-full rounded-full bg-indigo-500 transition-all duration-300"
                          style={{ width: `${Math.max(percent, 6)}%` }}
                        />
                      </div>
                    </button>
                    {cat.subcategories.length > 0 && (
                      <div className="mt-3 space-y-1.5 border-l-2 border-violet-200 pl-3">
                        {cat.subcategories.map((subcategory) => (
                          <button
                            key={subcategory.name}
                            type="button"
                            onClick={() =>
                              handleQuickPracticeCategory(
                                getSubcategorySelectionKey(cat.name, subcategory.name)
                              )
                            }
                            className="group flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-white"
                          >
                            <span className="text-xs font-medium text-slate-700 group-hover:text-violet-700">
                              {subcategory.name}
                            </span>
                            <span className="text-xs text-slate-500 tabular-nums">
                              {subcategory.count} Q
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Recent Activity */}
        <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm lg:col-span-3">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Recent Practice Sessions</h2>
              <p className="text-xs text-slate-500">Review past results and explanations</p>
            </div>
            {quizHistory.length > 0 && (
              <TrendingUp className="h-4 w-4 text-slate-400" />
            )}
          </div>

          {quizHistory.length === 0 ? (
            <div className="mt-6 flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 px-6 py-10 text-center">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                <Clock className="h-5 w-5" />
              </div>
              <p className="mt-3 text-sm font-medium text-slate-700">No completed quizzes yet</p>
              <p className="mt-1 max-w-xs text-xs text-slate-500">
                Start your first practice session to see scores, accuracy, and detailed reviews here.
              </p>
              <button
                type="button"
                onClick={() => navigate('start-quiz')}
                className="mt-4 inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
              >
                <Play className="h-3.5 w-3.5" />
                Configure First Quiz
              </button>
            </div>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-100 text-xs font-medium text-slate-500">
                    <th className="pb-2.5 pr-4">Date</th>
                    <th className="pb-2.5 pr-4">Topics</th>
                    <th className="pb-2.5 pr-4">Score</th>
                    <th className="pb-2.5 pr-4">Accuracy</th>
                    <th className="pb-2.5 pr-4">Time</th>
                    <th className="pb-2.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {quizHistory.slice(0, 6).map((item) => {
                    const topicLabel =
                      item.config.categories.length === 0
                        ? 'All Topics'
                        : item.config.categories.length === 1
                        ? getCategorySelectionLabel(item.config.categories[0])
                        : `${item.config.categories.length} topics`;

                    const badgeColor =
                      item.accuracy >= 80
                        ? 'bg-emerald-50 text-emerald-700'
                        : item.accuracy >= 50
                        ? 'bg-amber-50 text-amber-700'
                        : 'bg-rose-50 text-rose-700';

                    return (
                      <tr key={item.id} className="hover:bg-slate-50/70">
                        <td className="py-3 pr-4 text-xs text-slate-500 whitespace-nowrap">
                          {formatRelativeDate(item.completedAt)}
                        </td>
                        <td className="py-3 pr-4 font-medium text-slate-800 whitespace-nowrap">
                          {topicLabel}
                        </td>
                        <td className="py-3 pr-4 text-slate-700 tabular-nums whitespace-nowrap">
                          {item.score}/{item.totalQuestions}
                        </td>
                        <td className="py-3 pr-4 whitespace-nowrap">
                          <span
                            className={`inline-flex rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums ${badgeColor}`}
                          >
                            {item.accuracy}%
                          </span>
                        </td>
                        <td className="py-3 pr-4 text-xs text-slate-500 tabular-nums whitespace-nowrap">
                          {formatDuration(item.timeTakenSeconds)}
                        </td>
                        <td className="py-3 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => viewResult(item)}
                            className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
                          >
                            Review
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
