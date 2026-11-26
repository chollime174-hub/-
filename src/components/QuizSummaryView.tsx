import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import type { AnswerRecord, GeneratedQuiz, QuizQuestion } from '../types/quiz';
import { DetailedSolutionPanel } from './DetailedSolutionPanel';

interface QuizSummaryViewProps {
  quiz: GeneratedQuiz;
  records: AnswerRecord[];
  onRetryWrongOnly: (wrongQuestions: QuizQuestion[]) => void;
  onOpenWrongNotes: () => void;
  onCreateNewQuiz: () => void;
}

export const QuizSummaryView: React.FC<QuizSummaryViewProps> = ({
  quiz,
  records,
  onRetryWrongOnly,
  onOpenWrongNotes,
  onCreateNewQuiz,
}) => {
  const [expandedQuestionId, setExpandedQuestionId] = useState<string | null>(null);

  const recordMap = useMemo(() => {
    const map: Record<string, AnswerRecord> = {};
    for (const r of records) {
      map[r.questionId] = r;
    }
    return map;
  }, [records]);

  const totalCount = quiz.questions.length;
  const correctCount = records.filter((r) => r.isCorrect).length;
  const scorePercent = totalCount > 0 ? Math.round((correctCount / totalCount) * 100) : 0;

  const wrongQuestions = useMemo(() => {
    return quiz.questions.filter((q) => {
      const rec = recordMap[q.id];
      return rec && !rec.isCorrect;
    });
  }, [quiz.questions, recordMap]);

  const conceptStats = useMemo(() => {
    const map = new Map<string, { total: number; correct: number }>();
    for (const q of quiz.questions) {
      const rec = recordMap[q.id];
      const tag = q.conceptTag || '핵심 개념';
      const prev = map.get(tag) ?? { total: 0, correct: 0 };
      map.set(tag, {
        total: prev.total + 1,
        correct: prev.correct + (rec?.isCorrect ? 1 : 0),
      });
    }
    return Array.from(map.entries()).map(([concept, stat]) => ({
      concept,
      ...stat,
      percent: Math.round((stat.correct / stat.total) * 100),
    }));
  }, [quiz.questions, recordMap]);

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10 space-y-8">
      {/* Result Hero Card */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8 space-y-6">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-2">
            <div className="text-xs font-medium text-slate-500">
              {quiz.subjectLabel} · {quiz.unitTitle} · 단원 마무리 결과
            </div>
            <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
              {scorePercent >= 80
                ? '단원 핵심 개념을 훌륭하게 정리했어요'
                : scorePercent >= 50
                ? '조금 헷갈린 개념만 오답 노트로 복습하면 완벽해요'
                : '틀린 문제의 단계별 풀이를 보며 개념을 다시 다져봐요'}
            </h1>
            <p className="text-sm text-slate-600">
              {wrongQuestions.length > 0
                ? `틀린 ${wrongQuestions.length}문제는 오답 노트에 자동으로 저장되었습니다.`
                : '모든 문제를 맞혀서 오답 노트에 추가된 문제가 없습니다.'}
            </p>
          </div>

          <div className="flex items-baseline gap-3 rounded-xl border border-slate-200 bg-slate-50 px-6 py-4 shrink-0 tabular-nums">
            <span className="font-mono text-4xl font-bold text-sky-700">{scorePercent}</span>
            <span className="text-sm font-semibold text-slate-600">
              점 ({correctCount}/{totalCount})
            </span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-3 border-t border-slate-100 pt-5">
          {wrongQuestions.length > 0 && (
            <button
              type="button"
              onClick={() => onRetryWrongOnly(wrongQuestions)}
              className="inline-flex items-center gap-2 rounded-lg bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-sky-700 whitespace-nowrap"
            >
              <RotateCcw className="h-4 w-4" />
              <span>틀린 문제 {wrongQuestions.length}개만 다시 풀기</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenWrongNotes}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50 whitespace-nowrap"
          >
            <BookOpen className="h-4 w-4 text-amber-600" />
            <span>오답 노트 열기</span>
          </button>

          <button
            type="button"
            onClick={onCreateNewQuiz}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap"
          >
            <span>새 퀴즈 만들기</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </section>

      {/* Concept Mastery Breakdown */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
        <h2 className="text-base font-semibold text-slate-900">세부 개념별 이해도</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {conceptStats.map((item) => {
            const isMastered = item.percent === 100;
            return (
              <div
                key={item.concept}
                className="rounded-lg border border-slate-200 bg-slate-50/60 p-4 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-slate-900">{item.concept}</span>
                  <span
                    className={`font-mono text-xs font-semibold tabular-nums ${
                      isMastered ? 'text-emerald-700' : 'text-amber-700'
                    }`}
                  >
                    {item.correct}/{item.total} 정답
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                  <div
                    className={`h-full ${isMastered ? 'bg-emerald-600' : 'bg-amber-500'}`}
                    style={{ width: `${item.percent}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Question-by-question review with expandable DetailedSolutionPanel */}
      <section className="space-y-3">
        <h2 className="text-base font-semibold text-slate-900">문항별 정오표 및 상세 풀이</h2>
        <div className="space-y-3">
          {quiz.questions.map((q, idx) => {
            const rec = recordMap[q.id];
            const isCorrect = rec?.isCorrect ?? false;
            const isExpanded = expandedQuestionId === q.id;

            return (
              <div
                key={q.id}
                className="rounded-xl border border-slate-200 bg-white overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() =>
                    setExpandedQuestionId((prev) => (prev === q.id ? null : q.id))
                  }
                  className="flex w-full items-start justify-between gap-4 p-4 sm:p-5 text-left transition-colors hover:bg-slate-50/70"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span
                        className={`inline-flex items-center gap-1 font-semibold ${
                          isCorrect ? 'text-emerald-700' : 'text-red-700'
                        }`}
                      >
                        {isCorrect ? (
                          <CheckCircle2 className="h-4 w-4" />
                        ) : (
                          <XCircle className="h-4 w-4" />
                        )}
                        <span>{isCorrect ? '정답' : '오답 · 자동 저장'}</span>
                      </span>
                      <span className="text-slate-400">·</span>
                      <span className="text-slate-500 tabular-nums">
                        문제 {idx + 1} · {q.conceptTag}
                      </span>
                    </div>
                    <div className="text-sm sm:text-base font-medium text-slate-900">
                      {q.question}
                    </div>
                    {!isCorrect && rec && (
                      <div className="text-xs text-slate-600">
                        내가 쓴 답: <span className="font-semibold text-red-700">{rec.userAnswerText}</span>
                        <span className="mx-2 text-slate-300">|</span>
                        정답: <span className="font-semibold text-emerald-700">{q.correctAnswerText}</span>
                      </div>
                    )}
                  </div>

                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-sky-700 whitespace-nowrap shrink-0 pt-1">
                    <span>{isExpanded ? '풀이 닫기' : '상세 풀이'}</span>
                    {isExpanded ? (
                      <ChevronUp className="h-4 w-4" />
                    ) : (
                      <ChevronDown className="h-4 w-4" />
                    )}
                  </span>
                </button>

                {isExpanded && (
                  <div className="border-t border-slate-100 bg-slate-50/50 p-4 sm:p-5">
                    <DetailedSolutionPanel
                      subjectLabel={quiz.subjectLabel}
                      unitTitle={quiz.unitTitle}
                      question={q}
                      userWrongAnswer={isCorrect ? undefined : rec?.userAnswerText}
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </main>
  );
};
