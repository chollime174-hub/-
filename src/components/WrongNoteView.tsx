import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Check,
  CheckCircle2,
  CopyCheck,
  Loader2,
  Play,
  Printer,
  RotateCcw,
  Search,
  Trash2,
  XCircle,
} from 'lucide-react';
import { SUBJECTS } from '../data/curriculum5th';
import type { QuizQuestion, SubjectId, WrongNoteEntry } from '../types/quiz';
import { formatKoreanDate } from '../utils/storage';
import { DetailedSolutionPanel } from './DetailedSolutionPanel';

interface WrongNoteViewProps {
  wrongNotes: WrongNoteEntry[];
  onToggleResolved: (id: string) => void;
  onUpdateMemo: (id: string, memo: string) => void;
  onDeleteNote: (id: string) => void;
  onStartWrongNotePractice: (entries: WrongNoteEntry[]) => void;
  onGoToSetup: () => void;
}

export const WrongNoteView: React.FC<WrongNoteViewProps> = ({
  wrongNotes,
  onToggleResolved,
  onUpdateMemo,
  onDeleteNote,
  onStartWrongNotePractice,
  onGoToSetup,
}) => {
  const [subjectFilter, setSubjectFilter] = useState<'all' | SubjectId>('all');
  const [statusFilter, setStatusFilter] = useState<'unresolved' | 'resolved' | 'all'>('unresolved');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(wrongNotes[0]?.id ?? null);

  // Twin problem state
  const [twinQuestion, setTwinQuestion] = useState<QuizQuestion | null>(null);
  const [twinLoading, setTwinLoading] = useState(false);
  const [twinError, setTwinError] = useState<string | null>(null);
  const [twinChoiceIdx, setTwinChoiceIdx] = useState<number | null>(null);
  const [twinSubmitted, setTwinSubmitted] = useState(false);

  const filteredNotes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return wrongNotes.filter((note) => {
      if (subjectFilter !== 'all' && note.subject !== subjectFilter) return false;
      if (statusFilter === 'unresolved' && note.resolved) return false;
      if (statusFilter === 'resolved' && !note.resolved) return false;
      if (q) {
        const hay = `${note.unitTitle} ${note.conceptTag} ${note.question.question} ${note.studentMemo}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [wrongNotes, subjectFilter, statusFilter, searchQuery]);

  const activeNote = useMemo(() => {
    return (
      filteredNotes.find((n) => n.id === selectedId) ??
      filteredNotes[0] ??
      null
    );
  }, [filteredNotes, selectedId]);

  const unresolvedNotes = useMemo(
    () => wrongNotes.filter((n) => !n.resolved),
    [wrongNotes]
  );

  function handleSelectNote(noteId: string) {
    setSelectedId(noteId);
    setTwinQuestion(null);
    setTwinError(null);
    setTwinChoiceIdx(null);
    setTwinSubmitted(false);
  }

  async function handleGenerateTwinProblem(note: WrongNoteEntry) {
    setTwinLoading(true);
    setTwinError(null);
    setTwinQuestion(null);
    setTwinChoiceIdx(null);
    setTwinSubmitted(false);

    try {
      const res = await fetch('/api/quiz/twin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subjectLabel: note.subjectLabel,
          unitTitle: note.unitTitle,
          originalQuestion: note.question,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || '쌍둥이 문제를 생성하지 못했습니다.');
      }
      setTwinQuestion(data as QuizQuestion);
    } catch (err) {
      setTwinError(err instanceof Error ? err.message : '오류가 발생했습니다.');
    } finally {
      setTwinLoading(false);
    }
  }

  if (wrongNotes.length === 0) {
    return (
      <main className="mx-auto max-w-4xl px-4 py-16 sm:px-6 text-center space-y-5">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500">
          <BookOpen className="h-6 w-6" />
        </div>
        <div className="space-y-2">
          <h1 className="text-2xl font-bold text-slate-900">아직 오답 노트가 비어 있어요</h1>
          <p className="text-sm text-slate-600 max-w-md mx-auto leading-relaxed">
            5학년 단원 마무리 퀴즈를 풀다 틀린 문제가 생기면 이곳에 자동으로 저장되고, 단계별 상세 풀이와 쌍둥이 문제를 바로 연습할 수 있습니다.
          </p>
        </div>
        <button
          type="button"
          onClick={onGoToSetup}
          className="inline-flex items-center gap-2 rounded-lg bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-sky-700"
        >
          <Play className="h-4 w-4 fill-current" />
          <span>단원 퀴즈 풀러 가기</span>
        </button>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 space-y-6">
      {/* Header & Top Actions */}
      <section className="flex flex-col gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1.5">
          <div className="text-xs font-medium text-slate-500 tabular-nums">
            자동 수집된 오답 {wrongNotes.length}문제 · 복습 필요 {unresolvedNotes.length}문제
          </div>
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
            5학년 나만의 오답 노트
          </h1>
          <p className="text-sm text-slate-600">
            틀린 이유를 단계별 풀이로 확인하고, 비슷한 쌍둥이 문제로 개념을 다시 점검해 보세요.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 no-print">
          {unresolvedNotes.length > 0 && (
            <button
              type="button"
              onClick={() => onStartWrongNotePractice(unresolvedNotes)}
              className="inline-flex items-center gap-2 rounded-lg bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-sky-700 whitespace-nowrap"
            >
              <RotateCcw className="h-4 w-4" />
              <span>복습 필요 {unresolvedNotes.length}문제 다시 풀기</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
          >
            <Printer className="h-4 w-4" />
            <span>인쇄</span>
          </button>
        </div>
      </section>

      {/* Filter Bar */}
      <section className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between no-print">
        <div className="flex flex-wrap items-center gap-2">
          {/* Subject Filter */}
          <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setSubjectFilter('all')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                subjectFilter === 'all'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              전체 과목
            </button>
            {SUBJECTS.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setSubjectFilter(s.id)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                  subjectFilter === s.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>

          {/* Status Filter */}
          <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
            {(
              [
                { id: 'unresolved', label: '복습 필요' },
                { id: 'resolved', label: '해결 완료' },
                { id: 'all', label: '전체' },
              ] as const
            ).map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => setStatusFilter(st.id)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                  statusFilter === st.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {st.label}
              </button>
            ))}
          </div>
        </div>

        {/* Search */}
        <div className="relative w-full md:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="단원, 개념, 문제 검색"
            className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
          />
        </div>
      </section>

      {/* Master-Detail Notebook Workspace */}
      {filteredNotes.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center space-y-2">
          <div className="text-base font-semibold text-slate-900">
            조건에 맞는 오답 노트가 없어요
          </div>
          <p className="text-sm text-slate-500">
            필터를 바꾸거나 전체 보기를 선택해 보세요.
          </p>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12 items-start">
          {/* Left List */}
          <aside className="lg:col-span-4 space-y-2 no-print">
            {filteredNotes.map((note) => {
              const isSelected = activeNote?.id === note.id;
              return (
                <button
                  key={note.id}
                  type="button"
                  onClick={() => handleSelectNote(note.id)}
                  className={`w-full rounded-xl border p-4 text-left transition-colors ${
                    isSelected
                      ? 'border-sky-600 bg-sky-50/70'
                      : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/60'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-slate-500 tabular-nums truncate">
                      {note.subjectLabel} · {note.unitTitle}
                    </span>
                    <span
                      className={`font-semibold whitespace-nowrap shrink-0 ${
                        note.resolved ? 'text-emerald-700' : 'text-amber-700'
                      }`}
                    >
                      {note.resolved ? '해결 완료' : `오답 ${note.wrongCount}회`}
                    </span>
                  </div>
                  <div className="mt-1.5 text-sm font-semibold text-slate-900 line-clamp-2">
                    {note.question.question}
                  </div>
                  <div className="mt-2 text-xs text-slate-500 tabular-nums">
                    {note.conceptTag} · {formatKoreanDate(note.lastReviewedAt)}
                  </div>
                </button>
              );
            })}
          </aside>

          {/* Right Detail & Detailed Solution */}
          {activeNote && (
            <section className="lg:col-span-8 space-y-5">
              <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-5">
                {/* Note Metadata & Status Actions */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                  <div className="space-y-1">
                    <div className="text-xs text-slate-500 tabular-nums">
                      {activeNote.subjectLabel} · {activeNote.unitTitle} ·{' '}
                      {activeNote.conceptTag} · 누적 오답 {activeNote.wrongCount}회
                    </div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1 text-xs font-semibold ${
                          activeNote.resolved ? 'text-emerald-700' : 'text-amber-700'
                        }`}
                      >
                        {activeNote.resolved ? (
                          <CheckCircle2 className="h-4 w-4" />
                        ) : (
                          <XCircle className="h-4 w-4" />
                        )}
                        <span>{activeNote.resolved ? '해결 완료' : '복습 필요'}</span>
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 no-print">
                    <button
                      type="button"
                      onClick={() => onToggleResolved(activeNote.id)}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                        activeNote.resolved
                          ? 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                          : 'border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                      }`}
                    >
                      <Check className="h-3.5 w-3.5" />
                      <span>
                        {activeNote.resolved ? '복습 필요로 되돌리기' : '해결 완료 표시'}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onDeleteNote(activeNote.id)}
                      aria-label="오답 노트 삭제"
                      className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 hover:border-red-200 hover:bg-red-50 hover:text-red-700 transition-colors"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {/* Problem Statement */}
                <div className="space-y-3">
                  <h2 className="text-lg font-semibold leading-relaxed text-slate-900 whitespace-pre-line">
                    {activeNote.question.question}
                  </h2>

                  {activeNote.question.choices && (
                    <div className="grid gap-2 sm:grid-cols-2">
                      {activeNote.question.choices.map((c, idx) => {
                        const isCorrect = idx === activeNote.question.correctChoiceIndex;
                        const isUserWrong = c === activeNote.userWrongAnswer;
                        return (
                          <div
                            key={idx}
                            className={`rounded-lg border px-3.5 py-2 text-sm ${
                              isCorrect
                                ? 'border-emerald-300 bg-emerald-50 font-semibold text-emerald-900'
                                : isUserWrong
                                ? 'border-red-300 bg-red-50 text-red-900'
                                : 'border-slate-200 bg-slate-50/50 text-slate-600'
                            }`}
                          >
                            <span className="font-mono text-xs mr-2">{idx + 1}.</span>
                            <span>{c}</span>
                            {isCorrect && (
                              <span className="ml-2 text-xs font-semibold text-emerald-700">
                                (정답)
                              </span>
                            )}
                            {isUserWrong && !isCorrect && (
                              <span className="ml-2 text-xs font-semibold text-red-700">
                                (내 오답)
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  <div className="grid gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3.5 sm:grid-cols-2 text-sm">
                    <div>
                      <span className="text-xs font-medium text-slate-500 block">
                        내가 썼던 답
                      </span>
                      <span className="font-semibold text-red-700">
                        {activeNote.userWrongAnswer || '미입력'}
                      </span>
                    </div>
                    <div>
                      <span className="text-xs font-medium text-slate-500 block">
                        정확한 정답
                      </span>
                      <span className="font-semibold text-emerald-700">
                        {activeNote.question.correctAnswerText}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Student Personal Memo */}
                <div className="space-y-1.5 border-t border-slate-100 pt-4">
                  <label className="block text-xs font-semibold text-slate-700">
                    내가 기록하는 오답 메모
                  </label>
                  <textarea
                    rows={2}
                    value={activeNote.studentMemo}
                    onChange={(e) => onUpdateMemo(activeNote.id, e.target.value)}
                    placeholder="왜 틀렸는지, 다음에 꼭 기억할 점을 내 말로 적어보세요."
                    className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
                  />
                </div>

                {/* Twin Problem Generator Action */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 no-print">
                  <div className="text-xs text-slate-600">
                    풀이를 이해했다면 비슷한 쌍둥이 문제로 실력을 바로 확인해 보세요.
                  </div>
                  <button
                    type="button"
                    disabled={twinLoading}
                    onClick={() => handleGenerateTwinProblem(activeNote)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-sky-200 bg-sky-50 px-4 py-2 text-sm font-semibold text-sky-800 transition-colors hover:bg-sky-100 disabled:opacity-50 whitespace-nowrap"
                  >
                    {twinLoading ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>쌍둥이 문제 만드는 중...</span>
                      </>
                    ) : (
                      <>
                        <CopyCheck className="h-4 w-4" />
                        <span>비슷한 쌍둥이 문제 풀기</span>
                      </>
                    )}
                  </button>
                </div>

                {twinError && (
                  <p className="text-xs font-medium text-red-600">{twinError}</p>
                )}

                {/* Inline Twin Problem Stage */}
                {twinQuestion && (
                  <div className="rounded-xl border border-sky-200 bg-sky-50/40 p-5 space-y-4">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-sky-800">
                        쌍둥이 확인 문제 · {twinQuestion.conceptTag}
                      </span>
                      <button
                        type="button"
                        onClick={() => setTwinQuestion(null)}
                        className="text-slate-500 hover:text-slate-800"
                      >
                        닫기
                      </button>
                    </div>

                    <div className="text-base font-semibold text-slate-900 whitespace-pre-line">
                      {twinQuestion.question}
                    </div>

                    <div className="space-y-2">
                      {(twinQuestion.choices ?? []).map((c, idx) => {
                        const isPicked = twinChoiceIdx === idx;
                        const isRight = idx === twinQuestion.correctChoiceIndex;
                        let style =
                          'border-slate-200 bg-white text-slate-800 hover:bg-slate-50';
                        if (twinSubmitted) {
                          if (isRight) {
                            style = 'border-emerald-500 bg-emerald-50 text-emerald-950 font-semibold';
                          } else if (isPicked && !isRight) {
                            style = 'border-red-400 bg-red-50 text-red-900';
                          }
                        } else if (isPicked) {
                          style = 'border-sky-600 bg-sky-50 text-sky-950 font-semibold';
                        }

                        return (
                          <button
                            key={idx}
                            type="button"
                            disabled={twinSubmitted}
                            onClick={() => setTwinChoiceIdx(idx)}
                            className={`flex w-full items-center gap-3 rounded-lg border px-3.5 py-2.5 text-left text-sm transition-colors ${style}`}
                          >
                            <span className="font-mono text-xs font-semibold tabular-nums">
                              {idx + 1}.
                            </span>
                            <span>{c}</span>
                          </button>
                        );
                      })}
                    </div>

                    {!twinSubmitted ? (
                      <button
                        type="button"
                        disabled={twinChoiceIdx === null}
                        onClick={() => setTwinSubmitted(true)}
                        className="rounded-lg bg-sky-600 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-700 disabled:opacity-40"
                      >
                        쌍둥이 문제 정답 확인
                      </button>
                    ) : (
                      <div className="space-y-3 pt-1">
                        <div
                          className={`flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3.5 py-2.5 text-sm font-semibold ${
                            twinChoiceIdx === twinQuestion.correctChoiceIndex
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                              : 'border-red-200 bg-red-50 text-red-900'
                          }`}
                        >
                          <span>
                            {twinChoiceIdx === twinQuestion.correctChoiceIndex
                              ? '정답입니다! 이제 이 개념을 완벽히 이해했어요.'
                              : '아쉽지만 오답이에요. 아래 풀이를 확인하고 다시 도전해 보세요.'}
                          </span>
                          {twinChoiceIdx === twinQuestion.correctChoiceIndex &&
                            !activeNote.resolved && (
                              <button
                                type="button"
                                onClick={() => onToggleResolved(activeNote.id)}
                                className="rounded-md bg-emerald-700 px-3 py-1 text-xs font-semibold text-white hover:bg-emerald-800 whitespace-nowrap"
                              >
                                해결 완료로 표시하기
                              </button>
                            )}
                        </div>
                        <DetailedSolutionPanel
                          subjectLabel={activeNote.subjectLabel}
                          unitTitle={activeNote.unitTitle}
                          question={twinQuestion}
                        />
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Detailed Step-by-Step Solution for this Wrong Note */}
              <DetailedSolutionPanel
                key={activeNote.id}
                subjectLabel={activeNote.subjectLabel}
                unitTitle={activeNote.unitTitle}
                question={activeNote.question}
                userWrongAnswer={activeNote.userWrongAnswer}
              />
            </section>
          )}
        </div>
      )}
    </main>
  );
};
