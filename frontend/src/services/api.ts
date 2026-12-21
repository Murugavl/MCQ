import type { AppSettings, Question, QuestionDraft, QuizResult } from '../types';

const rawApiUrl = (import.meta.env.VITE_API_URL || '/api').trim().replace(/\/+$/, '');
const API_BASE = rawApiUrl.endsWith('/api') ? rawApiUrl : `${rawApiUrl}/api`;
const TOKEN_KEY = 'prepdesk_admin_token_v1';

export function getStoredAdminToken(): string | null {
  try {
    return window.localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setStoredAdminToken(token: string | null): void {
  try {
    if (token) {
      window.localStorage.setItem(TOKEN_KEY, token);
    } else {
      window.localStorage.removeItem(TOKEN_KEY);
    }
  } catch {
    // ignore storage quota errors
  }
}

async function request<T>(
  path: string,
  options: RequestInit = {},
  includeAuth = false
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };

  if (includeAuth) {
    const token = getStoredAdminToken();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  if (!res.ok) {
    let detail = `Request failed (${res.status})`;
    try {
      const body = (await res.json()) as { detail?: string };
      if (body?.detail) detail = body.detail;
    } catch {
      // ignore json parse error
    }
    throw new Error(detail);
  }

  return (await res.json()) as T;
}

export interface HealthResponse {
  status: 'ok' | 'degraded';
  database: 'connected' | 'unconfigured' | 'disconnected';
  databaseName?: string;
  message?: string;
}

export const api = {
  health: () => request<HealthResponse>('/health'),

  // Auth
  login: (username: string, password: string) =>
    request<{ accessToken: string; username: string }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    }),
  verifyMe: () =>
    request<{ username: string; role: string }>('/auth/me', {}, true),

  // Questions
  getQuestions: () => request<Question[]>('/questions'),
  createQuestion: (draft: QuestionDraft) =>
    request<Question>(
      '/questions',
      { method: 'POST', body: JSON.stringify(draft) },
      true
    ),
  bulkImportQuestions: (questions: QuestionDraft[], skipDuplicates = true) =>
    request<{ added: number; skipped: number; questions: Question[] }>(
      '/questions/bulk',
      { method: 'POST', body: JSON.stringify({ questions, skipDuplicates }) },
      true
    ),
  updateQuestion: (id: string, draft: QuestionDraft) =>
    request<Question>(
      `/questions/${encodeURIComponent(id)}`,
      { method: 'PUT', body: JSON.stringify(draft) },
      true
    ),
  deleteQuestion: (id: string) =>
    request<{ deleted: boolean }>(
      `/questions/${encodeURIComponent(id)}`,
      { method: 'DELETE' },
      true
    ),
  bulkDeleteQuestions: (ids: string[]) =>
    request<{ deleted: number }>(
      '/questions/bulk-delete',
      { method: 'POST', body: JSON.stringify({ ids }) },
      true
    ),
  resetQuestions: () =>
    request<{ count: number; questions: Question[] }>(
      '/questions/reset',
      { method: 'POST' },
      true
    ),

  // History
  getHistory: () => request<QuizResult[]>('/history'),
  saveQuizResult: (result: QuizResult) =>
    request<QuizResult>('/history', {
      method: 'POST',
      body: JSON.stringify(result),
    }),
  clearHistory: () => request<{ deleted: number }>('/history', { method: 'DELETE' }),

  // Progress (non-repeating seen question pool)
  getProgress: () => request<{ seenQuestionIds: string[] }>('/progress'),
  saveProgress: (seenQuestionIds: string[]) =>
    request<{ seenQuestionIds: string[] }>('/progress', {
      method: 'PUT',
      body: JSON.stringify({ seenQuestionIds }),
    }),
  resetProgress: () =>
    request<{ seenQuestionIds: string[] }>('/progress', { method: 'DELETE' }),

  // Settings & backup
  getSettings: () => request<AppSettings>('/settings'),
  saveSettings: (settings: AppSettings) =>
    request<AppSettings>('/settings', {
      method: 'PUT',
      body: JSON.stringify(settings),
    }),
  restoreBackup: (payload: {
    questions?: Question[];
    history?: QuizResult[];
    settings?: Partial<AppSettings>;
    seenQuestionIds?: string[];
  }) =>
    request<{ questionsCount: number; historyCount: number }>(
      '/backup/restore',
      { method: 'POST', body: JSON.stringify(payload) },
      true
    ),
  resetAll: () =>
    request<{ questionsCount: number; settings: AppSettings }>(
      '/reset-all',
      { method: 'POST' },
      true
    ),
};
