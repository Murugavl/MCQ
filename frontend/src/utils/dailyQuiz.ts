import type { DailyQuizProgress, Question } from '../types';
import { shuffleArray } from './quizHelpers';

export const DAILY_QUESTIONS_PER_DAY = 10;
export const MAX_STREAK_FREEZES = 2;

export function getLocalDateKey(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function addDays(dateKey: string, amount: number): string {
  const [year, month, day] = dateKey.split('-').map(Number);
  const date = new Date(year, month - 1, day + amount, 12);
  return getLocalDateKey(date);
}

function pickDailyQuestions(
  questions: Question[],
  previouslyAssigned: Set<string>,
  date: string
): { id: string; questionId: string }[] {
  const selected = shuffleArray(questions.filter((question) => !previouslyAssigned.has(question.id)))
    .slice(0, DAILY_QUESTIONS_PER_DAY);
  const selectedIds = new Set(selected.map((question) => question.id));

  if (selected.length < DAILY_QUESTIONS_PER_DAY) {
    const refill = shuffleArray(questions.filter((question) => !selectedIds.has(question.id))).slice(
      0,
      DAILY_QUESTIONS_PER_DAY - selected.length
    );
    selected.push(...refill);
  }

  return selected.map((question, index) => ({
    id: `daily-${date}-${index + 1}`,
    questionId: question.id,
  }));
}

function replaceUnavailableQuestions(
  progress: DailyQuizProgress,
  questions: Question[]
): DailyQuizProgress {
  const availableIds = new Set(questions.map((question) => question.id));
  const assignedIds = new Set(
    progress.batches.flatMap((batch) =>
      batch.questions
        .map((assignment) => assignment.questionId)
        .filter((id) => availableIds.has(id))
    )
  );
  let changed = false;

  const batches = progress.batches.map((batch) => {
    const idsInBatch = new Set(
      batch.questions
        .map((assignment) => assignment.questionId)
        .filter((id) => availableIds.has(id))
    );
    const assignedQuestions = batch.questions.map((assignment) => {
      if (availableIds.has(assignment.questionId)) return assignment;

      const unassigned = questions.filter(
        (question) => !assignedIds.has(question.id) && !idsInBatch.has(question.id)
      );
      const candidates =
        unassigned.length > 0
          ? unassigned
          : questions.filter((question) => !idsInBatch.has(question.id));
      const replacement = shuffleArray(candidates)[0];
      if (!replacement) return assignment;

      changed = true;
      assignedIds.add(replacement.id);
      idsInBatch.add(replacement.id);
      return { ...assignment, questionId: replacement.id };
    });
    return { ...batch, questions: assignedQuestions };
  });

  return changed ? { ...progress, batches } : progress;
}

export function advanceDailyQuizProgress(
  progress: DailyQuizProgress | null,
  questions: Question[],
  today = getLocalDateKey()
): DailyQuizProgress | null {
  if (questions.length < DAILY_QUESTIONS_PER_DAY) return progress;

  if (!progress) {
    const assignedQuestions = pickDailyQuestions(questions, new Set(), today);
    return {
      batches: [{ date: today, questions: assignedQuestions }],
      lastAssignedDate: today,
      lastCompletedDate: null,
      lastFreezeUsedDate: null,
      currentStreak: 0,
      bestStreak: 0,
      freezesAvailable: MAX_STREAK_FREEZES,
      rewardedRecoverySessionIds: [],
    };
  }

  const repaired = replaceUnavailableQuestions(progress, questions);
  if (repaired.lastAssignedDate >= today) return repaired;

  let next = repaired;
  while (next.lastAssignedDate < today) {
    const previousDate = next.lastAssignedDate;
    let currentStreak = next.currentStreak;
    let freezesAvailable = next.freezesAvailable;
    let lastFreezeUsedDate = next.lastFreezeUsedDate;

    if (next.lastCompletedDate !== previousDate && lastFreezeUsedDate !== previousDate) {
      if (freezesAvailable > 0) {
        freezesAvailable -= 1;
        lastFreezeUsedDate = previousDate;
      } else {
        currentStreak = 0;
        lastFreezeUsedDate = null;
      }
    }

    const date = addDays(previousDate, 1);
    const assignedIds = new Set(
      next.batches.flatMap((batch) => batch.questions.map((question) => question.questionId))
    );
    const assignedQuestions = pickDailyQuestions(questions, assignedIds, date);
    next = {
      ...next,
      batches: [...next.batches, { date, questions: assignedQuestions }],
      lastAssignedDate: date,
      currentStreak,
      freezesAvailable,
      lastFreezeUsedDate,
    };
  }

  return next;
}

export function completeDailyQuiz(
  progress: DailyQuizProgress,
  today = getLocalDateKey()
): DailyQuizProgress {
  if (progress.lastCompletedDate === today) return progress;

  const yesterday = addDays(today, -1);
  const continuesStreak =
    progress.lastCompletedDate === yesterday || progress.lastFreezeUsedDate === yesterday;
  const currentStreak = continuesStreak ? progress.currentStreak + 1 : 1;

  return {
    ...progress,
    lastCompletedDate: today,
    currentStreak,
    bestStreak: Math.max(progress.bestStreak, currentStreak),
  };
}

export function restoreStreakFreeze(
  progress: DailyQuizProgress,
  sessionId: string
): { progress: DailyQuizProgress; restored: boolean } {
  if (
    progress.freezesAvailable >= MAX_STREAK_FREEZES ||
    progress.rewardedRecoverySessionIds.includes(sessionId)
  ) {
    return { progress, restored: false };
  }

  return {
    progress: {
      ...progress,
      freezesAvailable: progress.freezesAvailable + 1,
      rewardedRecoverySessionIds: [
        ...progress.rewardedRecoverySessionIds.slice(-49),
        sessionId,
      ],
    },
    restored: true,
  };
}
