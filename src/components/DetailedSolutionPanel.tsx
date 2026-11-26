import React, { useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  ChevronRight,
  HelpCircle,
  Loader2,
  Send,
} from 'lucide-react';
import type { ClarifyResponse, QuizQuestion } from '../types/quiz';

interface DetailedSolutionPanelProps {
  subjectLabel: string;
  unitTitle: string;
  question: QuizQuestion;
  userWrongAnswer?: string;
}

const QUICK_CLARIFY_PROMPTS = [
  '더 쉬운 예시로 설명해 주세요',
  '왜 이 방법으로 풀어야 하나요?',
  '다른 보기는 왜 정답이 아닌가요?',
];

export const DetailedSolutionPanel: React.FC<DetailedSolutionPanelProps> = ({
  subjectLabel,
  unitTitle,
  question,
  userWrongAnswer,
}) => {
  const steps = question.solution?.steps ?? [];
  const [stepMode, setStepMode] = useState<'all' | 'step'>('all');
  const [revealedCount, setRevealedCount] = useState<number>(1);
  const [followUpInput, setFollowUpInput] = useState('');
  const [isClarifying, setIsClarifying] = useState(false);
  const [clarifyError, setClarifyError] = useState<string | null>(null);
  const [clarifyResult, setClarifyResult] = useState<ClarifyResponse | null>(null);

  const visibleSteps = stepMode === 'all' ? steps : steps.slice(0, revealedCount);

  async function handleAskClarify(promptText: string) {
    const trimmed = promptText.trim();
    if (!trimmed || isClarifying) return;

    setIsClarifying(true);
    setClarifyError(null);
    try {
      const res = await fetch('/api/quiz/clarify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subjectLabel,
          unitTitle,
          question,
          userWrongAnswer,
          followUpPrompt: trimmed,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || '추가 설명을 가져오지 못했습니다.');
      }
      setClarifyResult(data as ClarifyResponse);
      setFollowUpInput('');
    } catch (err) {
      setClarifyError(err instanceof Error ? err.message : '오류가 발생했습니다.');
    } finally {
      setIsClarifying(false);
    }
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div>
          <h3 className="text-base font-semibold text-slate-900">단계별 상세 풀이</h3>
          <p className="mt-1 text-sm text-slate-600">{question.solution.summary}</p>
        </div>

        {steps.length > 1 && (
          <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setStepMode('all')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                stepMode === 'all'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              전체 풀이
            </button>
            <button
              type="button"
              onClick={() => {
                setStepMode('step');
                setRevealedCount(1);
              }}
              className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                stepMode === 'step'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              한 단계씩 보기
            </button>
          </div>
        )}
      </div>

      {/* Step-by-step walkthrough */}
      <div className="space-y-4">
        {visibleSteps.map((step, idx) => (
          <div key={idx} className="flex gap-3.5">
            <div className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-sky-50 font-mono text-xs font-semibold text-sky-700 tabular-nums border border-sky-200">
              {idx + 1}
            </div>
            <div className="flex-1 space-y-1.5">
              <div className="text-sm font-semibold text-slate-900">{step.stepTitle}</div>
              <p className="text-sm leading-relaxed text-slate-700">{step.explanation}</p>
              {step.formulaOrKey && (
                <div className="mt-2 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 font-mono text-sm text-slate-800 tabular-nums">
                  {step.formulaOrKey}
                </div>
              )}
            </div>
          </div>
        ))}

        {stepMode === 'step' && revealedCount < steps.length && (
          <button
            type="button"
            onClick={() => setRevealedCount((c) => Math.min(c + 1, steps.length))}
            className="inline-flex items-center gap-1.5 rounded-lg border border-sky-200 bg-sky-50 px-4 py-2 text-sm font-medium text-sky-700 transition-colors hover:bg-sky-100 whitespace-nowrap"
          >
            <span>다음 단계 보기 ({revealedCount + 1}/{steps.length})</span>
            <ChevronRight className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Common mistake & key concept tip */}
      <div className="grid gap-4 border-t border-slate-100 pt-5 sm:grid-cols-2">
        <div className="rounded-lg border border-amber-200 bg-amber-50/60 p-4 space-y-1.5">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-800">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>5학년 친구들이 자주 하는 실수</span>
          </div>
          <p className="text-sm leading-relaxed text-slate-700">
            {question.solution.commonMistake}
          </p>
        </div>

        <div className="rounded-lg border border-sky-200 bg-sky-50/60 p-4 space-y-1.5">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-sky-800">
            <BookOpen className="h-4 w-4 shrink-0" />
            <span>핵심 개념 포인트</span>
          </div>
          <p className="text-sm leading-relaxed text-slate-700">
            {question.solution.conceptTip}
          </p>
        </div>
      </div>

      {/* Interactive AI Clarifier */}
      <div className="border-t border-slate-100 pt-5 space-y-3">
        <div className="flex items-center gap-1.5 text-sm font-semibold text-slate-900">
          <HelpCircle className="h-4 w-4 text-sky-600 shrink-0" />
          <span>이 풀이가 아직 헷갈리나요? 더 쉽게 물어보세요</span>
        </div>

        <div className="flex flex-wrap gap-2">
          {QUICK_CLARIFY_PROMPTS.map((qText) => (
            <button
              key={qText}
              type="button"
              disabled={isClarifying}
              onClick={() => handleAskClarify(qText)}
              className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-sky-300 hover:bg-sky-50 hover:text-sky-800 disabled:opacity-50 whitespace-nowrap"
            >
              {qText}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleAskClarify(followUpInput);
          }}
          className="flex gap-2"
        >
          <input
            type="text"
            value={followUpInput}
            onChange={(e) => setFollowUpInput(e.target.value)}
            placeholder="예: 왜 분모를 같게 만들어야 하나요?"
            className="flex-1 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
          />
          <button
            type="submit"
            disabled={isClarifying || !followUpInput.trim()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-slate-800 disabled:opacity-40 whitespace-nowrap shrink-0"
          >
            {isClarifying ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>설명 작성 중</span>
              </>
            ) : (
              <>
                <Send className="h-4 w-4" />
                <span>질문하기</span>
              </>
            )}
          </button>
        </form>

        {clarifyError && (
          <p className="text-xs font-medium text-red-600">{clarifyError}</p>
        )}

        {clarifyResult && (
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-3">
            <div>
              <div className="text-xs font-semibold text-sky-700">선생님의 쉬운 보충 설명</div>
              <p className="mt-1 text-sm leading-relaxed text-slate-800">
                {clarifyResult.simpleExplanation}
              </p>
            </div>
            <div className="border-t border-slate-200 pt-2.5">
              <div className="text-xs font-semibold text-slate-700">쉬운 예시로 살펴보기</div>
              <p className="mt-1 text-sm leading-relaxed text-slate-700">
                {clarifyResult.example}
              </p>
            </div>
            <div className="border-t border-slate-200 pt-2.5">
              <div className="text-xs font-semibold text-emerald-700">기억할 체크 포인트</div>
              <p className="mt-1 text-sm font-medium text-slate-800">
                {clarifyResult.checkPoint}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
