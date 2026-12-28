import React, { useMemo, useState } from 'react';
import {
  CheckSquare,
  Download,
  Eye,
  EyeOff,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Square,
  Trash2,
  Upload,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { OPTION_KEYS, type Question, type QuestionDraft } from '../types';
import { QuestionFormModal } from '../components/QuestionFormModal';
import { QuestionStimulus } from '../components/QuestionStimulus';
import { ImportModal } from '../components/ImportModal';
import { ConfirmModal } from '../components/ConfirmModal';
import {
  getCategoryHierarchy,
  getCategoryLabel,
  getSubcategorySelectionKey,
  questionMatchesCategorySelections,
  questionsToCsv,
  questionsToJson,
  triggerDownload,
} from '../utils/quizHelpers';

const PAGE_SIZE = 40;

export const QuestionBank: React.FC = () => {
  const {
    questions,
    categories,
    addQuestion,
    addQuestionsBulk,
    updateQuestion,
    deleteQuestion,
    deleteQuestionsBulk,
    resetQuestionsToSample,
    showToast,
  } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [visibleLimit, setVisibleLimit] = useState<number>(PAGE_SIZE);
  const [showAnswers, setShowAnswers] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  const [formOpen, setFormOpen] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState<Question | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Question | null>(null);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
  const [resetSampleOpen, setResetSampleOpen] = useState(false);

  const categoryGroups = useMemo(() => getCategoryHierarchy(questions), [questions]);

  const filteredQuestions = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return questions.filter((q) => {
      const catLabel = getCategoryLabel(q.category);
      if (
        categoryFilter !== 'ALL' &&
        !questionMatchesCategorySelections(q, [categoryFilter])
      ) return false;
      if (!query) return true;
      return (
        q.text.toLowerCase().includes(query) ||
        catLabel.toLowerCase().includes(query) ||
        (q.subcategory?.toLowerCase().includes(query) ?? false) ||
        (q.subtopic?.toLowerCase().includes(query) ?? false) ||
        OPTION_KEYS.some((k) => q.options[k].toLowerCase().includes(query)) ||
        (q.explanation?.toLowerCase().includes(query) ?? false)
      );
    });
  }, [questions, searchQuery, categoryFilter]);

  const visibleQuestions = useMemo(
    () => filteredQuestions.slice(0, visibleLimit),
    [filteredQuestions, visibleLimit]
  );

  const hasMore = filteredQuestions.length > visibleLimit;

  const allFilteredSelected =
    filteredQuestions.length > 0 && filteredQuestions.every((q) => selectedIds.has(q.id));

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAllFiltered = () => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (allFilteredSelected) {
        filteredQuestions.forEach((q) => next.delete(q.id));
      } else {
        filteredQuestions.forEach((q) => next.add(q.id));
      }
      return next;
    });
  };

  const handleSaveQuestion = (draft: QuestionDraft, keepOpen: boolean) => {
    if (editingQuestion) {
      updateQuestion(editingQuestion.id, draft);
      setFormOpen(false);
      setEditingQuestion(null);
    } else {
      addQuestion(draft);
      if (!keepOpen) {
        setFormOpen(false);
      }
    }
  };

  const handleBulkImport = (drafts: QuestionDraft[], skipDuplicates: boolean) => {
    const { added, skipped } = addQuestionsBulk(drafts, skipDuplicates);
    showToast(
      'success',
      `Imported ${added} question${added === 1 ? '' : 's'}`,
      skipped > 0 ? `Skipped ${skipped} duplicate${skipped === 1 ? '' : 's'}.` : undefined
    );
  };

  const handleExport = (format: 'json' | 'csv') => {
    if (questions.length === 0) {
      showToast('info', 'Nothing to export', 'Add some questions first.');
      return;
    }
    if (format === 'json') {
      triggerDownload(questionsToJson(questions), 'prepdesk-questions.json', 'application/json');
    } else {
      triggerDownload(
        questionsToCsv(questions),
        'prepdesk-questions.csv',
        'text/csv;charset=utf-8'
      );
    }
    showToast('success', `Exported ${questions.length} questions as ${format.toUpperCase()}`);
  };

  return (
    <div className="animate-fade-in space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Question Bank
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {questions.length} question{questions.length === 1 ? '' : 's'} saved locally. Add, edit,
            organize, or bulk import via CSV/JSON.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setImportOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-700 shadow-sm transition-colors hover:bg-slate-50"
          >
            <Upload className="h-4 w-4 text-indigo-600" />
            Import
          </button>
          <button
            type="button"
            onClick={() => {
              setEditingQuestion(null);
              setFormOpen(true);
            }}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" />
            Add Question
          </button>
        </div>
      </div>

      {/* Controls Toolbar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setVisibleLimit(PAGE_SIZE);
              }}
              placeholder="Search questions, options, or topics..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2 pl-10 pr-3.5 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-indigo-500 focus:bg-white"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value);
              setVisibleLimit(PAGE_SIZE);
            }}
            aria-label="Filter by category"
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 focus:border-indigo-500"
          >
            <option value="ALL">All Topics ({questions.length})</option>
            {categoryGroups.map((cat) => (
              <optgroup key={cat.name} label={cat.name}>
                <option value={cat.name}>{cat.name} — all ({cat.count})</option>
                {cat.subcategories.map((subcategory) => (
                  <option
                    key={subcategory.name}
                    value={getSubcategorySelectionKey(cat.name, subcategory.name)}
                  >
                    {subcategory.name} ({subcategory.count})
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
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

          <button
            type="button"
            onClick={() => handleExport('json')}
            title="Export as JSON"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-50"
          >
            <Download className="h-3.5 w-3.5" />
            JSON
          </button>

          <button
            type="button"
            onClick={() => handleExport('csv')}
            title="Export as CSV"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-50"
          >
            <Download className="h-3.5 w-3.5" />
            CSV
          </button>

          <button
            type="button"
            onClick={() => setResetSampleOpen(true)}
            title="Reset to sample questions"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Samples
          </button>
        </div>
      </div>

      {/* Selection Bar */}
      {filteredQuestions.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
          <button
            type="button"
            onClick={toggleSelectAllFiltered}
            className="inline-flex items-center gap-2 text-xs font-medium text-slate-600 hover:text-slate-900"
          >
            {allFilteredSelected ? (
              <CheckSquare className="h-4 w-4 text-indigo-600" />
            ) : (
              <Square className="h-4 w-4 text-slate-400" />
            )}
            {allFilteredSelected ? 'Deselect all shown' : `Select all shown (${filteredQuestions.length})`}
          </button>

          {selectedIds.size > 0 && (
            <button
              type="button"
              onClick={() => setBulkDeleteOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-100"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete Selected ({selectedIds.size})
            </button>
          )}
        </div>
      )}

      {/* Question List */}
      {filteredQuestions.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
          <p className="text-base font-semibold text-slate-800">
            {questions.length === 0 ? 'No questions yet' : 'No matching questions'}
          </p>
          <p className="mt-1 text-sm text-slate-500">
            {questions.length === 0
              ? 'Add questions manually or import a CSV / JSON file to get started.'
              : 'Try adjusting your search query or topic filter.'}
          </p>
          {questions.length === 0 && (
            <div className="mt-5 flex flex-wrap justify-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setEditingQuestion(null);
                  setFormOpen(true);
                }}
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                <Plus className="h-4 w-4" />
                Add First Question
              </button>
              <button
                type="button"
                onClick={() => setImportOpen(true)}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                <Upload className="h-4 w-4" />
                Bulk Import
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {visibleQuestions.map((question, idx) => {
            const isSelected = selectedIds.has(question.id);
            const catLabel = getCategoryLabel(question.category);

            return (
              <article
                key={question.id}
                className={`rounded-2xl border bg-white p-5 shadow-sm transition-all ${
                  isSelected ? 'border-indigo-300 ring-1 ring-indigo-200' : 'border-slate-200/80'
                }`}
              >
                <div className="flex items-start gap-3">
                  <button
                    type="button"
                    onClick={() => toggleSelect(question.id)}
                    aria-label={`Select question ${idx + 1}`}
                    className="mt-0.5 shrink-0 text-slate-400 hover:text-indigo-600"
                  >
                    {isSelected ? (
                      <CheckSquare className="h-4 w-4 text-indigo-600" />
                    ) : (
                      <Square className="h-4 w-4" />
                    )}
                  </button>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600 tabular-nums">
                          #{idx + 1}
                        </span>
                        <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700">
                          {catLabel}
                        </span>
                        {question.subcategory && (
                          <span className="rounded-full bg-violet-50 px-2.5 py-0.5 text-xs font-medium text-violet-700">
                            {question.subcategory}
                          </span>
                        )}
                        {question.subtopic && (
                          <span className="rounded-full bg-slate-50 px-2.5 py-0.5 text-xs text-slate-600">
                            {question.subtopic}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingQuestion(question);
                            setFormOpen(true);
                          }}
                          aria-label="Edit question"
                          className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-indigo-600"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(question)}
                          aria-label="Delete question"
                          className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    <h3 className="mt-2.5 text-sm font-semibold leading-relaxed text-slate-900 sm:text-base">
                      {question.text}
                    </h3>

                    <QuestionStimulus
                      context={question.context}
                      imageUrl={question.contextImageUrl}
                      imageAlt={question.contextImageAlt}
                    />

                    <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {OPTION_KEYS.map((key) => {
                        const isCorrect = showAnswers && question.correctAnswer === key;
                        return (
                          <div
                            key={key}
                            className={`flex items-start gap-2.5 rounded-xl border px-3 py-2 text-xs sm:text-sm ${
                              isCorrect
                                ? 'border-emerald-300 bg-emerald-50/70 text-emerald-900'
                                : 'border-slate-100 bg-slate-50/60 text-slate-700'
                            }`}
                          >
                            <span
                              className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md text-[11px] font-bold ${
                                isCorrect
                                  ? 'bg-emerald-600 text-white'
                                  : 'bg-white text-slate-500 border border-slate-200'
                              }`}
                            >
                              {key}
                            </span>
                            <span className="leading-snug">{question.options[key]}</span>
                          </div>
                        );
                      })}
                    </div>

                    {showAnswers && question.explanation && (
                      <div className="mt-3 rounded-xl border border-slate-200/70 bg-slate-50 px-3.5 py-2.5 text-xs leading-relaxed text-slate-600">
                        <span className="font-semibold text-slate-700">Explanation: </span>
                        {question.explanation}
                      </div>
                    )}
                  </div>
                </div>
              </article>
            );
          })}

          {hasMore && (
            <div className="flex flex-col items-center gap-2 pt-2">
              <p className="text-xs text-slate-500 tabular-nums">
                Showing {visibleQuestions.length} of {filteredQuestions.length} questions
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setVisibleLimit((prev) => prev + PAGE_SIZE)}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 shadow-sm transition-colors hover:bg-slate-50"
                >
                  Load {Math.min(PAGE_SIZE, filteredQuestions.length - visibleQuestions.length)} More
                </button>
                <button
                  type="button"
                  onClick={() => setVisibleLimit(filteredQuestions.length)}
                  className="rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2 text-xs font-semibold text-indigo-700 transition-colors hover:bg-indigo-100"
                >
                  Show All ({filteredQuestions.length})
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Modals */}
      <QuestionFormModal
        open={formOpen}
        editingQuestion={editingQuestion}
        categories={categories}
        onClose={() => {
          setFormOpen(false);
          setEditingQuestion(null);
        }}
        onSave={handleSaveQuestion}
      />

      <ImportModal
        open={importOpen}
        existingQuestions={questions}
        onClose={() => setImportOpen(false)}
        onImport={handleBulkImport}
      />

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete question?"
        description="This question will be permanently removed from your question bank."
        confirmLabel="Delete"
        variant="danger"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            deleteQuestion(deleteTarget.id);
            setSelectedIds((prev) => {
              const next = new Set(prev);
              next.delete(deleteTarget.id);
              return next;
            });
          }
          setDeleteTarget(null);
        }}
      />

      <ConfirmModal
        open={bulkDeleteOpen}
        title={`Delete ${selectedIds.size} selected question${selectedIds.size === 1 ? '' : 's'}?`}
        description="These questions will be permanently removed from your question bank. This action cannot be undone."
        confirmLabel="Delete All Selected"
        variant="danger"
        onCancel={() => setBulkDeleteOpen(false)}
        onConfirm={() => {
          deleteQuestionsBulk(Array.from(selectedIds));
          setSelectedIds(new Set());
          setBulkDeleteOpen(false);
        }}
      />

      <ConfirmModal
        open={resetSampleOpen}
        title="Reset to default question bank?"
        description="This will replace your current question bank with all 2,218 default questions across Current Affairs and Basic Science and Mathematics."
        confirmLabel="Reset Bank"
        variant="warning"
        onCancel={() => setResetSampleOpen(false)}
        onConfirm={() => {
          resetQuestionsToSample();
          setSelectedIds(new Set());
          setCategoryFilter('ALL');
          setResetSampleOpen(false);
        }}
      />
    </div>
  );
};
