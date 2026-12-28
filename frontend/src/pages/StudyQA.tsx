import React, { useMemo, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Lightbulb,
  List,
  LayoutList,
  Search,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { OPTION_KEYS } from '../types';
import { QuestionStimulus } from '../components/QuestionStimulus';
import {
  getCategoryHierarchy,
  getCategoryLabel,
  getSubcategorySelectionKey,
  questionMatchesCategorySelections,
} from '../utils/quizHelpers';

const PAGE_SIZE = 40;

export const StudyQA: React.FC = () => {
  const { questions } = useApp();

  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [showAnswers, setShowAnswers] = useState(true);
  const [viewMode, setViewMode] = useState<'options' | 'compact'>('compact');
  const [page, setPage] = useState(1);
  const [showAll, setShowAll] = useState(false);

  const categoryGroups = useMemo(() => getCategoryHierarchy(questions), [questions]);

  const filteredQuestions = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return questions.filter((q) => {
      const cat = getCategoryLabel(q.category);
      if (
        selectedCategory !== 'ALL' &&
        !questionMatchesCategorySelections(q, [selectedCategory])
      ) return false;
      if (!query) return true;
      return (
        q.text.toLowerCase().includes(query) ||
        cat.toLowerCase().includes(query) ||
        (q.subcategory?.toLowerCase().includes(query) ?? false) ||
        (q.subtopic?.toLowerCase().includes(query) ?? false) ||
        OPTION_KEYS.some((k) => q.options[k].toLowerCase().includes(query)) ||
        (q.explanation?.toLowerCase().includes(query) ?? false)
      );
    });
  }, [questions, selectedCategory, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredQuestions.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);

  const displayedQuestions = useMemo(() => {
    if (showAll) return filteredQuestions;
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredQuestions.slice(start, start + PAGE_SIZE);
  }, [filteredQuestions, safePage, showAll]);

  const handleCategoryChange = (cat: string) => {
    setSelectedCategory(cat);
    setPage(1);
    setShowAll(false);
  };

  const handlePageChange = (nextPage: number) => {
    const clamped = Math.min(Math.max(1, nextPage), totalPages);
    setPage(clamped);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="animate-fade-in space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Study Q&amp;A
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Browse all questions and answers for revision and preparation — no timer, no quiz mode.
          </p>
        </div>

        <span className="inline-flex self-start rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 tabular-nums sm:self-auto">
          {filteredQuestions.length} question{filteredQuestions.length === 1 ? '' : 's'}
        </span>
      </div>

      {/* Category Chips */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => handleCategoryChange('ALL')}
          className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition-all ${
            selectedCategory === 'ALL'
              ? 'border-indigo-600 bg-indigo-600 text-white shadow-sm'
              : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
          }`}
        >
          All Topics ({questions.length})
        </button>
        {categoryGroups.map((cat) => {
          const active = selectedCategory === cat.name;
          return (
            <div key={cat.name} className="rounded-xl border border-slate-100 bg-slate-50/70 p-2">
              <button
                type="button"
                onClick={() => handleCategoryChange(cat.name)}
                className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition-all ${
                  active
                    ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                {cat.name}{' '}
                <span className={active ? 'text-indigo-500' : 'text-slate-400'}>({cat.count})</span>
              </button>
              {cat.subcategories.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5 border-l-2 border-violet-200 pl-2">
                  {cat.subcategories.map((subcategory) => {
                    const key = getSubcategorySelectionKey(cat.name, subcategory.name);
                    const subcategoryActive = selectedCategory === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => handleCategoryChange(key)}
                        className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-all ${
                          subcategoryActive
                            ? 'border-violet-500 bg-violet-50 text-violet-700'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-violet-50'
                        }`}
                      >
                        {subcategory.name} ({subcategory.count})
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Toolbar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Search questions, answers, or explanations..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2 pl-10 pr-3.5 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-indigo-500 focus:bg-white"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* View Mode */}
          <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('compact')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                viewMode === 'compact'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              <List className="h-3.5 w-3.5" />
              Q&amp;A Only
            </button>
            <button
              type="button"
              onClick={() => setViewMode('options')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                viewMode === 'options'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              <LayoutList className="h-3.5 w-3.5" />
              With Options
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowAnswers((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
              showAnswers
                ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            {showAnswers ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            {showAnswers ? 'Hide Answers' : 'Show Answers'}
          </button>

          {filteredQuestions.length > PAGE_SIZE && (
            <button
              type="button"
              onClick={() => setShowAll((v) => !v)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-50"
            >
              {showAll ? 'Paginate' : `Show All (${filteredQuestions.length})`}
            </button>
          )}
        </div>
      </div>

      {/* Questions List */}
      {displayedQuestions.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
          <p className="text-base font-semibold text-slate-800">No matching questions</p>
          <p className="mt-1 text-sm text-slate-500">
            Try clearing your search or choosing another topic.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {displayedQuestions.map((question, idx) => {
            const globalNumber = showAll ? idx + 1 : (safePage - 1) * PAGE_SIZE + idx + 1;
            const correctText = question.options[question.correctAnswer];
            const catLabel = getCategoryLabel(question.category);

            return (
              <article
                key={question.id}
                className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600 tabular-nums">
                    Q{globalNumber}
                  </span>
                  <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700">
                    {catLabel}
                  </span>
                  {question.subcategory && (
                    <span className="rounded-full bg-violet-50 px-2.5 py-0.5 text-xs font-medium text-violet-700">
                      {question.subcategory}
                    </span>
                  )}
                </div>

                <h2 className="mt-2.5 text-sm font-semibold leading-relaxed text-slate-900 sm:text-base">
                  {question.text}
                </h2>

                <QuestionStimulus
                  context={question.context}
                  imageUrl={question.contextImageUrl}
                  imageAlt={question.contextImageAlt}
                />

                {viewMode === 'compact' ? (
                  showAnswers ? (
                    <div className="mt-3 flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3.5 py-2.5 text-sm text-emerald-900">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                      <span>
                        <span className="font-semibold">Answer: </span>
                        {correctText}
                      </span>
                    </div>
                  ) : (
                    <p className="mt-2.5 text-xs italic text-slate-400">
                      Answer hidden — click &ldquo;Show Answers&rdquo; to reveal.
                    </p>
                  )
                ) : (
                  <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {OPTION_KEYS.map((key) => {
                      const isCorrect = showAnswers && question.correctAnswer === key;
                      return (
                        <div
                          key={key}
                          className={`flex items-start gap-2.5 rounded-xl border px-3 py-2 text-xs sm:text-sm ${
                            isCorrect
                              ? 'border-emerald-300 bg-emerald-50/70 font-medium text-emerald-950'
                              : 'border-slate-100 bg-slate-50/60 text-slate-700'
                          }`}
                        >
                          <span
                            className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md text-[11px] font-bold ${
                              isCorrect
                                ? 'bg-emerald-600 text-white'
                                : 'border border-slate-200 bg-white text-slate-500'
                            }`}
                          >
                            {isCorrect ? <Check className="h-3 w-3" /> : key}
                          </span>
                          <span className="leading-snug">{question.options[key]}</span>
                        </div>
                      );
                    })}
                  </div>
                )}

                {showAnswers && question.explanation && (
                  <div className="mt-3 flex items-start gap-2.5 rounded-xl border border-indigo-100 bg-indigo-50/50 px-3.5 py-2.5 text-xs leading-relaxed text-slate-700 sm:text-sm">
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

      {/* Pagination Bar */}
      {!showAll && totalPages > 1 && (
        <div className="flex flex-col items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white px-5 py-3.5 shadow-sm sm:flex-row">
          <p className="text-xs text-slate-500 tabular-nums">
            Showing {(safePage - 1) * PAGE_SIZE + 1}–
            {Math.min(safePage * PAGE_SIZE, filteredQuestions.length)} of {filteredQuestions.length}{' '}
            questions
          </p>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={safePage === 1}
              onClick={() => handlePageChange(safePage - 1)}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              Prev
            </button>
            <span className="px-2 text-xs font-semibold text-slate-700 tabular-nums">
              Page {safePage} of {totalPages}
            </span>
            <button
              type="button"
              disabled={safePage === totalPages}
              onClick={() => handlePageChange(safePage + 1)}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Next
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
