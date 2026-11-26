import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookmarkPlus,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Lightbulb,
  XCircle,
} from 'lucide-react';
import type { AnswerRecord, GeneratedQuiz, QuizQuestion } from '../types/quiz';
import { isShortAnswerCorrect } from '../utils/storage';
import { DetailedSolutionPanel } from './DetailedSolutionPanel';

interface QuizRunnerViewProps {
  quiz: GeneratedQuiz;
  isWrongNotePractice?: boolean;
  onAutoSaveWrongNote: (question: QuizQuestion, userWrongAnswer: string) => void;
  onCompleteQuiz: (records: AnswerRecord[]) => void;
  onExitQuiz: () => void;
}

const CHOICE_LABELS = ['1', '2', '3', '4'];

export const QuizRunnerView: React.FC<QuizRunnerViewProps> = ({
  quiz,
  isWrongNotePractice = false,
  onAutoSaveWrongNote,
  onCompleteQuiz,
  onExitQuiz,
}) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [records, setRecords] = useState<Record<string, AnswerRecord>>({});
  const [selectedChoiceIdx, setSelectedChoiceIdx] = useState<number | null>(null);
  const [shortAnswerInput, setShortAnswerInput] = useState('');
  const [showHint, setShowHint] = useState(false);
  const [showCoreConcepts, setShowCoreConcepts] = useState(false);
  const [bookmarkedIds, setBookmarkedIds] = useState<Record<string, boolean>>({});

  const currentQuestion = quiz.questions[currentIndex];
  const existingRecord = currentQuestion ? records[currentQuestion.id] : undefined;
  const totalCount = quiz.questions.length;
  const answeredCount = Object.keys(records).length;
  const progressPercent = totalCount > 0 ? Math.round(((currentIndex + 1) / totalCount) * 100) : 0;

  if (!currentQuestion) {
    return null;
  }

  function handleSubmitAnswer() {
    if (existingRecord) return;

    let isCorrect = false;
    let userAnswerText = '';
    let userChoiceIndex: number | undefined;

    if (currentQuestion.type === 'multiple_choice') {
      if (selectedChoiceIdx === null) return;
      userChoiceIndex = selectedChoiceIdx;
      userAnswerText = currentQuestion.choices?.[selectedChoiceIdx] ?? '';
      isCorrect = selectedChoiceIdx === currentQuestion.correctChoiceIndex;
    } else {
      if (!shortAnswerInput.trim()) return;
      userAnswerText = shortAnswerInput.trim();
      isCorrect = isShortAnswerCorrect(userAnswerText, currentQuestion);
    }

    const record: AnswerRecord = {
      questionId: currentQuestion.id,
      userAnswerText,
      userChoiceIndex,
      isCorrect,
      answeredAt: new Date().toISOString(),
    };

    setRecords((prev) => ({
      ...prev,
      [currentQuestion.id]: record,
    }));

    if (!isCorrect) {
      onAutoSaveWrongNote(currentQuestion, userAnswerText);
    }
  }

  function handleGoToQuestion(nextIdx: number) {
    const nextQ = quiz.questions[nextIdx];
    setCurrentIndex(nextIdx);
    setShowHint(false);
    if (nextQ && records[nextQ.id]) {
      setSelectedChoiceIdx(records[nextQ.id].userChoiceIndex ?? null);
      setShortAnswerInput(records[nextQ.id].userAnswerText ?? '');
    } else {
      setSelectedChoiceIdx(null);
      setShortAnswerInput('');
    }
  }

  function handleNextOrFinish() {
    if (currentIndex < totalCount - 1) {
      handleGoToQuestion(currentIndex + 1);
    } else {
      const orderedRecords = quiz.questions
        .map((q) => records[q.id])
        .filter((r): r is AnswerRecord => Boolean(r));
      onCompleteQuiz(orderedRecords);
    }
  }

  function handleManualBookmark() {
    if (!existingRecord) return;
    onAutoSaveWrongNote(currentQuestion, existingRecord.userAnswerText);
    setBookmarkedIds((prev) => ({ ...prev, [currentQuestion.id]: true }));
  }

  const canSubmit =
    !existingRecord &&
    (currentQuestion.type === 'multiple_choice'
      ? selectedChoiceIdx !== null
      : shortAnswerInput.trim().length > 0);

  return (
    <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8 space-y-6">
      {/* Top Quiz Header & Progress */}
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <button
              type="button"
              onClick={onExitQuiz}
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-900"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>나가기</span>
            </button>
            <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">
              {quiz.quizTitle}
            </h1>
            <div className="text-xs text-slate-500 tabular-nums">
              {quiz.subjectLabel} · {quiz.unitTitle} · {quiz.difficulty} ·{' '}
              {isWrongNotePractice ? '오답 집중 복습' : `${totalCount}문항`}
            </div>
          </div>

          <div className="flex items-center gap-3">
            {quiz.coreConcepts.length > 0 && (
              <button
                type="button"
                onClick={() => setShowCoreConcepts((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
              >
                <BookOpen className="h-4 w-4 text-sky-600" />
                <span>핵심 개념 정리</span>
                {showCoreConcepts ? (
                  <ChevronUp className="h-3.5 w-3.5" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5" />
                )}
              </button>
            )}

            <div className="text-right tabular-nums">
              <div className="text-xs text-slate-500">진행률</div>
              <div className="font-mono text-sm font-semibold text-slate-900">
                {currentIndex + 1} / {totalCount}
              </div>
            </div>
          </div>
        </div>

        {/* Progress bar */}
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
          <div
            className="h-full bg-sky-600 transition-transform duration-300 origin-left"
            style={{ transform: `scaleX(${progressPercent / 100})` }}
          />
        </div>

        {/* Question Stepper Pills (Interactive buttons) */}
        <div className="flex flex-wrap items-center gap-1.5">
          {quiz.questions.map((q, idx) => {
            const rec = records[q.id];
            const isCurrent = idx === currentIndex;
            let btnClass = 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50';
            if (isCurrent) {
              btnClass = 'border-sky-600 bg-sky-600 text-white';
            } else if (rec?.isCorrect) {
              btnClass = 'border-emerald-300 bg-emerald-50 text-emerald-800';
            } else if (rec && !rec.isCorrect) {
              btnClass = 'border-red-300 bg-red-50 text-red-800';
            }
            return (
              <button
                key={q.id}
                type="button"
                onClick={() => handleGoToQuestion(idx)}
                className={`h-8 min-w-8 rounded-md border px-2 font-mono text-xs font-semibold tabular-nums transition-colors ${btnClass}`}
              >
                {idx + 1}
              </button>
            );
          })}
          <span className="ml-2 text-xs text-slate-500 tabular-nums">
            풀이 완료 {answeredCount}/{totalCount}
          </span>
        </div>
      </div>

      {/* Collapsible Core Concepts Preview */}
      {showCoreConcepts && quiz.coreConcepts.length > 0 && (
        <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="text-sm font-semibold text-slate-900">
              {quiz.unitTitle} 핵심 개념 한눈에 보기
            </h2>
            <button
              type="button"
              onClick={() => setShowCoreConcepts(false)}
              className="text-xs font-medium text-slate-500 hover:text-slate-800"
            >
              접기
            </button>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {quiz.coreConcepts.map((concept, idx) => (
              <div key={idx} className="space-y-1.5">
                <div className="text-sm font-semibold text-slate-900">
                  0{idx + 1}. {concept.title}
                </div>
                <p className="text-sm leading-relaxed text-slate-600">{concept.summary}</p>
                <div className="font-mono text-xs text-sky-700 bg-sky-50/70 rounded px-2.5 py-1.5 inline-block">
                  {concept.keyPoint}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Two-Zone Active Quiz Stage */}
      <div className="grid gap-6 lg:grid-cols-12 items-start">
        {/* Left/Top Stage: Problem & Answer Controls */}
        <section
          className={`rounded-xl border border-slate-200 bg-white p-5 sm:p-7 space-y-6 ${
            existingRecord ? 'lg:col-span-6' : 'lg:col-span-8 lg:col-start-3'
          }`}
        >
          {/* Question metadata (unboxed text) */}
          <div className="flex items-center justify-between gap-4 border-b border-slate-100 pb-3 text-xs text-slate-500">
            <span className="tabular-nums">
              문제 {currentIndex + 1} · {currentQuestion.conceptTag} · 난이도{' '}
              {currentQuestion.difficulty} ·{' '}
              {currentQuestion.type === 'multiple_choice' ? '객관식' : '단답형'}
            </span>
            {!existingRecord && (
              <button
                type="button"
                onClick={() => setShowHint((v) => !v)}
                className="inline-flex items-center gap-1 font-medium text-amber-700 hover:text-amber-800 whitespace-nowrap shrink-0"
              >
                <Lightbulb className="h-3.5 w-3.5" />
                <span>{showHint ? '힌트 숨기기' : '힌트 보기'}</span>
              </button>
            )}
          </div>

          {/* Question Text */}
          <h2 className="text-lg font-semibold leading-relaxed text-slate-900 sm:text-xl whitespace-pre-line">
            {currentQuestion.question}
          </h2>

          {showHint && !existingRecord && (
            <div className="rounded-lg border border-amber-200 bg-amber-50/70 px-4 py-3 text-sm text-amber-900">
              <span className="font-semibold">힌트: </span>
              {currentQuestion.hint}
            </div>
          )}

          {/* Answer Input Area */}
          {currentQuestion.type === 'multiple_choice' && currentQuestion.choices ? (
            <div className="space-y-2.5">
              {currentQuestion.choices.map((choice, idx) => {
                const isSelected = existingRecord
                  ? existingRecord.userChoiceIndex === idx
                  : selectedChoiceIdx === idx;
                const isCorrectChoice = currentQuestion.correctChoiceIndex === idx;

                let cardStyle =
                  'border-slate-200 bg-white text-slate-800 hover:border-slate-300 hover:bg-slate-50';
                if (existingRecord) {
                  if (isCorrectChoice) {
                    cardStyle = 'border-emerald-500 bg-emerald-50 text-emerald-950';
                  } else if (isSelected && !isCorrectChoice) {
                    cardStyle = 'border-red-400 bg-red-50 text-red-950';
                  } else {
                    cardStyle = 'border-slate-200 bg-slate-50/60 text-slate-500';
                  }
                } else if (isSelected) {
                  cardStyle = 'border-sky-600 bg-sky-50 text-sky-950';
                }

                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={Boolean(existingRecord)}
                    onClick={() => setSelectedChoiceIdx(idx)}
                    className={`flex w-full items-center gap-3.5 rounded-lg border px-4 py-3 text-left transition-colors ${cardStyle}`}
                  >
                    <span
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md font-mono text-xs font-semibold tabular-nums border ${
                        existingRecord && isCorrectChoice
                          ? 'border-emerald-500 bg-emerald-600 text-white'
                          : existingRecord && isSelected && !isCorrectChoice
                          ? 'border-red-500 bg-red-600 text-white'
                          : isSelected
                          ? 'border-sky-600 bg-sky-600 text-white'
                          : 'border-slate-200 bg-slate-50 text-slate-700'
                      }`}
                    >
                      {CHOICE_LABELS[idx] ?? idx + 1}
                    </span>
                    <span className="flex-1 text-sm sm:text-base font-medium leading-snug">
                      {choice}
                    </span>
                    {existingRecord && isCorrectChoice && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 shrink-0">
                        <Check className="h-4 w-4" />
                        <span>정답</span>
                      </span>
                    )}
                    {existingRecord && isSelected && !isCorrectChoice && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-700 shrink-0">
                        <XCircle className="h-4 w-4" />
                        <span>내 선택</span>
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="space-y-2">
              <label className="block text-xs font-medium text-slate-600">
                정답을 입력해 주세요
              </label>
              <input
                type="text"
                disabled={Boolean(existingRecord)}
                value={existingRecord ? existingRecord.userAnswerText : shortAnswerInput}
                onChange={(e) => setShortAnswerInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && canSubmit) {
                    handleSubmitAnswer();
                  }
                }}
                placeholder="답을 입력하고 확인을 누르세요"
                className="w-full rounded-lg border border-slate-200 bg-white px-4 py-3 text-base text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20 disabled:bg-slate-50"
              />
              {existingRecord && !existingRecord.isCorrect && (
                <div className="pt-1 text-sm text-emerald-700 font-semibold">
                  모범 정답: <span className="font-mono">{currentQuestion.correctAnswerText}</span>
                </div>
              )}
            </div>
          )}

          {/* Dual-coded Feedback Banner after Answering */}
          {existingRecord && (
            <div
              className={`flex flex-wrap items-center justify-between gap-3 rounded-lg border px-4 py-3 ${
                existingRecord.isCorrect
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                  : 'border-red-200 bg-red-50 text-red-900'
              }`}
            >
              <div className="flex items-center gap-2 text-sm font-semibold">
                {existingRecord.isCorrect ? (
                  <>
                    <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
                    <span>정답입니다! 핵심 개념을 잘 이해했어요.</span>
                  </>
                ) : (
                  <>
                    <XCircle className="h-5 w-5 text-red-600 shrink-0" />
                    <span>오답입니다 · 오답 노트에 자동 저장되었어요.</span>
                  </>
                )}
              </div>

              {existingRecord.isCorrect && (
                <button
                  type="button"
                  disabled={bookmarkedIds[currentQuestion.id]}
                  onClick={handleManualBookmark}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-800 hover:underline disabled:opacity-60 whitespace-nowrap"
                >
                  <BookmarkPlus className="h-3.5 w-3.5" />
                  <span>
                    {bookmarkedIds[currentQuestion.id]
                      ? '오답 노트에 추가됨'
                      : '복습용으로 오답 노트에 담기'}
                  </span>
                </button>
              )}
            </div>
          )}

          {/* Primary Action Row */}
          <div className="flex items-center justify-between gap-3 border-t border-slate-100 pt-4">
            <button
              type="button"
              disabled={currentIndex === 0}
              onClick={() => handleGoToQuestion(currentIndex - 1)}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 whitespace-nowrap"
            >
              이전 문제
            </button>

            {!existingRecord ? (
              <button
                type="button"
                disabled={!canSubmit}
                onClick={handleSubmitAnswer}
                className="rounded-lg bg-sky-600 px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-sky-700 disabled:opacity-40 whitespace-nowrap"
              >
                정답 확인 및 풀이 보기
              </button>
            ) : (
              <button
                type="button"
                onClick={handleNextOrFinish}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-slate-800 whitespace-nowrap"
              >
                <span>
                  {currentIndex < totalCount - 1
                    ? '다음 문제 풀기'
                    : '단원 마무리 결과 보기'}
                </span>
                <ArrowRight className="h-4 w-4" />
              </button>
            )}
          </div>
        </section>

        {/* Right Stage: Detailed Step-by-Step Solution (revealed immediately upon answering) */}
        {existingRecord && (
          <section className="lg:col-span-6">
            <DetailedSolutionPanel
              key={currentQuestion.id}
              subjectLabel={quiz.subjectLabel}
              unitTitle={quiz.unitTitle}
              question={currentQuestion}
              userWrongAnswer={
                existingRecord.isCorrect ? undefined : existingRecord.userAnswerText
              }
            />
          </section>
        )}
      </div>
    </main>
  );
};
