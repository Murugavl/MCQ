import React, { useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Clock,
  Flag,
  LayoutDashboard,
  Lightbulb,
  MinusCircle,
  Play,
  RotateCcw,
  Target,
  Trophy,
  X,
  XCircle,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { OPTION_KEYS } from '../types';
import { formatDuration, getCategoryLabel } from '../utils/quizHelpers';
import { QuestionStimulus } from '../components/QuestionStimulus';

type ReviewFilter = 'all' | 'correct' | 'incorrect' | 'unanswered' | 'marked';

export const Results: React.FC = () => {
  const {
    viewedResult,
    quizHistory,
    retryIncorrectQuestions,
    restartQuiz,
    navigate,
  } = useApp();

  const [filter, setFilter] = useState<ReviewFilter>('all');

  const result = viewedResult ?? quizHistory[0] ?? null;

  const filteredQuestions = useMemo(() => {
    if (!result) return [];
    return result.questions.filter((q) => {
      const attempt = result.attempts[q.id];
      const submitted = Boolean(attempt?.submitted && attempt.selectedOption);
      const isCorrect = submitted && attempt?.selectedOption === q.correctAnswer;
      const isMarked = Boolean(attempt?.markedForReview);

      switch (filter) {
        case 'correct':
          return submitted && isCorrect;
        case 'incorrect':
          return submitted && !isCorrect;
        case 'unanswered':
          return !submitted;
        case 'marked':
          return isMarked;
        default:
          return true;
      }
    });
  }, [result, filter]);

  const markedCount = useMemo(() => {
    if (!result) return 0;
    return result.questions.filter((q) => result.attempts[q.id]?.markedForReview).length;
  }, [result]);

  if (!result) {
    return (
      <div className="animate-fade-in mx-auto max-w-xl rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
        <h1 className="text-xl font-bold text-slate-900">No results yet</h1>
        <p className="mt-2 text-sm text-slate-500">
          Complete a practice quiz to see your performance report and review answers.
        </p>
        <button
          type="button"
          onClick={() => navigate('start-quiz')}
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          <Play className="h-4 w-4" />
          Start a Quiz
        </button>
      </div>
    );
  }

  const ringColor =
    result.accuracy >= 80
      ? 'text-emerald-500'
      : result.accuracy >= 50
      ? 'text-amber-500'
      : 'text-rose-500';

  const summaryMessage =
    result.accuracy >= 90
      ? 'Outstanding work!'
      : result.accuracy >= 75
      ? 'Great performance!'
      : result.accuracy >= 50
      ? 'Solid effort — keep practicing!'
      : 'Good warm-up! Review the missed questions below.';

  // SVG Donut ring geometry
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (result.accuracy / 100) * circumference;

  const filterTabs: { id: ReviewFilter; label: string; count: number }[] = [
    { id: 'all', label: 'All', count: result.totalQuestions },
    { id: 'correct', label: 'Correct', count: result.correctCount },
    { id: 'incorrect', label: 'Incorrect', count: result.incorrectCount },
    { id: 'unanswered', label: 'Unanswered', count: result.unansweredCount },
    ...(markedCount > 0 ? [{ id: 'marked' as ReviewFilter, label: 'Marked', count: markedCount }] : []),
  ];

  return (
    <div className="animate-fade-in space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Quiz Results
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {result.timedOut ? 'Timer expired — automatically submitted. ' : ''}
            Completed {new Date(result.completedAt).toLocaleString()}
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate('dashboard')}
          className="inline-flex items-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50 sm:self-auto"
        >
          <LayoutDashboard className="h-4 w-4" />
          Back to Dashboard
        </button>
      </div>

      {/* Hero Summary Card */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex flex-col items-center gap-6 md:flex-row md:justify-between">
          <div className="flex flex-col items-center gap-5 text-center sm:flex-row sm:text-left">
            {/* Accuracy Ring */}
            <div className="relative flex h-32 w-32 shrink-0 items-center justify-center">
              <svg className="h-32 w-32 -rotate-90" viewBox="0 0 120 120" aria-hidden="true">
                <circle
                  cx="60"
                  cy="60"
                  r={radius}
                  fill="none"
                  stroke="#f1f5f9"
                  strokeWidth="10"
                />
                <circle
                  cx="60"
                  cy="60"
                  r={radius}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="10"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  className={`${ringColor} transition-all duration-700`}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-2xl font-extrabold text-slate-900 tabular-nums">
                  {result.accuracy}%
                </span>
                <span className="text-[11px] font-medium text-slate-500">Accuracy</span>
              </div>
            </div>

            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
                <Trophy className="h-3.5 w-3.5" />
                Score: {result.score} / {result.totalQuestions}
              </div>
              <h2 className="mt-2.5 text-xl font-bold text-slate-900">{summaryMessage}</h2>
              <p className="mt-1 text-sm text-slate-500 tabular-nums">
                Completed in {formatDuration(result.timeTakenSeconds)} · {result.correctCount}{' '}
                correct, {result.incorrectCount} incorrect, {result.unansweredCount} unanswered.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2.5 md:justify-end">
            {result.incorrectCount > 0 && (
              <button
                type="button"
                onClick={() => retryIncorrectQuestions(result)}
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-indigo-700"
              >
                <RotateCcw className="h-4 w-4" />
                Retry Incorrect ({result.incorrectCount})
              </button>
            )}
            <button
              type="button"
              onClick={() => restartQuiz(result)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors ${
                result.incorrectCount === 0
                  ? 'bg-indigo-600 text-white shadow-sm hover:bg-indigo-700'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Play className="h-4 w-4" />
              Restart Quiz
            </button>
          </div>
        </div>
      </section>

      {/* Metrics Grid */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
          <span className="text-xs font-medium text-slate-500">Total</span>
          <p className="mt-1.5 text-2xl font-bold text-slate-900 tabular-nums">
            {result.totalQuestions}
          </p>
        </div>

        <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/40 p-4 shadow-sm">
          <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
            <CheckCircle2 className="h-3.5 w-3.5" /> Correct
          </span>
          <p className="mt-1.5 text-2xl font-bold text-emerald-700 tabular-nums">
            {result.correctCount}
          </p>
        </div>

        <div className="rounded-2xl border border-rose-200/80 bg-rose-50/40 p-4 shadow-sm">
          <span className="inline-flex items-center gap-1 text-xs font-medium text-rose-700">
            <XCircle className="h-3.5 w-3.5" /> Incorrect
          </span>
          <p className="mt-1.5 text-2xl font-bold text-rose-700 tabular-nums">
            {result.incorrectCount}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
          <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
            <MinusCircle className="h-3.5 w-3.5" /> Unanswered
          </span>
          <p className="mt-1.5 text-2xl font-bold text-slate-700 tabular-nums">
            {result.unansweredCount}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
          <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
            <Target className="h-3.5 w-3.5" /> Accuracy
          </span>
          <p className="mt-1.5 text-2xl font-bold text-indigo-600 tabular-nums">
            {result.accuracy}%
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
          <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
            <Clock className="h-3.5 w-3.5" /> Time Taken
          </span>
          <p className="mt-1.5 text-2xl font-bold text-slate-900 tabular-nums">
            {formatDuration(result.timeTakenSeconds)}
          </p>
        </div>
      </div>

      {/* Category Breakdown */}
      {result.categoryBreakdown.length > 1 && (
        <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
          <h2 className="text-base font-semibold text-slate-900">Performance by Topic</h2>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {result.categoryBreakdown.map((cat) => (
              <div key={cat.category} className="rounded-xl border border-slate-100 bg-slate-50/70 p-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-slate-900">
                    {getCategoryLabel(cat.category)}
                  </span>
                  <span className="text-xs font-bold text-indigo-600 tabular-nums">
                    {cat.accuracy}%
                  </span>
                </div>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                  <div
                    className={`h-full rounded-full ${
                      cat.accuracy >= 80
                        ? 'bg-emerald-500'
                        : cat.accuracy >= 50
                        ? 'bg-amber-500'
                        : 'bg-rose-500'
                    }`}
                    style={{ width: `${cat.accuracy}%` }}
                  />
                </div>
                <p className="mt-2 text-xs text-slate-500 tabular-nums">
                  {cat.correct} / {cat.total} correct
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Detailed Answer Review */}
      <section className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Question Review</h2>
            <p className="text-xs text-slate-500">Inspect every question, answer, and explanation</p>
          </div>

          <div className="flex flex-wrap gap-1.5 rounded-xl bg-slate-100 p-1">
            {filterTabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all tabular-nums ${
                  filter === tab.id
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label} ({tab.count})
              </button>
            ))}
          </div>
        </div>

        {filteredQuestions.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
            No questions match this filter.
          </div>
        ) : (
          <div className="space-y-4">
            {filteredQuestions.map((question) => {
              const originalIndex = result.questions.findIndex((q) => q.id === question.id);
              const attempt = result.attempts[question.id];
              const submitted = Boolean(attempt?.submitted && attempt.selectedOption);
              const isCorrect = submitted && attempt?.selectedOption === question.correctAnswer;
              const isMarked = Boolean(attempt?.markedForReview);

              return (
                <article
                  key={question.id}
                  className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600 tabular-nums">
                        Q{originalIndex + 1}
                      </span>
                      <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700">
                        {getCategoryLabel(question.category)}
                      </span>
                      {question.subcategory && (
                        <span className="rounded-full bg-violet-50 px-2.5 py-0.5 text-xs font-medium text-violet-700">
                          {question.subcategory}
                        </span>
                      )}
                      {isMarked && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-700">
                          <Flag className="h-3 w-3 fill-current" /> Marked
                        </span>
                      )}
                    </div>

                    {submitted ? (
                      isCorrect ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                          <CheckCircle2 className="h-3.5 w-3.5" /> Correct
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-semibold text-rose-700">
                          <XCircle className="h-3.5 w-3.5" /> Incorrect
                        </span>
                      )
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
                        <MinusCircle className="h-3.5 w-3.5" /> Unanswered
                      </span>
                    )}
                  </div>

                  <h3 className="mt-3 text-base font-semibold leading-relaxed text-slate-900">
                    {question.text}
                  </h3>

                  <QuestionStimulus
                    context={question.context}
                    imageUrl={question.contextImageUrl}
                    imageAlt={question.contextImageAlt}
                  />

                  <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {OPTION_KEYS.map((key) => {
                      const isCorrectOption = key === question.correctAnswer;
                      const isUserChoice = submitted && attempt?.selectedOption === key;

                      let cls = 'border-slate-200/70 bg-slate-50/50 text-slate-600';
                      let badgeCls = 'bg-white text-slate-500 border-slate-200';
                      if (isCorrectOption) {
                        cls = 'border-emerald-400 bg-emerald-50 text-emerald-950 font-medium';
                        badgeCls = 'bg-emerald-600 text-white border-emerald-600';
                      } else if (isUserChoice && !isCorrectOption) {
                        cls = 'border-rose-400 bg-rose-50 text-rose-950 font-medium';
                        badgeCls = 'bg-rose-600 text-white border-rose-600';
                      }

                      return (
                        <div
                          key={key}
                          className={`flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-sm ${cls}`}
                        >
                          <div className="flex min-w-0 items-center gap-2.5">
                            <span
                              className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border text-xs font-bold ${badgeCls}`}
                            >
                              {key}
                            </span>
                            <span className="leading-snug">{question.options[key]}</span>
                          </div>
                          {isCorrectOption && (
                            <Check className="h-4 w-4 shrink-0 text-emerald-600" />
                          )}
                          {isUserChoice && !isCorrectOption && (
                            <X className="h-4 w-4 shrink-0 text-rose-600" />
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {question.explanation && (
                    <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-indigo-100 bg-indigo-50/50 p-3.5 text-xs leading-relaxed text-slate-700 sm:text-sm">
                      <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
                      <p>
                        <span className="font-semibold text-slate-900">Explanation: </span>
                        {question.explanation}
                      </p>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
