import type { GeneratedQuiz, QuizQuestion, SubjectId, WrongNoteEntry } from '../types/quiz';

const WRONG_NOTES_KEY = 'danwonssok_5th_wrong_notes_v1';
const RECENT_QUIZZES_KEY = 'danwonssok_5th_recent_quizzes_v1';

export function loadWrongNotes(): WrongNoteEntry[] {
  try {
    const raw = localStorage.getItem(WRONG_NOTES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveWrongNotes(notes: WrongNoteEntry[]): void {
  try {
    localStorage.setItem(WRONG_NOTES_KEY, JSON.stringify(notes));
  } catch {
    // ignore storage quota errors
  }
}

export function upsertWrongNote(
  existing: WrongNoteEntry[],
  params: {
    subject: SubjectId;
    subjectLabel: string;
    unitTitle: string;
    question: QuizQuestion;
    userWrongAnswer: string;
  }
): WrongNoteEntry[] {
  const now = new Date().toISOString();
  const normalizedPrompt = params.question.question.trim();

  const matchIdx = existing.findIndex(
    (item) =>
      item.subject === params.subject &&
      item.unitTitle === params.unitTitle &&
      item.question.question.trim() === normalizedPrompt
  );

  if (matchIdx >= 0) {
    const updated = [...existing];
    const current = updated[matchIdx];
    updated[matchIdx] = {
      ...current,
      question: params.question,
      userWrongAnswer: params.userWrongAnswer || current.userWrongAnswer,
      lastReviewedAt: now,
      wrongCount: current.wrongCount + 1,
      resolved: false,
    };
    saveWrongNotes(updated);
    return updated;
  }

  const newEntry: WrongNoteEntry = {
    id: `wn-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    subject: params.subject,
    subjectLabel: params.subjectLabel,
    unitTitle: params.unitTitle,
    conceptTag: params.question.conceptTag,
    difficulty: params.question.difficulty,
    question: params.question,
    userWrongAnswer: params.userWrongAnswer,
    createdAt: now,
    lastReviewedAt: now,
    wrongCount: 1,
    resolved: false,
    studentMemo: '',
  };

  const next = [newEntry, ...existing];
  saveWrongNotes(next);
  return next;
}

export function loadRecentQuizzes(): GeneratedQuiz[] {
  try {
    const raw = localStorage.getItem(RECENT_QUIZZES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveRecentQuiz(quiz: GeneratedQuiz): GeneratedQuiz[] {
  const existing = loadRecentQuizzes().filter((q) => q.id !== quiz.id);
  const next = [quiz, ...existing].slice(0, 8);
  try {
    localStorage.setItem(RECENT_QUIZZES_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
  return next;
}

export function normalizeAnswerText(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '')
    .replace(/[.,!?'"`]/g, '');
}

export function isShortAnswerCorrect(userInput: string, question: QuizQuestion): boolean {
  const normalizedInput = normalizeAnswerText(userInput);
  if (!normalizedInput) return false;

  const candidates = [
    question.correctAnswerText,
    ...(question.acceptedAnswers ?? []),
  ].filter(Boolean);

  return candidates.some((candidate) => normalizeAnswerText(candidate) === normalizedInput);
}

export function formatKoreanDate(isoString: string): string {
  try {
    const d = new Date(isoString);
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${d.getFullYear()}.${month}.${day}`;
  } catch {
    return '';
  }
}
