/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useMemo, useState } from 'react';
import { ConceptsReferenceView } from './components/ConceptsReferenceView';
import { QuizRunnerView } from './components/QuizRunnerView';
import { QuizSetupView } from './components/QuizSetupView';
import { QuizSummaryView } from './components/QuizSummaryView';
import { TopBar, type AppView } from './components/TopBar';
import { WrongNoteView } from './components/WrongNoteView';
import type {
  AnswerRecord,
  GeneratedQuiz,
  QuizQuestion,
  SubjectId,
  WrongNoteEntry,
} from './types/quiz';
import {
  loadRecentQuizzes,
  loadWrongNotes,
  saveRecentQuiz,
  saveWrongNotes,
  upsertWrongNote,
} from './utils/storage';

export default function App() {
  const [activeView, setActiveView] = useState<AppView>('setup');
  const [wrongNotes, setWrongNotes] = useState<WrongNoteEntry[]>(() => loadWrongNotes());
  const [recentQuizzes, setRecentQuizzes] = useState<GeneratedQuiz[]>(() =>
    loadRecentQuizzes()
  );

  // Active quiz session state
  const [activeQuiz, setActiveQuiz] = useState<GeneratedQuiz | null>(null);
  const [quizSessionKey, setQuizSessionKey] = useState(0);
  const [isWrongNotePractice, setIsWrongNotePractice] = useState(false);
  const [completedRecords, setCompletedRecords] = useState<AnswerRecord[] | null>(null);

  // Optional prefill when jumping from Concepts view
  const [prefillSubject, setPrefillSubject] = useState<SubjectId | undefined>(undefined);
  const [prefillUnitTitle, setPrefillUnitTitle] = useState<string | undefined>(undefined);

  const unresolvedCount = useMemo(
    () => wrongNotes.filter((n) => !n.resolved).length,
    [wrongNotes]
  );

  function handleNavigate(view: AppView) {
    setActiveQuiz(null);
    setCompletedRecords(null);
    setIsWrongNotePractice(false);
    setActiveView(view);
  }

  function handleStartNewQuizFromTop() {
    setActiveQuiz(null);
    setCompletedRecords(null);
    setIsWrongNotePractice(false);
    setActiveView('setup');
  }

  function handleQuizGenerated(quiz: GeneratedQuiz) {
    setRecentQuizzes(saveRecentQuiz(quiz));
    setActiveQuiz(quiz);
    setCompletedRecords(null);
    setIsWrongNotePractice(false);
    setQuizSessionKey((k) => k + 1);
  }

  function handleResumeQuiz(quiz: GeneratedQuiz) {
    setActiveQuiz(quiz);
    setCompletedRecords(null);
    setIsWrongNotePractice(false);
    setQuizSessionKey((k) => k + 1);
  }

  function handleAutoSaveWrongNote(question: QuizQuestion, userWrongAnswer: string) {
    if (!activeQuiz) return;
    setWrongNotes((prev) =>
      upsertWrongNote(prev, {
        subject: activeQuiz.subject,
        subjectLabel: activeQuiz.subjectLabel,
        unitTitle: activeQuiz.unitTitle,
        question,
        userWrongAnswer,
      })
    );
  }

  function handleCompleteQuiz(records: AnswerRecord[]) {
    setCompletedRecords(records);

    // If practicing from wrong-note review mode, mark correctly solved items as resolved
    if (isWrongNotePractice && activeQuiz) {
      const correctPrompts = new Set(
        activeQuiz.questions
          .filter((q) => records.find((r) => r.questionId === q.id)?.isCorrect)
          .map((q) => q.question.trim())
      );

      if (correctPrompts.size > 0) {
        setWrongNotes((prev) => {
          const updated = prev.map((entry) =>
            correctPrompts.has(entry.question.question.trim())
              ? {
                  ...entry,
                  resolved: true,
                  lastReviewedAt: new Date().toISOString(),
                }
              : entry
          );
          saveWrongNotes(updated);
          return updated;
        });
      }
    }
  }

  function handleRetryWrongOnly(wrongQuestions: QuizQuestion[]) {
    if (!activeQuiz || wrongQuestions.length === 0) return;
    const retryQuiz: GeneratedQuiz = {
      ...activeQuiz,
      id: `retry-${Date.now()}`,
      quizTitle: `${activeQuiz.unitTitle} · 틀린 문제 다시 풀기`,
      questions: wrongQuestions,
    };
    setActiveQuiz(retryQuiz);
    setCompletedRecords(null);
    setIsWrongNotePractice(true);
    setQuizSessionKey((k) => k + 1);
  }

  function handleStartWrongNotePractice(entries: WrongNoteEntry[]) {
    if (entries.length === 0) return;
    const first = entries[0];
    const practiceQuiz: GeneratedQuiz = {
      id: `wn-practice-${Date.now()}`,
      subject: first.subject,
      subjectLabel: entries.length === 1 ? first.subjectLabel : '오답 모음',
      semester: '복습',
      unitTitle:
        entries.length === 1
          ? first.unitTitle
          : `오답 노트 집중 복습 (${entries.length}문제)`,
      quizTitle: `5학년 오답 노트 집중 복습 (${entries.length}문제)`,
      difficulty: '단원 마무리',
      createdAt: new Date().toISOString(),
      coreConcepts: [],
      questions: entries.map((e) => e.question),
    };
    setActiveQuiz(practiceQuiz);
    setCompletedRecords(null);
    setIsWrongNotePractice(true);
    setQuizSessionKey((k) => k + 1);
  }

  function handleToggleResolved(id: string) {
    setWrongNotes((prev) => {
      const updated = prev.map((n) =>
        n.id === id
          ? { ...n, resolved: !n.resolved, lastReviewedAt: new Date().toISOString() }
          : n
      );
      saveWrongNotes(updated);
      return updated;
    });
  }

  function handleUpdateMemo(id: string, memo: string) {
    setWrongNotes((prev) => {
      const updated = prev.map((n) => (n.id === id ? { ...n, studentMemo: memo } : n));
      saveWrongNotes(updated);
      return updated;
    });
  }

  function handleDeleteNote(id: string) {
    setWrongNotes((prev) => {
      const updated = prev.filter((n) => n.id !== id);
      saveWrongNotes(updated);
      return updated;
    });
  }

  function handleQuickStartUnit(subject: SubjectId, unitTitle: string) {
    setPrefillSubject(subject);
    setPrefillUnitTitle(unitTitle);
    setActiveQuiz(null);
    setCompletedRecords(null);
    setActiveView('setup');
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <TopBar
        activeView={activeView}
        isInQuizSession={Boolean(activeQuiz)}
        wrongNotesUnresolvedCount={unresolvedCount}
        onNavigate={handleNavigate}
        onStartNewQuiz={handleStartNewQuizFromTop}
      />

      {activeQuiz && completedRecords ? (
        <QuizSummaryView
          quiz={activeQuiz}
          records={completedRecords}
          onRetryWrongOnly={handleRetryWrongOnly}
          onOpenWrongNotes={() => handleNavigate('wrong-notes')}
          onCreateNewQuiz={() => handleNavigate('setup')}
        />
      ) : activeQuiz ? (
        <QuizRunnerView
          key={quizSessionKey}
          quiz={activeQuiz}
          isWrongNotePractice={isWrongNotePractice}
          onAutoSaveWrongNote={handleAutoSaveWrongNote}
          onCompleteQuiz={handleCompleteQuiz}
          onExitQuiz={() => {
            setActiveQuiz(null);
            setCompletedRecords(null);
          }}
        />
      ) : activeView === 'wrong-notes' ? (
        <WrongNoteView
          wrongNotes={wrongNotes}
          onToggleResolved={handleToggleResolved}
          onUpdateMemo={handleUpdateMemo}
          onDeleteNote={handleDeleteNote}
          onStartWrongNotePractice={handleStartWrongNotePractice}
          onGoToSetup={() => handleNavigate('setup')}
        />
      ) : activeView === 'concepts' ? (
        <ConceptsReferenceView
          recentQuizzes={recentQuizzes}
          onQuickStartUnit={handleQuickStartUnit}
        />
      ) : (
        <QuizSetupView
          key={`${prefillSubject ?? 'default'}-${prefillUnitTitle ?? 'default'}`}
          recentQuizzes={recentQuizzes}
          wrongNotesCount={unresolvedCount}
          initialSubject={prefillSubject}
          initialUnitTitle={prefillUnitTitle}
          onQuizGenerated={handleQuizGenerated}
          onResumeQuiz={handleResumeQuiz}
          onOpenWrongNotes={() => handleNavigate('wrong-notes')}
        />
      )}
    </div>
  );
}
