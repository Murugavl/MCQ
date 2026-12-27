import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Clock,
  Layers,
  MessageSquareText,
  Play,
  RotateCcw,
  ShieldCheck,
  Shuffle,
  Timer,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  getCategoryHierarchy,
  getCategorySelectionLabel,
  getSubcategorySelectionKey,
  questionMatchesCategorySelections,
} from '../utils/quizHelpers';

const DURATION_PRESETS = [5, 10, 15, 30, 60];
const QUESTION_COUNT_PRESETS = [10, 20, 40, 50, 100];

export const StartQuiz: React.FC = () => {
  const {
    questions,
    settings,
    seenQuestionIds,
    resetSeenQuestions,
    startQuiz,
    navigate,
    activeSession,
    resumeQuiz,
  } = useApp();

  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [useAllQuestions, setUseAllQuestions] = useState<boolean>(
    settings.defaultQuestionCount === 0
  );
  const [customCount, setCustomCount] = useState<number>(
    settings.defaultQuestionCount > 0 ? settings.defaultQuestionCount : 10
  );
  const [timerEnabled, setTimerEnabled] = useState<boolean>(settings.defaultTimerEnabled);
  const [durationMinutes, setDurationMinutes] = useState<number>(settings.defaultDurationMinutes);
  const [showExplanations, setShowExplanations] = useState<boolean>(
    settings.defaultShowExplanations
  );

  const categoryStats = useMemo(() => {
    return getCategoryHierarchy(questions);
  }, [questions]);

  const matchingQuestions = useMemo(() => {
    if (selectedCategories.length === 0) return questions;
    return questions.filter((q) =>
      questionMatchesCategorySelections(q, selectedCategories)
    );
  }, [questions, selectedCategories]);

  const availableCount = matchingQuestions.length;

  const unseenInScope = useMemo(() => {
    const seenSet = new Set(seenQuestionIds);
    return matchingQuestions.filter((q) => !seenSet.has(q.id)).length;
  }, [matchingQuestions, seenQuestionIds]);
  const seenInScope = availableCount - unseenInScope;

  const effectiveCount = useAllQuestions
    ? availableCount
    : Math.min(Math.max(1, customCount), Math.max(availableCount, 1));

  const toggleCategory = (cat: string) => {
    setSelectedCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  };

  const handleStart = () => {
    if (availableCount === 0) return;
    startQuiz({
      categories: selectedCategories,
      questionCount: useAllQuestions ? 0 : effectiveCount,
      order: 'random',
      timerEnabled,
      durationMinutes: Math.max(1, Math.min(300, durationMinutes || 15)),
      showExplanations,
    });
  };

  if (questions.length === 0) {
    return (
      <div className="animate-fade-in mx-auto max-w-xl rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
        <h1 className="text-xl font-bold text-slate-900">Add questions to begin</h1>
        <p className="mt-2 text-sm text-slate-500">
          Your question bank is currently empty. Add questions manually or bulk import a JSON/CSV
          file before starting a quiz.
        </p>
        <button
          type="button"
          onClick={() => navigate('admin')}
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          <ShieldCheck className="h-4 w-4" />
          Open Admin Panel
        </button>
      </div>
    );
  }

  return (
    <div className="animate-fade-in space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Start Quiz</h1>
        <p className="mt-1 text-sm text-slate-500">
          Customize your practice session before diving into the questions.
        </p>
      </div>

      {activeSession && (
        <div className="flex flex-col gap-3 rounded-2xl border border-indigo-200 bg-indigo-50/70 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-semibold text-indigo-900">
              You have an unfinished quiz session
            </p>
            <p className="text-xs text-indigo-700/80 tabular-nums">
              On question {activeSession.currentIndex + 1} of {activeSession.questions.length}.
              Starting a new quiz will replace it.
            </p>
          </div>
          <button
            type="button"
            onClick={resumeQuiz}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
          >
            Resume Current Quiz
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Configuration Controls */}
        <div className="space-y-5 lg:col-span-2">
          {/* Categories */}
          <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                <Layers className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-slate-900">Categories &amp; Subcategories</h2>
                <p className="text-xs text-slate-500">
                  Leave empty for all questions, or select categories and subcategories.
                </p>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setSelectedCategories([])}
                className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition-all ${
                  selectedCategories.length === 0
                    ? 'border-indigo-600 bg-indigo-600 text-white shadow-sm'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                All Topics ({questions.length})
              </button>

              {categoryStats.map((cat) => {
                const active = selectedCategories.includes(cat.name);
                return (
                  <div key={cat.name} className="w-full rounded-xl border border-slate-100 bg-slate-50/70 p-3">
                    <button
                      type="button"
                      onClick={() => toggleCategory(cat.name)}
                      className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition-all ${
                        active
                          ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {cat.name}{' '}
                      <span className={active ? 'text-indigo-500' : 'text-slate-400'}>
                        ({cat.count})
                      </span>
                    </button>
                    {cat.subcategories.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-2 border-l-2 border-violet-200 pl-3">
                        {cat.subcategories.map((subcategory) => {
                          const key = getSubcategorySelectionKey(cat.name, subcategory.name);
                          const subcategoryActive = selectedCategories.includes(key);
                          return (
                            <button
                              key={key}
                              type="button"
                              onClick={() => toggleCategory(key)}
                              className={`rounded-xl border px-3 py-1.5 text-xs font-medium transition-all ${
                                subcategoryActive
                                  ? 'border-violet-500 bg-violet-50 text-violet-700'
                                  : 'border-slate-200 bg-white text-slate-700 hover:bg-violet-50'
                              }`}
                            >
                              {subcategory.name}{' '}
                              <span className={subcategoryActive ? 'text-violet-500' : 'text-slate-400'}>
                                ({subcategory.count})
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {/* Question Count & Order */}
          <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6">
            <h2 className="text-sm font-semibold text-slate-900">Questions &amp; Ordering</h2>

            <div className="mt-4 grid grid-cols-1 gap-5 sm:grid-cols-2">
              {/* Count */}
              <div>
                <span className="mb-2 block text-xs font-medium text-slate-500">
                  Number of questions
                </span>
                <div className="flex rounded-xl bg-slate-100 p-1">
                  <button
                    type="button"
                    onClick={() => setUseAllQuestions(true)}
                    className={`flex-1 rounded-lg py-1.5 text-xs font-semibold transition-all ${
                      useAllQuestions
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    All ({availableCount})
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setUseAllQuestions(false);
                      setCustomCount((prev) => Math.min(Math.max(1, prev), availableCount));
                    }}
                    className={`flex-1 rounded-lg py-1.5 text-xs font-semibold transition-all ${
                      !useAllQuestions
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Custom
                  </button>
                </div>

                {!useAllQuestions && (
                  <div className="mt-3 space-y-2.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {QUESTION_COUNT_PRESETS.filter((n) => n < availableCount).map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => setCustomCount(preset)}
                          className={`rounded-lg border px-2.5 py-1 text-xs font-semibold tabular-nums transition-colors ${
                            effectiveCount === preset
                              ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                              : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                          }`}
                        >
                          {preset}
                        </button>
                      ))}
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        min={1}
                        max={availableCount}
                        value={customCount}
                        onChange={(e) => setCustomCount(Number(e.target.value))}
                        className="w-24 rounded-xl border border-slate-200 px-3 py-1.5 text-sm font-semibold text-slate-900 tabular-nums focus:border-indigo-500"
                      />
                      <span className="text-xs text-slate-500">of {availableCount} available</span>
                    </div>
                  </div>
                )}
              </div>

              {/* Order */}
              <div>
                <span className="mb-2 block text-xs font-medium text-slate-500">
                  Randomization
                </span>
                <div className="flex items-start gap-2.5 rounded-xl border border-indigo-200 bg-indigo-50/70 px-3.5 py-2.5">
                  <Shuffle className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
                  <div>
                    <p className="text-xs font-semibold text-indigo-900">Always Shuffled</p>
                    <p className="mt-0.5 text-[11px] leading-snug text-indigo-700/80">
                      Both question order and A–D options are shuffled automatically on every quiz attempt.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Timer & Explanations */}
          <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6">
            <h2 className="text-sm font-semibold text-slate-900">Session Preferences</h2>

            <div className="mt-4 divide-y divide-slate-100">
              {/* Timer toggle */}
              <div className="pb-4">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
                      <Timer className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-slate-900">Countdown Timer</p>
                      <p className="text-xs text-slate-500">
                        Automatically submit when the quiz duration ends.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={timerEnabled}
                    onClick={() => setTimerEnabled((v) => !v)}
                    className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
                      timerEnabled ? 'bg-indigo-600' : 'bg-slate-200'
                    }`}
                  >
                    <span
                      className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
                        timerEnabled ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                {timerEnabled && (
                  <div className="mt-4 space-y-2.5 pl-11">
                    <div className="flex flex-wrap items-center gap-2">
                      {DURATION_PRESETS.map((mins) => (
                        <button
                          key={mins}
                          type="button"
                          onClick={() => setDurationMinutes(mins)}
                          className={`rounded-lg border px-2.5 py-1 text-xs font-semibold tabular-nums transition-colors ${
                            durationMinutes === mins
                              ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                              : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                          }`}
                        >
                          {mins} min
                        </button>
                      ))}
                    </div>
                    <div className="flex items-center gap-2">
                      <label htmlFor="quiz-duration" className="text-xs text-slate-500">
                        Custom duration (minutes):
                      </label>
                      <input
                        id="quiz-duration"
                        type="number"
                        min={1}
                        max={300}
                        value={durationMinutes}
                        onChange={(e) => setDurationMinutes(Number(e.target.value))}
                        className="w-20 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-900 tabular-nums focus:border-indigo-500"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Explanations toggle */}
              <div className="pt-4">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                      <MessageSquareText className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-slate-900">Show Explanations</p>
                      <p className="text-xs text-slate-500">
                        Display the explanation after submitting each answer (when available).
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={showExplanations}
                    onClick={() => setShowExplanations((v) => !v)}
                    className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
                      showExplanations ? 'bg-indigo-600' : 'bg-slate-200'
                    }`}
                  >
                    <span
                      className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
                        showExplanations ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* Summary Card */}
        <div className="lg:col-span-1">
          <div className="sticky top-6 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
            <h2 className="text-base font-semibold text-slate-900">Session Summary</h2>

            <dl className="mt-5 space-y-3 text-sm">
              <div className="flex items-center justify-between">
                <dt className="text-slate-500">Topics</dt>
                <dd className="font-semibold text-slate-900 text-right">
                  {selectedCategories.length === 0
                    ? 'All Topics'
                    : selectedCategories.length === 1
                    ? getCategorySelectionLabel(selectedCategories[0])
                    : `${selectedCategories.length} selected`}
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-slate-500">Questions</dt>
                <dd className="font-semibold text-slate-900 tabular-nums">{effectiveCount}</dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-slate-500">Order</dt>
                <dd className="inline-flex items-center gap-1 font-semibold text-indigo-700">
                  <Shuffle className="h-3.5 w-3.5" />
                  Shuffled (Q &amp; A–D)
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-slate-500">Timer</dt>
                <dd className="inline-flex items-center gap-1 font-semibold text-slate-900 tabular-nums">
                  {timerEnabled ? (
                    <>
                      <Clock className="h-3.5 w-3.5 text-amber-500" />
                      {Math.max(1, durationMinutes || 15)} min
                    </>
                  ) : (
                    'No limit'
                  )}
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-slate-500">Explanations</dt>
                <dd className="font-semibold text-slate-900">
                  {showExplanations ? 'Enabled' : 'Hidden'}
                </dd>
              </div>
              <div className="flex items-center justify-between border-t border-slate-100 pt-3">
                <dt className="text-slate-500">Unseen pool</dt>
                <dd className="font-semibold text-emerald-700 tabular-nums">
                  {unseenInScope} / {availableCount}
                </dd>
              </div>
            </dl>

            <div className="mt-4 rounded-xl border border-emerald-200/80 bg-emerald-50/60 p-3 text-[11px] leading-relaxed text-emerald-900">
              Questions won&apos;t repeat in new quizzes until all{' '}
              <span className="font-semibold tabular-nums">{availableCount}</span> questions in this
              scope have been visited.
              {seenInScope > 0 && (
                <button
                  type="button"
                  onClick={() => resetSeenQuestions(selectedCategories)}
                  className="mt-2 inline-flex items-center gap-1 font-semibold text-emerald-700 underline hover:text-emerald-900"
                >
                  <RotateCcw className="h-3 w-3" />
                  Reset seen cycle ({seenInScope} seen)
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={handleStart}
              disabled={availableCount === 0}
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Play className="h-4 w-4" />
              Start Quiz
            </button>

            <p className="mt-3 text-center text-[11px] text-slate-400">
              Progress saves automatically so you can refresh or resume anytime.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
