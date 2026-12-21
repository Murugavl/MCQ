import React, { useMemo } from 'react';
import {
  ArrowRight,
  BarChart3,
  BookOpenCheck,
  CheckCircle2,
  GraduationCap,
  LayoutDashboard,
  Play,
  RefreshCw,
  Shuffle,
  Sparkles,
  Target,
  Timer,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

const FEATURES = [
  {
    icon: Target,
    title: 'One-Question Focus Mode',
    description:
      'Practice in a clean, distraction-free layout with one question per screen, keyboard shortcuts, and question navigator.',
    accent: 'bg-indigo-50 text-indigo-600',
  },
  {
    icon: CheckCircle2,
    title: 'Instant Answer Validation',
    description:
      'Select an option and submit to get immediate green or red feedback with clear explanations right below the choices.',
    accent: 'bg-emerald-50 text-emerald-600',
  },
  {
    icon: RefreshCw,
    title: 'Non-Repeating Question Cycle',
    description:
      'Previously asked questions will not reappear in new quizzes until you have visited every question in your selected topic.',
    accent: 'bg-sky-50 text-sky-600',
  },
  {
    icon: Shuffle,
    title: 'Always Shuffled Order',
    description:
      'Both question order and A–D options shuffle automatically on every attempt so you truly learn instead of memorizing positions.',
    accent: 'bg-violet-50 text-violet-600',
  },
  {
    icon: BookOpenCheck,
    title: 'Study Q&A Revision Mode',
    description:
      'Switch anytime to a clean question-and-answer view with search, topic filters, and instant answer toggles for quick revision.',
    accent: 'bg-amber-50 text-amber-600',
  },
  {
    icon: BarChart3,
    title: 'Detailed Score & Retry',
    description:
      'Track accuracy, time taken, and per-topic performance. Review every explanation or retry only the questions you missed.',
    accent: 'bg-rose-50 text-rose-600',
  },
];

const STEPS = [
  {
    number: '01',
    title: 'Choose Your Mode',
    description: 'Revise freely in Study Q&A or configure a custom timed or untimed quiz session.',
  },
  {
    number: '02',
    title: 'Practice With Focus',
    description: 'Answer shuffled questions one at a time, flag tricky ones, and get instant feedback.',
  },
  {
    number: '03',
    title: 'Review & Improve',
    description: 'Inspect your results dashboard, study explanations, and retry incorrect answers.',
  },
];

export const Home: React.FC = () => {
  const { questions, categories, quizHistory, activeSession, seenQuestionIds, navigate, resumeQuiz } =
    useApp();

  const seenCount = useMemo(() => {
    const validIds = new Set(questions.map((q) => q.id));
    return seenQuestionIds.filter((id) => validIds.has(id)).length;
  }, [questions, seenQuestionIds]);

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="flex items-center gap-2.5 text-left"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
              <GraduationCap className="h-5 w-5" />
            </div>
            <div>
              <span className="block text-sm font-bold tracking-tight text-slate-900">
                PrepDesk
              </span>
              <span className="block text-[11px] font-medium text-slate-500">
                MCQ Practice Studio
              </span>
            </div>
          </button>

          <nav className="hidden items-center gap-6 text-sm font-medium text-slate-600 md:flex">
            <button
              type="button"
              onClick={() => scrollToSection('features')}
              className="transition-colors hover:text-slate-900"
            >
              Features
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('how-it-works')}
              className="transition-colors hover:text-slate-900"
            >
              How It Works
            </button>
            <button
              type="button"
              onClick={() => navigate('study')}
              className="transition-colors hover:text-slate-900"
            >
              Study Q&amp;A
            </button>
            <button
              type="button"
              onClick={() => navigate('dashboard')}
              className="transition-colors hover:text-slate-900"
            >
              Dashboard
            </button>
          </nav>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => navigate('dashboard')}
              className="hidden rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 sm:inline-flex"
            >
              Dashboard
            </button>
            <button
              type="button"
              onClick={() => navigate('start-quiz')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-indigo-700 sm:text-sm"
            >
              Start Practicing
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-slate-200/70 bg-white">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 -z-0 h-full bg-[radial-gradient(ellipse_at_top,rgba(79,70,229,0.08),transparent_60%)]"
        />

        <div className="relative mx-auto max-w-6xl px-4 py-16 text-center sm:px-6 sm:py-24 lg:px-8">
          <div className="inline-flex items-center gap-2 rounded-full border border-indigo-100 bg-indigo-50/80 px-3.5 py-1 text-xs font-semibold text-indigo-700">
            <Sparkles className="h-3.5 w-3.5" />
            Smart MCQ Practice &amp; Revision Platform
          </div>

          <h1 className="mx-auto mt-6 max-w-3xl text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl lg:text-6xl">
            Master every exam,{' '}
            <span className="text-indigo-600">one question at a time.</span>
          </h1>

          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
            Focused MCQ practice built for competitive exams, aptitude tests, and current affairs.
            Study clean Q&amp;A notes, take shuffled non-repeating quizzes, and track your accuracy
            effortlessly.
          </p>

          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <button
              type="button"
              onClick={() => navigate('start-quiz')}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-indigo-700 sm:w-auto"
            >
              <Play className="h-4 w-4" />
              Start a Quiz
            </button>
            <button
              type="button"
              onClick={() => navigate('study')}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-6 py-3.5 text-sm font-semibold text-slate-700 shadow-sm transition-colors hover:bg-slate-50 sm:w-auto"
            >
              <BookOpenCheck className="h-4 w-4 text-indigo-600" />
              Explore Study Q&amp;A
            </button>
            <button
              type="button"
              onClick={() => navigate('dashboard')}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3.5 text-sm font-semibold text-slate-600 transition-colors hover:text-indigo-600 sm:w-auto"
            >
              <LayoutDashboard className="h-4 w-4" />
              Open Dashboard
            </button>
          </div>

          {/* Resume unfinished session shortcut */}
          {activeSession && (
            <div className="mx-auto mt-8 flex max-w-lg flex-col items-center justify-between gap-3 rounded-2xl border border-indigo-200 bg-indigo-50/70 px-5 py-3.5 text-left sm:flex-row">
              <div>
                <p className="text-xs font-semibold text-indigo-700">Unfinished quiz saved</p>
                <p className="text-xs text-slate-600 tabular-nums">
                  Question {activeSession.currentIndex + 1} of {activeSession.questions.length}
                </p>
              </div>
              <button
                type="button"
                onClick={resumeQuiz}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
              >
                Resume Quiz
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {/* Live Stats Strip */}
          <div className="mx-auto mt-14 grid max-w-4xl grid-cols-2 gap-4 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-5 sm:grid-cols-4 sm:p-6">
            <div>
              <p className="text-2xl font-extrabold text-slate-900 tabular-nums sm:text-3xl">
                {questions.length.toLocaleString()}
              </p>
              <p className="mt-1 text-xs font-medium text-slate-500">Practice Questions</p>
            </div>
            <div>
              <p className="text-2xl font-extrabold text-slate-900 tabular-nums sm:text-3xl">
                {Math.max(categories.length, questions.length > 0 ? 1 : 0)}
              </p>
              <p className="mt-1 text-xs font-medium text-slate-500">
                {categories.length === 1 ? 'Topic' : 'Topics'}
              </p>
            </div>
            <div>
              <p className="text-2xl font-extrabold text-indigo-600 tabular-nums sm:text-3xl">
                {seenCount.toLocaleString()}
              </p>
              <p className="mt-1 text-xs font-medium text-slate-500">Visited This Cycle</p>
            </div>
            <div>
              <p className="text-2xl font-extrabold text-emerald-600 tabular-nums sm:text-3xl">
                {quizHistory.length}
              </p>
              <p className="mt-1 text-xs font-medium text-slate-500">Quizzes Completed</p>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Everything you need to prepare smarter
          </h2>
          <p className="mt-2.5 text-sm text-slate-600 sm:text-base">
            Thoughtfully designed tools that keep your attention on learning instead of clutter.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feature) => {
            const Icon = feature.icon;
            return (
              <div
                key={feature.title}
                className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm transition-shadow hover:shadow-md"
              >
                <div
                  className={`flex h-11 w-11 items-center justify-center rounded-xl ${feature.accent}`}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-base font-semibold text-slate-900">{feature.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{feature.description}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* How It Works Section */}
      <section
        id="how-it-works"
        className="border-y border-slate-200/70 bg-white py-16 sm:py-20"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Simple three-step workflow
            </h2>
            <p className="mt-2.5 text-sm text-slate-600 sm:text-base">
              Go from reading questions to exam-ready confidence in minutes.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
            {STEPS.map((step) => (
              <div
                key={step.number}
                className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-6"
              >
                <span className="inline-flex rounded-lg bg-indigo-600 px-2.5 py-1 text-xs font-bold text-white tabular-nums">
                  {step.number}
                </span>
                <h3 className="mt-4 text-base font-semibold text-slate-900">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{step.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Final CTA Section */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
        <div className="rounded-3xl bg-indigo-600 px-6 py-12 text-center text-white shadow-lg sm:px-12 sm:py-16">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15">
            <Timer className="h-6 w-6 text-white" />
          </div>
          <h2 className="mt-5 text-2xl font-bold tracking-tight sm:text-3xl">
            Ready to test your knowledge?
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm text-indigo-100 sm:text-base">
            Jump straight into a fresh shuffled quiz or review the complete Q&amp;A bank at your own
            pace.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <button
              type="button"
              onClick={() => navigate('start-quiz')}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-white px-6 py-3 text-sm font-semibold text-indigo-700 shadow-sm transition-colors hover:bg-indigo-50 sm:w-auto"
            >
              Start Practice Now
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => navigate('dashboard')}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-white/30 bg-white/10 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-white/20 sm:w-auto"
            >
              Go to Dashboard
            </button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200/80 bg-white px-4 py-6 text-center sm:px-6">
        <p className="text-xs text-slate-500">
          Designed and developed by{' '}
          <span className="font-algerian text-sm tracking-wide text-slate-800">
            MURUGAVEL V
          </span>
        </p>
      </footer>
    </div>
  );
};
