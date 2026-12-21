import React from 'react';
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { ToastType } from '../types';

const STYLE_MAP: Record<ToastType, { icon: React.ReactNode; classes: string }> = {
  success: {
    icon: <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />,
    classes: 'border-emerald-200 bg-white text-slate-900',
  },
  error: {
    icon: <XCircle className="h-5 w-5 text-rose-600 shrink-0" />,
    classes: 'border-rose-200 bg-white text-slate-900',
  },
  warning: {
    icon: <AlertTriangle className="h-5 w-5 text-amber-500 shrink-0" />,
    classes: 'border-amber-200 bg-white text-slate-900',
  },
  info: {
    icon: <Info className="h-5 w-5 text-indigo-600 shrink-0" />,
    classes: 'border-slate-200 bg-white text-slate-900',
  },
};

export const ToastContainer: React.FC = () => {
  const { toasts, dismissToast } = useApp();

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-4 right-4 z-50 flex w-[calc(100vw-2rem)] max-w-sm flex-col gap-2.5 pointer-events-none"
    >
      {toasts.map((toast) => {
        const style = STYLE_MAP[toast.type];
        return (
          <div
            key={toast.id}
            role="status"
            className={`pointer-events-auto animate-fade-in flex items-start gap-3 rounded-xl border p-3.5 shadow-lg shadow-slate-900/5 ${style.classes}`}
          >
            {style.icon}
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold leading-snug text-slate-900">{toast.message}</p>
              {toast.description && (
                <p className="mt-0.5 text-xs text-slate-500">{toast.description}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
              className="rounded-lg p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
