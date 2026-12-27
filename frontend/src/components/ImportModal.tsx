import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileJson,
  FileSpreadsheet,
  Upload,
  X,
} from 'lucide-react';
import { SAMPLE_CSV_TEMPLATE, SAMPLE_JSON_TEMPLATE } from '../data/sampleQuestions';
import { parseBulkImport } from '../utils/importParser';
import { triggerDownload } from '../utils/quizHelpers';
import type { ImportValidationResult, Question, QuestionDraft } from '../types';

interface ImportModalProps {
  open: boolean;
  existingQuestions: Question[];
  onClose: () => void;
  onImport: (drafts: QuestionDraft[], skipDuplicates: boolean) => void;
}

export const ImportModal: React.FC<ImportModalProps> = (props) => {
  if (!props.open) return null;
  return (
    <ImportModalInner
      existingQuestions={props.existingQuestions}
      onClose={props.onClose}
      onImport={props.onImport}
    />
  );
};

const ImportModalInner: React.FC<Omit<ImportModalProps, 'open'>> = ({
  existingQuestions,
  onClose,
  onImport,
}) => {
  const [mode, setMode] = useState<'file' | 'paste'>('file');
  const [format, setFormat] = useState<'json' | 'csv'>('json');
  const [rawText, setRawText] = useState('');
  const [fileName, setFileName] = useState<string | null>(null);
  const [result, setResult] = useState<ImportValidationResult | null>(null);
  const [skipDuplicates, setSkipDuplicates] = useState(true);
  const [isDragging, setIsDragging] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose]);

  const validateText = (text: string, targetFormat: 'json' | 'csv') => {
    const parsed = parseBulkImport(text, targetFormat, existingQuestions);
    setResult(parsed);
  };

  const handleFile = (file: File) => {
    const lower = file.name.toLowerCase();
    const detectedFormat: 'json' | 'csv' | null = lower.endsWith('.json')
      ? 'json'
      : lower.endsWith('.csv')
      ? 'csv'
      : null;

    if (!detectedFormat) {
      setFileName(file.name);
      setResult({
        format: format,
        valid: [],
        duplicates: 0,
        errors: [
          {
            row: 0,
            message: 'Unsupported file format. Please upload a .json or .csv file.',
          },
        ],
      });
      return;
    }

    setFormat(detectedFormat);
    setFileName(file.name);

    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      setRawText(content);
      validateText(content, detectedFormat);
    };
    reader.onerror = () => {
      setResult({
        format: detectedFormat,
        valid: [],
        duplicates: 0,
        errors: [{ row: 0, message: 'Failed to read the selected file.' }],
      });
    };
    reader.readAsText(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFile(file);
  };

  const handleDownloadTemplate = (type: 'json' | 'csv') => {
    if (type === 'json') {
      triggerDownload(SAMPLE_JSON_TEMPLATE, 'prepdesk-sample-questions.json', 'application/json');
    } else {
      triggerDownload(SAMPLE_CSV_TEMPLATE, 'prepdesk-sample-questions.csv', 'text/csv;charset=utf-8');
    }
  };

  const handleLoadSampleIntoPaste = (type: 'json' | 'csv') => {
    setMode('paste');
    setFormat(type);
    const content = type === 'json' ? SAMPLE_JSON_TEMPLATE : SAMPLE_CSV_TEMPLATE;
    setRawText(content);
    validateText(content, type);
  };

  const handleConfirmImport = () => {
    if (!result || result.valid.length === 0) return;
    onImport(result.valid, skipDuplicates);
    onClose();
  };

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-900/45 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="import-modal-title"
      onClick={onClose}
    >
      <div
        className="animate-fade-in my-auto w-full max-w-2xl rounded-2xl border border-slate-200 bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div>
            <h2 id="import-modal-title" className="text-lg font-semibold text-slate-900">
              Bulk Import Questions
            </h2>
            <p className="text-xs text-slate-500">
              Upload a JSON or CSV file, or paste your questions directly.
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

        <div className="max-h-[75vh] space-y-5 overflow-y-auto px-6 py-5">
          {/* Templates row */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-slate-50 p-3">
            <span className="text-xs font-medium text-slate-600">Need a starting template?</span>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => handleDownloadTemplate('json')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100"
              >
                <Download className="h-3.5 w-3.5 text-indigo-600" />
                JSON Template
              </button>
              <button
                type="button"
                onClick={() => handleDownloadTemplate('csv')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100"
              >
                <Download className="h-3.5 w-3.5 text-emerald-600" />
                CSV Template
              </button>
            </div>
          </div>

          {/* Mode Tabs */}
          <div className="flex rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setMode('file')}
              className={`flex-1 rounded-lg py-2 text-xs font-semibold transition-all ${
                mode === 'file' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Upload File (.json / .csv)
            </button>
            <button
              type="button"
              onClick={() => setMode('paste')}
              className={`flex-1 rounded-lg py-2 text-xs font-semibold transition-all ${
                mode === 'paste' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Paste Text
            </button>
          </div>

          {mode === 'file' ? (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`cursor-pointer rounded-2xl border-2 border-dashed p-8 text-center transition-colors ${
                isDragging
                  ? 'border-indigo-500 bg-indigo-50/70'
                  : 'border-slate-200 bg-slate-50/50 hover:border-indigo-300 hover:bg-indigo-50/30'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".json,.csv,application/json,text/csv"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleFile(file);
                  e.target.value = '';
                }}
              />
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
                <Upload className="h-6 w-6" />
              </div>
              <p className="mt-3 text-sm font-semibold text-slate-900">
                {fileName ? `Selected: ${fileName}` : 'Drop your JSON or CSV file here'}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                or click to browse from your computer
              </p>
              <div className="mt-4 flex items-center justify-center gap-3 text-[11px] font-medium text-slate-400">
                <span className="inline-flex items-center gap-1">
                  <FileJson className="h-3.5 w-3.5" /> JSON
                </span>
                <span className="inline-flex items-center gap-1">
                  <FileSpreadsheet className="h-3.5 w-3.5" /> CSV
                </span>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      setFormat('json');
                      if (rawText.trim()) validateText(rawText, 'json');
                    }}
                    className={`rounded-md px-3 py-1 text-xs font-semibold ${
                      format === 'json' ? 'bg-indigo-600 text-white' : 'text-slate-600'
                    }`}
                  >
                    JSON
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setFormat('csv');
                      if (rawText.trim()) validateText(rawText, 'csv');
                    }}
                    className={`rounded-md px-3 py-1 text-xs font-semibold ${
                      format === 'csv' ? 'bg-indigo-600 text-white' : 'text-slate-600'
                    }`}
                  >
                    CSV
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => handleLoadSampleIntoPaste(format)}
                  className="text-xs font-medium text-indigo-600 hover:text-indigo-700"
                >
                  Load sample {format.toUpperCase()}
                </button>
              </div>
              <textarea
                rows={7}
                value={rawText}
                onChange={(e) => {
                  const next = e.target.value;
                  setRawText(next);
                  setResult(null);
                }}
                placeholder={
                  format === 'json'
                    ? '[{"question": "...", "optionA": "...", "optionB": "...", "optionC": "...", "optionD": "...", "correctAnswer": "B", "explanation": "...", "category": "Basic Science and Mathematics", "subcategory": "Number System", "subtopic": "Natural numbers"}]'
                    : 'question,optionA,optionB,optionC,optionD,correctAnswer,explanation,category,subcategory,subtopic'
                }
                className="w-full rounded-xl border border-slate-200 bg-slate-50/40 px-3.5 py-2.5 font-mono text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white"
              />
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => validateText(rawText, format)}
                  disabled={!rawText.trim()}
                  className="rounded-lg border border-indigo-200 bg-indigo-50 px-3.5 py-1.5 text-xs font-semibold text-indigo-700 transition-colors hover:bg-indigo-100 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Validate {format.toUpperCase()}
                </button>
              </div>
            </div>
          )}

          {/* Validation Summary */}
          {result && (
            <div className="animate-fade-in space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
              <div className="flex flex-wrap items-center gap-3">
                <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-700">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {result.valid.length} valid question{result.valid.length === 1 ? '' : 's'}
                </div>
                {result.errors.length > 0 && (
                  <div className="inline-flex items-center gap-1.5 rounded-full bg-rose-100 px-3 py-1 text-xs font-semibold text-rose-700">
                    <AlertCircle className="h-3.5 w-3.5" />
                    {result.errors.length} error{result.errors.length === 1 ? '' : 's'}
                  </div>
                )}
                {result.duplicates > 0 && (
                  <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">
                    {result.duplicates} duplicate{result.duplicates === 1 ? '' : 's'} detected
                  </div>
                )}
              </div>

              {result.duplicates > 0 && (
                <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-700">
                  <input
                    type="checkbox"
                    checked={skipDuplicates}
                    onChange={(e) => setSkipDuplicates(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                  />
                  Skip duplicate questions that already exist in the bank
                </label>
              )}

              {/* Validation Errors */}
              {result.errors.length > 0 && (
                <div className="max-h-36 space-y-1.5 overflow-y-auto rounded-lg border border-rose-200 bg-rose-50/60 p-3">
                  <p className="text-xs font-semibold text-rose-800">Validation Issues</p>
                  {result.errors.map((err, idx) => (
                    <p key={idx} className="text-xs text-rose-700">
                      {err.row > 0 ? <span className="font-semibold">Row {err.row}: </span> : null}
                      {err.message}
                    </p>
                  ))}
                </div>
              )}

              {/* Valid Preview */}
              {result.valid.length > 0 && (
                <div className="max-h-40 space-y-1.5 overflow-y-auto rounded-lg border border-slate-200 bg-white p-3">
                  <p className="text-xs font-semibold text-slate-700">
                    Preview ({Math.min(result.valid.length, 5)} of {result.valid.length})
                  </p>
                  {result.valid.slice(0, 5).map((q, idx) => (
                    <div
                      key={idx}
                      className="flex items-start justify-between gap-3 border-t border-slate-100 pt-1.5 text-xs first:border-t-0 first:pt-0"
                    >
                      <span className="truncate text-slate-700">{q.text}</span>
                      <span className="shrink-0 rounded bg-slate-100 px-1.5 py-0.5 font-semibold text-slate-600">
                        Ans: {q.correctAnswer}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Footer actions */}
          <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={!result || result.valid.length === 0}
              onClick={handleConfirmImport}
              className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Import {result?.valid.length ? `${result.valid.length} ` : ''}Question
              {result?.valid.length === 1 ? '' : 's'}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};
