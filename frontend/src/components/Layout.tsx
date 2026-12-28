import React, { useState } from 'react';
import {
  BarChart3,
  BookOpenCheck,
  CalendarDays,
  GraduationCap,
  Home,
  LayoutDashboard,
  Lock,
  Menu,
  Play,
  PlayCircle,
  Settings,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { PageRoute } from '../types';

interface NavItem {
  id: PageRoute;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string;
}

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    currentPage,
    navigate,
    activeSession,
    resumeQuiz,
    questions,
    viewedResult,
    quizHistory,
    isAdminAuthenticated,
  } = useApp();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isFullWidthMode = currentPage === 'quiz' || currentPage === 'home';

  const navItems: NavItem[] = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'daily-quiz', label: 'Daily Quiz', icon: CalendarDays },
    {
      id: 'study',
      label: 'Study Q&A',
      icon: BookOpenCheck,
      badge: String(questions.length),
    },
    { id: 'start-quiz', label: 'Start Quiz', icon: PlayCircle },
    ...(viewedResult || quizHistory.length > 0
      ? [{ id: 'results' as PageRoute, label: 'Results', icon: BarChart3 }]
      : []),
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const handleNav = (page: PageRoute) => {
    navigate(page);
    setMobileMenuOpen(false);
  };

  // Full-width shell for Home landing page and distraction-free Quiz screen
  if (isFullWidthMode) {
    return <div className="min-h-screen bg-slate-50">{children}</div>;
  }

  const renderAdminButton = (compact = false) => {
    const active = currentPage === 'admin';
    return (
      <button
        type="button"
        onClick={() => handleNav('admin')}
        className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all ${
          active
            ? 'bg-indigo-50 text-indigo-700'
            : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900'
        }`}
      >
        <span className="flex items-center gap-3">
          {isAdminAuthenticated ? (
            <ShieldCheck
              className={`h-4 w-4 ${active ? 'text-indigo-600' : 'text-emerald-600'}`}
            />
          ) : (
            <Lock className={`h-4 w-4 ${active ? 'text-indigo-600' : 'text-slate-400'}`} />
          )}
          Admin Panel
        </span>
        {!compact && (
          <span
            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
              isAdminAuthenticated
                ? 'bg-emerald-50 text-emerald-700'
                : 'bg-slate-100 text-slate-500'
            }`}
          >
            {isAdminAuthenticated ? 'Unlocked' : 'Locked'}
          </span>
        )}
      </button>
    );
  };

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Fixed Desktop Sidebar — stays stationary when page content scrolls */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-slate-200/80 bg-white lg:flex lg:flex-col">
        <div className="flex h-16 shrink-0 items-center gap-3 border-b border-slate-100 px-5">
          <button
            type="button"
            onClick={() => handleNav('home')}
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
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto p-3" aria-label="Main navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = currentPage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all ${
                  active
                    ? 'bg-indigo-50 text-indigo-700'
                    : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon
                    className={`h-4 w-4 ${active ? 'text-indigo-600' : 'text-slate-400'}`}
                  />
                  {item.label}
                </span>
                {item.badge && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums ${
                      active
                        ? 'bg-indigo-100 text-indigo-700'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}

          <div className="my-2 border-t border-slate-100 pt-2">
            {renderAdminButton(false)}
          </div>
        </nav>

        {/* Active session resume card in sidebar */}
        {activeSession && (
          <div className="m-3 shrink-0 rounded-2xl border border-indigo-200/80 bg-indigo-50/70 p-3.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-indigo-700">
              <span className="h-2 w-2 rounded-full bg-indigo-600" />
              Quiz in progress
            </div>
            <p className="mt-1 text-xs text-slate-600 tabular-nums">
              Question {activeSession.currentIndex + 1} of {activeSession.questions.length}
            </p>
            <button
              type="button"
              onClick={resumeQuiz}
              className="mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-indigo-700"
            >
              <Play className="h-3.5 w-3.5" />
              Resume Quiz
            </button>
          </div>
        )}

        <div className="shrink-0 border-t border-slate-100 px-4 py-3.5 text-center">
          <p className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
            Designed &amp; developed by
          </p>
          <p className="font-algerian mt-0.5 text-sm tracking-wide text-slate-700">
            MURUGAVEL V
          </p>
        </div>
      </aside>

      {/* Main Content Wrapper — offset on desktop to clear fixed sidebar */}
      <div className="flex min-h-screen min-w-0 flex-1 flex-col lg:pl-64">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-slate-200/80 bg-white/90 px-4 backdrop-blur lg:hidden">
          <button
            type="button"
            onClick={() => handleNav('dashboard')}
            className="flex items-center gap-2"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white">
              <GraduationCap className="h-4 w-4" />
            </div>
            <span className="text-sm font-bold text-slate-900">PrepDesk</span>
          </button>

          <div className="flex items-center gap-2">
            {activeSession && (
              <button
                type="button"
                onClick={resumeQuiz}
                className="flex items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1.5 text-xs font-semibold text-white"
              >
                <Play className="h-3 w-3" />
                Resume
              </button>
            )}
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </header>

        {mobileMenuOpen && (
          <div className="fixed inset-0 z-40 lg:hidden">
            <div
              className="absolute inset-0 bg-slate-900/30 backdrop-blur-[1px]"
              onClick={() => setMobileMenuOpen(false)}
            />
            <nav
              className="animate-fade-in fixed right-0 top-0 h-full w-64 overflow-y-auto bg-white p-4 shadow-xl"
              aria-label="Mobile navigation"
            >
              <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
                <span className="text-sm font-bold text-slate-900">Navigation</span>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="space-y-1">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const active = currentPage === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleNav(item.id)}
                      className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium ${
                        active
                          ? 'bg-indigo-50 text-indigo-700'
                          : 'text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      <span className="flex items-center gap-3">
                        <Icon
                          className={`h-4 w-4 ${active ? 'text-indigo-600' : 'text-slate-400'}`}
                        />
                        {item.label}
                      </span>
                      {item.badge && (
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600">
                          {item.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
                <div className="my-2 border-t border-slate-100 pt-2">
                  {renderAdminButton(true)}
                </div>
              </div>
            </nav>
          </div>
        )}

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </main>

        <footer className="border-t border-slate-200/70 bg-white/70 px-4 py-4 text-center sm:px-6">
          <p className="text-xs text-slate-500">
            Designed and developed by{' '}
            <span className="font-algerian text-sm tracking-wide text-slate-800">
              MURUGAVEL V
            </span>
          </p>
        </footer>
      </div>
    </div>
  );
};
