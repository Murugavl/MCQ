import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, Plus, X } from 'lucide-react';
import { OPTION_KEYS, type OptionKey, type Question, type QuestionDraft } from '../types';

interface QuestionFormModalProps {
  open: boolean;
  editingQuestion: Question | null;
  categories: string[];
  onClose: () => void;
  onSave: (draft: QuestionDraft, keepOpen: boolean) => void;
}

const EMPTY_FORM: QuestionDraft = {
  text: '',
  options: { A: '', B: '', C: '', D: '' },
  correctAnswer: 'A',
  explanation: '',
  context: '',
  contextImageUrl: '',
  contextImageAlt: '',
  category: '',
  subcategory: '',
  subtopic: '',
};

export const QuestionFormModal: React.FC<QuestionFormModalProps> = (props) => {
  if (!props.open) return null;
  return (
    <QuestionFormModalInner
      key={props.editingQuestion?.id ?? 'new'}
      editingQuestion={props.editingQuestion}
      categories={props.categories}
      onClose={props.onClose}
      onSave={props.onSave}
    />
  );
};

const QuestionFormModalInner: React.FC<Omit<QuestionFormModalProps, 'open'>> = ({
  editingQuestion,
  categories,
  onClose,
  onSave,
}) => {
  const [form, setForm] = useState<QuestionDraft>(() =>
    editingQuestion
      ? {
          text: editingQuestion.text,
          options: { ...editingQuestion.options },
          correctAnswer: editingQuestion.correctAnswer,
          explanation: editingQuestion.explanation ?? '',
          context: editingQuestion.context ?? '',
          contextImageUrl: editingQuestion.contextImageUrl ?? '',
          contextImageAlt: editingQuestion.contextImageAlt ?? '',
          category: editingQuestion.category ?? '',
          subcategory: editingQuestion.subcategory ?? '',
          subtopic: editingQuestion.subtopic ?? '',
        }
      : { ...EMPTY_FORM, options: { A: '', B: '', C: '', D: '' } }
  );
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose]);

  const validate = (): boolean => {
    const next: Record<string, string> = {};
    if (!form.text.trim()) next.text = 'Question text is required.';
    OPTION_KEYS.forEach((key) => {
      if (!form.options[key].trim()) {
        next[`option_${key}`] = `Option ${key} is required.`;
      }
    });
    if (!OPTION_KEYS.includes(form.correctAnswer)) {
      next.correctAnswer = 'Select a valid correct answer.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = (keepOpen: boolean) => {
    if (!validate()) return;
    onSave(
      {
        text: form.text.trim(),
        options: {
          A: form.options.A.trim(),
          B: form.options.B.trim(),
          C: form.options.C.trim(),
          D: form.options.D.trim(),
        },
        correctAnswer: form.correctAnswer,
        explanation: form.explanation?.trim() || undefined,
        context: form.context?.trim() || undefined,
        contextImageUrl: form.contextImageUrl?.trim() || undefined,
        contextImageAlt: form.contextImageAlt?.trim() || undefined,
        category: form.category?.trim() || undefined,
        subcategory: form.subcategory?.trim() || undefined,
        subtopic: form.subtopic?.trim() || undefined,
      },
      keepOpen
    );

    if (keepOpen) {
      setForm((prev) => ({
        text: '',
        options: { A: '', B: '', C: '', D: '' },
        correctAnswer: 'A',
        explanation: '',
        context: '',
        contextImageUrl: '',
        contextImageAlt: '',
        category: prev.category, // preserve topic for rapid entry
        subcategory: prev.subcategory,
        subtopic: prev.subtopic,
      }));
      setErrors({});
    }
  };

  const updateOption = (key: OptionKey, value: string) => {
    setForm((prev) => ({
      ...prev,
      options: { ...prev.options, [key]: value },
    }));
    if (errors[`option_${key}`]) {
      setErrors((prev) => {
        const copy = { ...prev };
        delete copy[`option_${key}`];
        return copy;
      });
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-900/45 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="question-form-title"
      onClick={onClose}
    >
      <div
        className="animate-fade-in my-auto w-full max-w-2xl rounded-2xl border border-slate-200 bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div>
            <h2 id="question-form-title" className="text-lg font-semibold text-slate-900">
              {editingQuestion ? 'Edit Question' : 'Add New Question'}
            </h2>
            <p className="text-xs text-slate-500">
              {editingQuestion
                ? 'Update the question details and save your changes.'
                : 'Enter a question, four options, and mark the correct answer.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSubmit(false);
          }}
          className="max-h-[75vh] space-y-5 overflow-y-auto px-6 py-5"
        >
          {/* Question Text */}
          <div>
            <label htmlFor="q-text" className="mb-1.5 block text-sm font-medium text-slate-700">
              Question Text <span className="text-rose-500">*</span>
            </label>
            <textarea
              id="q-text"
              rows={3}
              value={form.text}
              onChange={(e) => {
                setForm((prev) => ({ ...prev, text: e.target.value }));
                if (errors.text) setErrors((prev) => ({ ...prev, text: '' }));
              }}
              placeholder="e.g., What is the time complexity of binary search on a sorted array?"
              className={`w-full rounded-xl border px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition-colors ${
                errors.text
                  ? 'border-rose-300 bg-rose-50/40'
                  : 'border-slate-200 bg-white focus:border-indigo-500'
              }`}
            />
            {errors.text && <p className="mt-1 text-xs font-medium text-rose-600">{errors.text}</p>}
          </div>

          {/* Optional shared table, passage, or visual used by this question set */}
          <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/60 p-4">
            <p className="text-sm font-medium text-slate-700">
              Shared information <span className="text-xs font-normal text-slate-400">(optional)</span>
            </p>
            <textarea
              id="q-context"
              rows={4}
              value={form.context ?? ''}
              onChange={(e) => setForm((prev) => ({ ...prev, context: e.target.value }))}
              placeholder="Paste a shared passage, table, or data description for this question..."
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500"
            />
            <input
              id="q-context-image"
              type="text"
              value={form.contextImageUrl ?? ''}
              onChange={(e) => setForm((prev) => ({ ...prev, contextImageUrl: e.target.value }))}
              placeholder="Chart or diagram image URL (optional)"
              aria-label="Chart or diagram image URL"
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500"
            />
            <input
              id="q-context-image-alt"
              type="text"
              value={form.contextImageAlt ?? ''}
              onChange={(e) => setForm((prev) => ({ ...prev, contextImageAlt: e.target.value }))}
              placeholder="Image description for screen readers (optional)"
              aria-label="Image description for screen readers"
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500"
            />
          </div>

          {/* Options Grid */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="text-sm font-medium text-slate-700">
                Options <span className="text-rose-500">*</span>
              </span>
              <span className="text-xs text-slate-500">Click the letter badge to mark correct answer</span>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {OPTION_KEYS.map((key) => {
                const isCorrect = form.correctAnswer === key;
                const error = errors[`option_${key}`];
                return (
                  <div key={key}>
                    <div
                      className={`flex items-center gap-2 rounded-xl border p-1.5 transition-colors ${
                        error
                          ? 'border-rose-300 bg-rose-50/30'
                          : isCorrect
                          ? 'border-emerald-400 bg-emerald-50/50'
                          : 'border-slate-200 bg-white focus-within:border-indigo-500'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setForm((prev) => ({ ...prev, correctAnswer: key }))}
                        title={`Mark Option ${key} as correct`}
                        aria-label={`Mark Option ${key} as correct answer`}
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-xs font-bold transition-all ${
                          isCorrect
                            ? 'bg-emerald-600 text-white shadow-sm'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                      >
                        {isCorrect ? <Check className="h-4 w-4" /> : key}
                      </button>
                      <input
                        type="text"
                        value={form.options[key]}
                        onChange={(e) => updateOption(key, e.target.value)}
                        placeholder={`Option ${key}`}
                        className="w-full bg-transparent px-1.5 py-1.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
                      />
                    </div>
                    {error && <p className="mt-1 text-xs font-medium text-rose-600">{error}</p>}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Correct Answer explicit selector + Category */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="q-correct" className="mb-1.5 block text-sm font-medium text-slate-700">
                Correct Answer <span className="text-rose-500">*</span>
              </label>
              <select
                id="q-correct"
                value={form.correctAnswer}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, correctAnswer: e.target.value as OptionKey }))
                }
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-900 focus:border-indigo-500"
              >
                {OPTION_KEYS.map((key) => (
                  <option key={key} value={key}>
                    Option {key}
                    {form.options[key].trim() ? ` — ${form.options[key].trim().slice(0, 36)}` : ''}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="q-category" className="mb-1.5 block text-sm font-medium text-slate-700">
                Category / Topic <span className="text-xs font-normal text-slate-400">(optional)</span>
              </label>
              <input
                id="q-category"
                type="text"
                list="existing-categories"
                value={form.category ?? ''}
                onChange={(e) => setForm((prev) => ({ ...prev, category: e.target.value }))}
                placeholder="e.g., Python, SQL, Aptitude"
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500"
              />
              <datalist id="existing-categories">
                {categories.map((cat) => (
                  <option key={cat} value={cat} />
                ))}
              </datalist>
            </div>

            <div>
              <label htmlFor="q-subcategory" className="mb-1.5 block text-sm font-medium text-slate-700">
                Subcategory <span className="text-xs font-normal text-slate-400">(optional)</span>
              </label>
              <input
                id="q-subcategory"
                type="text"
                value={form.subcategory ?? ''}
                onChange={(e) => setForm((prev) => ({ ...prev, subcategory: e.target.value }))}
                placeholder="e.g., Number System"
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500"
              />
            </div>

            <div>
              <label htmlFor="q-subtopic" className="mb-1.5 block text-sm font-medium text-slate-700">
                Subtopic <span className="text-xs font-normal text-slate-400">(optional)</span>
              </label>
              <input
                id="q-subtopic"
                type="text"
                value={form.subtopic ?? ''}
                onChange={(e) => setForm((prev) => ({ ...prev, subtopic: e.target.value }))}
                placeholder="e.g., Natural numbers"
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500"
              />
            </div>
          </div>

          {/* Explanation */}
          <div>
            <label htmlFor="q-explanation" className="mb-1.5 block text-sm font-medium text-slate-700">
              Explanation <span className="text-xs font-normal text-slate-400">(optional)</span>
            </label>
            <textarea
              id="q-explanation"
              rows={2}
              value={form.explanation ?? ''}
              onChange={(e) => setForm((prev) => ({ ...prev, explanation: e.target.value }))}
              placeholder="Briefly explain why the correct option is right..."
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500"
            />
          </div>

          {/* Actions */}
          <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
            >
              Cancel
            </button>
            {!editingQuestion && (
              <button
                type="button"
                onClick={() => handleSubmit(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2 text-sm font-semibold text-indigo-700 transition-colors hover:bg-indigo-100"
              >
                <Plus className="h-4 w-4" />
                Save &amp; Add Another
              </button>
            )}
            <button
              type="submit"
              className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-indigo-700"
            >
              {editingQuestion ? 'Save Changes' : 'Add Question'}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
};
