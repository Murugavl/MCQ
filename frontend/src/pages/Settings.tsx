import React, { useMemo, useRef, useState } from 'react';
import {
  Database,
  Download,
  Keyboard,
  RotateCcw,
  ShieldAlert,
  Trash2,
  Upload,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ConfirmModal } from '../components/ConfirmModal';
import { formatBytes, triggerDownload } from '../utils/quizHelpers';
import { getStorageUsageBytes } from '../utils/storage';
import type { AppSettings, Question, QuizResult } from '../types';

interface ToggleRowProps {
  title: string;
  description: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}

const ToggleRow: React.FC<ToggleRowProps> = ({ title, description, checked, onChange }) => (
  <div className="flex items-center justify-between gap-4 py-4 first:pt-0 last:pb-0">
    <div>
      <p className="text-sm font-medium text-slate-900">{title}</p>
      <p className="text-xs text-slate-500">{description}</p>
    </div>
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
        checked ? 'bg-indigo-600' : 'bg-slate-200'
      }`}
    >
      <span
        className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
          checked ? 'translate-x-5' : 'translate-x-0'
        }`}
      />
    </button>
  </div>
);

export const Settings: React.FC = () => {
  const {
    settings,
    updateSettings,
    questions,
    quizHistory,
    seenQuestionIds,
    resetSeenQuestions,
    importFullBackup,
    clearHistory,
    resetQuestionsToSample,
    resetAllData,
    showToast,
  } = useApp();

  const seenCount = useMemo(() => {
    const validIds = new Set(questions.map((q) => q.id));
    return seenQuestionIds.filter((id) => validIds.has(id)).length;
  }, [questions, seenQuestionIds]);

  const [clearHistoryOpen, setClearHistoryOpen] = useState(false);
  const [resetSamplesOpen, setResetSamplesOpen] = useState(false);
  const [resetAllOpen, setResetAllOpen] = useState(false);

  const backupInputRef = useRef<HTMLInputElement>(null);

  const storageBytes = useMemo(
    () => getStorageUsageBytes(),
    // recompute when questions/history/settings change
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [questions, quizHistory, settings]
  );

  const handleExportBackup = () => {
    const payload = {
      version: 2,
      exportedAt: new Date().toISOString(),
      questions,
      history: quizHistory,
      seenQuestionIds,
      settings,
    };
    triggerDownload(
      JSON.stringify(payload, null, 2),
      `prepdesk-backup-${new Date().toISOString().slice(0, 10)}.json`,
      'application/json'
    );
    showToast('success', 'Full backup exported');
  };

  const handleImportBackup = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const text = typeof reader.result === 'string' ? reader.result : '';
        const parsed = JSON.parse(text) as {
          questions?: Question[];
          history?: QuizResult[];
          seenQuestionIds?: string[];
          settings?: Partial<AppSettings>;
        };
        if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.questions)) {
          showToast('error', 'Invalid backup file', 'Expected a PrepDesk JSON backup file.');
          return;
        }
        importFullBackup(parsed);
      } catch {
        showToast('error', 'Failed to parse backup file', 'Make sure the file is valid JSON.');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="animate-fade-in space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Settings</h1>
        <p className="mt-1 text-sm text-slate-500">
          Customize default quiz behavior, keyboard shortcuts, and local browser data.
        </p>
      </div>

      {/* Default Quiz Preferences */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
        <h2 className="text-base font-semibold text-slate-900">Default Quiz Preferences</h2>
        <p className="mt-0.5 text-xs text-slate-500">
          These defaults pre-fill the Start Quiz configuration page.
        </p>

        <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div>
            <span className="mb-1.5 block text-xs font-medium text-slate-600">
              Question &amp; Option Order
            </span>
            <div className="rounded-xl border border-indigo-200 bg-indigo-50/60 px-3.5 py-2.5 text-sm font-medium text-indigo-800">
              Always shuffled (questions &amp; A–D options)
            </div>
          </div>

          <div>
            <label htmlFor="default-duration" className="mb-1.5 block text-xs font-medium text-slate-600">
              Default Timer Duration (minutes)
            </label>
            <input
              id="default-duration"
              type="number"
              min={1}
              max={300}
              value={settings.defaultDurationMinutes}
              onChange={(e) =>
                updateSettings({
                  defaultDurationMinutes: Math.max(1, Math.min(300, Number(e.target.value) || 15)),
                })
              }
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-800 tabular-nums focus:border-indigo-500"
            />
          </div>
        </div>

        <div className="mt-5 divide-y divide-slate-100 border-t border-slate-100 pt-4">
          <ToggleRow
            title="Enable timer by default"
            description="Turn the countdown timer on automatically when opening Start Quiz."
            checked={settings.defaultTimerEnabled}
            onChange={(val) => updateSettings({ defaultTimerEnabled: val })}
          />
          <ToggleRow
            title="Show explanations by default"
            description="Display explanations below the options after submitting an answer."
            checked={settings.defaultShowExplanations}
            onChange={(val) => updateSettings({ defaultShowExplanations: val })}
          />
        </div>
      </section>

      {/* Experience & Shortcuts */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
            <Keyboard className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-slate-900">Quiz Experience</h2>
            <p className="text-xs text-slate-500">Controls and safety prompts during active sessions</p>
          </div>
        </div>

        <div className="mt-4 divide-y divide-slate-100">
          <ToggleRow
            title="Keyboard shortcuts"
            description="Press A–D (or 1–4) to choose an option, Enter to submit, Left/Right arrows to navigate, and F to mark for review."
            checked={settings.keyboardShortcuts}
            onChange={(val) => updateSettings({ keyboardShortcuts: val })}
          />
          <ToggleRow
            title="Confirm before leaving quiz"
            description="Show a quick confirmation dialog when returning to the Dashboard mid-quiz."
            checked={settings.confirmBeforeExit}
            onChange={(val) => updateSettings({ confirmBeforeExit: val })}
          />
        </div>
      </section>

      {/* Data Management */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
              <Database className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-slate-900">Local Data &amp; Backup</h2>
              <p className="text-xs text-slate-500 tabular-nums">
                {questions.length} questions · {quizHistory.length} saved results ·{' '}
                {formatBytes(storageBytes)} used in LocalStorage
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleExportBackup}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Download className="h-3.5 w-3.5" />
              Export Backup
            </button>
            <button
              type="button"
              onClick={() => backupInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Upload className="h-3.5 w-3.5" />
              Restore Backup
            </button>
            <input
              ref={backupInputRef}
              type="file"
              accept=".json,application/json"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleImportBackup(file);
                e.target.value = '';
              }}
            />
          </div>
        </div>

        {/* Danger Zone */}
        <div className="mt-6 space-y-3 rounded-xl border border-rose-200/80 bg-rose-50/40 p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-rose-800">
            <ShieldAlert className="h-4 w-4" />
            Reset Options
          </div>
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => resetSeenQuestions()}
              disabled={seenCount === 0}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Seen Cycle ({seenCount}/{questions.length})
            </button>
            <button
              type="button"
              onClick={() => setResetSamplesOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Default Bank
            </button>
            <button
              type="button"
              onClick={() => setClearHistoryOpen(true)}
              disabled={quizHistory.length === 0}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear Quiz History
            </button>
            <button
              type="button"
              onClick={() => setResetAllOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-rose-700"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Reset All Data
            </button>
          </div>
        </div>
      </section>

      <ConfirmModal
        open={resetSamplesOpen}
        title="Reset to default question bank?"
        description="Your current question bank will be replaced with all 2,218 default questions across Current Affairs and Basic Science and Mathematics."
        confirmLabel="Reset Bank"
        variant="warning"
        onCancel={() => setResetSamplesOpen(false)}
        onConfirm={() => {
          resetQuestionsToSample();
          setResetSamplesOpen(false);
        }}
      />

      <ConfirmModal
        open={clearHistoryOpen}
        title="Clear quiz history?"
        description="All saved quiz attempts and score records will be permanently removed."
        confirmLabel="Clear History"
        variant="danger"
        onCancel={() => setClearHistoryOpen(false)}
        onConfirm={() => {
          clearHistory();
          setClearHistoryOpen(false);
        }}
      />

      <ConfirmModal
        open={resetAllOpen}
        title="Reset all application data?"
        description="This deletes all custom questions, quiz history, active sessions, and preferences, restoring the default sample set."
        confirmLabel="Reset Everything"
        variant="danger"
        onCancel={() => setResetAllOpen(false)}
        onConfirm={() => {
          resetAllData();
          setResetAllOpen(false);
        }}
      />
    </div>
  );
};
