import React, { useMemo, useState } from 'react';
import { ArrowRight, BookOpen, Check, Clock, Loader2, Play } from 'lucide-react';
import { CURRICULUM_UNITS, SUBJECTS, SUBJECT_LABEL_MAP } from '../data/curriculum5th';
import type {
  DifficultyLevel,
  GeneratedQuiz,
  QuestionFormat,
  SemesterId,
  SubjectId,
} from '../types/quiz';
import { formatKoreanDate } from '../utils/storage';

interface QuizSetupViewProps {
  recentQuizzes: GeneratedQuiz[];
  wrongNotesCount: number;
  initialSubject?: SubjectId;
  initialUnitTitle?: string;
  onQuizGenerated: (quiz: GeneratedQuiz) => void;
  onResumeQuiz: (quiz: GeneratedQuiz) => void;
  onOpenWrongNotes: () => void;
}

export const QuizSetupView: React.FC<QuizSetupViewProps> = ({
  recentQuizzes,
  wrongNotesCount,
  initialSubject,
  initialUnitTitle,
  onQuizGenerated,
  onResumeQuiz,
  onOpenWrongNotes,
}) => {
  const [selectedSubject, setSelectedSubject] = useState<SubjectId>(initialSubject ?? 'math');
  const [selectedSemester, setSelectedSemester] = useState<SemesterId>('전체');
  const [useCustomUnit, setUseCustomUnit] = useState(false);
  const [customUnitTitle, setCustomUnitTitle] = useState('');
  const [customFocus, setCustomFocus] = useState('');
  const [questionCount, setQuestionCount] = useState<5 | 8 | 10>(5);
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('단원 마무리');
  const [questionFormat, setQuestionFormat] = useState<QuestionFormat>('mixed');
  const [isGenerating, setIsGenerating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const filteredUnits = useMemo(() => {
    return CURRICULUM_UNITS.filter(
      (u) =>
        u.subject === selectedSubject &&
        (selectedSemester === '전체' || u.semester === selectedSemester)
    );
  }, [selectedSubject, selectedSemester]);

  const [selectedUnitId, setSelectedUnitId] = useState<string>(() => {
    if (initialUnitTitle) {
      const match = CURRICULUM_UNITS.find((u) => u.title === initialUnitTitle);
      if (match) return match.id;
    }
    return CURRICULUM_UNITS.find((u) => u.subject === (initialSubject ?? 'math'))?.id ?? '';
  });

  const activeUnit = useMemo(() => {
    return (
      filteredUnits.find((u) => u.id === selectedUnitId) ??
      filteredUnits[0] ??
      null
    );
  }, [filteredUnits, selectedUnitId]);

  function handleSelectSubject(subjectId: SubjectId) {
    setSelectedSubject(subjectId);
    setUseCustomUnit(false);
    const firstUnit = CURRICULUM_UNITS.find(
      (u) =>
        u.subject === subjectId &&
        (selectedSemester === '전체' || u.semester === selectedSemester)
    );
    if (firstUnit) {
      setSelectedUnitId(firstUnit.id);
    }
  }

  async function handleGenerateQuiz() {
    const targetTitle = useCustomUnit
      ? customUnitTitle.trim()
      : activeUnit?.title ?? '';

    if (!targetTitle) {
      setErrorMsg('단원을 선택하거나 직접 단원 이름을 입력해 주세요.');
      return;
    }

    setIsGenerating(true);
    setErrorMsg(null);

    try {
      const subjectLabel = SUBJECT_LABEL_MAP[selectedSubject];
      const res = await fetch('/api/quiz/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subjectLabel,
          semester: useCustomUnit ? selectedSemester : activeUnit?.semester ?? selectedSemester,
          unitTitle: targetTitle,
          keyTopics: useCustomUnit ? [] : activeUnit?.keyTopics ?? [],
          customFocus: customFocus.trim(),
          questionCount,
          difficulty,
          questionFormat,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || '퀴즈를 생성하지 못했습니다.');
      }

      const newQuiz: GeneratedQuiz = {
        id: `quiz-${Date.now()}`,
        subject: selectedSubject,
        subjectLabel,
        semester: useCustomUnit ? selectedSemester : activeUnit?.semester ?? selectedSemester,
        unitTitle: targetTitle,
        quizTitle: data.quizTitle,
        difficulty,
        createdAt: new Date().toISOString(),
        coreConcepts: data.coreConcepts ?? [],
        questions: data.questions ?? [],
      };

      onQuizGenerated(newQuiz);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : '퀴즈 생성 중 오류가 발생했습니다.'
      );
    } finally {
      setIsGenerating(false);
    }
  }

  const activeSubjectInfo = SUBJECTS.find((s) => s.id === selectedSubject);

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10 space-y-10">
      {/* Hero Title Block */}
      <section className="flex flex-col gap-4 border-b border-slate-200 pb-8 md:flex-row md:items-end md:justify-between">
        <div className="space-y-2.5 max-w-2xl">
          <div className="text-xs font-medium text-slate-500">
            초등학교 5학년 · 단원 마무리 개념 복습 · 자동 오답 노트
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl text-balance">
            배운 단원을 고르면 5학년 복습 퀴즈와 상세 풀이가 바로 만들어집니다
          </h1>
          <p className="text-base leading-relaxed text-slate-600">
            단원 핵심 개념을 점검하고, 틀린 문제는 자동으로 오답 노트에 정리해 단계별 풀이와 쌍둥이 문제로 완전히 이해할 수 있습니다.
          </p>
        </div>

        {wrongNotesCount > 0 && (
          <button
            type="button"
            onClick={onOpenWrongNotes}
            className="inline-flex items-center gap-2 self-start rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 transition-colors hover:border-sky-300 hover:text-sky-700 whitespace-nowrap shrink-0 tabular-nums"
          >
            <BookOpen className="h-4 w-4 text-amber-600" />
            <span>복습할 오답 {wrongNotesCount}문제 바로 보기</span>
            <ArrowRight className="h-4 w-4 text-slate-400" />
          </button>
        )}
      </section>

      {/* Main Two-Zone Quiz Builder */}
      <section className="grid gap-8 lg:grid-cols-12 items-start">
        {/* Left Zone: Subject & Curriculum Unit Selector */}
        <div className="lg:col-span-7 space-y-6">
          {/* Subject Tabs */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-semibold text-slate-900">1. 과목과 단원 선택</h2>
              <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
                {(['전체', '1학기', '2학기'] as SemesterId[]).map((sem) => (
                  <button
                    key={sem}
                    type="button"
                    onClick={() => setSelectedSemester(sem)}
                    className={`rounded-md px-3 py-1 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                      selectedSemester === sem
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {sem}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-5 gap-2">
              {SUBJECTS.map((subj) => {
                const isSelected = selectedSubject === subj.id;
                return (
                  <button
                    key={subj.id}
                    type="button"
                    onClick={() => handleSelectSubject(subj.id)}
                    className={`rounded-lg border px-3 py-2.5 text-sm font-semibold transition-colors whitespace-nowrap ${
                      isSelected
                        ? 'border-sky-600 bg-sky-600 text-white'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    {subj.label}
                  </button>
                );
              })}
            </div>
            {activeSubjectInfo && (
              <p className="text-xs text-slate-500">{activeSubjectInfo.shortDesc}</p>
            )}
          </div>

          {/* Unit Grid */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
            <div className="flex items-center justify-between gap-4">
              <span className="text-sm font-semibold text-slate-900">
                5학년 {SUBJECT_LABEL_MAP[selectedSubject]} 단원 목록
              </span>
              <button
                type="button"
                onClick={() => setUseCustomUnit((v) => !v)}
                className="text-xs font-medium text-sky-700 hover:text-sky-800 hover:underline whitespace-nowrap shrink-0"
              >
                {useCustomUnit ? '교과서 단원에서 고르기' : '원하는 단원 직접 입력하기'}
              </button>
            </div>

            {useCustomUnit ? (
              <div className="space-y-3 pt-1">
                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-slate-700">
                    직접 입력할 단원명 또는 주제
                  </span>
                  <input
                    type="text"
                    value={customUnitTitle}
                    onChange={(e) => setCustomUnitTitle(e.target.value)}
                    placeholder="예: 분수의 덧셈과 뺄셈 통분 연습, 용해와 용액 실험 정리"
                    className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
                  />
                </label>
              </div>
            ) : (
              <div className="grid gap-2.5 sm:grid-cols-2">
                {filteredUnits.map((unit) => {
                  const isActive = activeUnit?.id === unit.id;
                  return (
                    <button
                      key={unit.id}
                      type="button"
                      onClick={() => setSelectedUnitId(unit.id)}
                      className={`group flex flex-col items-start rounded-lg border p-3.5 text-left transition-colors ${
                        isActive
                          ? 'border-sky-600 bg-sky-50/70'
                          : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/60'
                      }`}
                    >
                      <div className="flex w-full items-center justify-between gap-2 text-xs text-slate-500">
                        <span className="tabular-nums">
                          {unit.semester} · {unit.order}단원
                        </span>
                        {isActive && (
                          <Check className="h-4 w-4 text-sky-600 shrink-0" />
                        )}
                      </div>
                      <div className="mt-1 text-sm font-semibold text-slate-900">
                        {unit.title}
                      </div>
                      <div className="mt-1.5 text-xs leading-relaxed text-slate-500 line-clamp-2">
                        {unit.keyTopics.join(' · ')}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Right Zone: Quiz Configuration & Launch */}
        <div className="lg:col-span-5 space-y-6">
          <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-6">
            <div className="border-b border-slate-100 pb-4">
              <h2 className="text-lg font-semibold text-slate-900">2. 퀴즈 맞춤 설정</h2>
              <div className="mt-1 text-xs text-slate-500">
                선택한 단원: {SUBJECT_LABEL_MAP[selectedSubject]} ·{' '}
                {useCustomUnit
                  ? customUnitTitle.trim() || '직접 입력 대기 중'
                  : activeUnit?.title}
              </div>
            </div>

            {/* Question Count */}
            <div className="space-y-2">
              <span className="block text-sm font-medium text-slate-800">문항 수</span>
              <div className="grid grid-cols-3 gap-2">
                {([5, 8, 10] as const).map((count) => (
                  <button
                    key={count}
                    type="button"
                    onClick={() => setQuestionCount(count)}
                    className={`rounded-lg border py-2 text-sm font-semibold tabular-nums transition-colors ${
                      questionCount === count
                        ? 'border-sky-600 bg-sky-50 text-sky-800'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {count}문제
                  </button>
                ))}
              </div>
            </div>

            {/* Difficulty */}
            <div className="space-y-2">
              <span className="block text-sm font-medium text-slate-800">난이도</span>
              <div className="grid grid-cols-3 gap-2">
                {(['기초 개념', '단원 마무리', '심화 도전'] as DifficultyLevel[]).map(
                  (level) => (
                    <button
                      key={level}
                      type="button"
                      onClick={() => setDifficulty(level)}
                      className={`rounded-lg border py-2 px-2 text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors ${
                        difficulty === level
                          ? 'border-sky-600 bg-sky-50 text-sky-800'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {level}
                    </button>
                  )
                )}
              </div>
            </div>

            {/* Format */}
            <div className="space-y-2">
              <span className="block text-sm font-medium text-slate-800">문제 형식</span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setQuestionFormat('mixed')}
                  className={`rounded-lg border py-2 px-3 text-sm font-medium whitespace-nowrap transition-colors ${
                    questionFormat === 'mixed'
                      ? 'border-sky-600 bg-sky-50 text-sky-800 font-semibold'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  객관식 + 단답형 혼합
                </button>
                <button
                  type="button"
                  onClick={() => setQuestionFormat('multiple_choice')}
                  className={`rounded-lg border py-2 px-3 text-sm font-medium whitespace-nowrap transition-colors ${
                    questionFormat === 'multiple_choice'
                      ? 'border-sky-600 bg-sky-50 text-sky-800 font-semibold'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  4지선다 객관식만
                </button>
              </div>
            </div>

            {/* Optional Focus */}
            <label className="block space-y-1.5">
              <span className="text-sm font-medium text-slate-800">
                특별히 연습하고 싶은 부분 (선택)
              </span>
              <input
                type="text"
                value={customFocus}
                onChange={(e) => setCustomFocus(e.target.value)}
                placeholder="예: 대분수 받아내림, 서술형 원리 설명 문제 위주"
                className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
              />
            </label>

            {errorMsg && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
                {errorMsg}
              </div>
            )}

            <button
              type="button"
              disabled={isGenerating}
              onClick={handleGenerateQuiz}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-sky-600 px-5 py-3 text-base font-semibold text-white transition-colors hover:bg-sky-700 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 focus-visible:ring-offset-2"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" />
                  <span>5학년 맞춤 퀴즈와 상세 풀이 만드는 중...</span>
                </>
              ) : (
                <>
                  <Play className="h-4 w-4 fill-current" />
                  <span>단원 마무리 퀴즈 자동 생성하기</span>
                </>
              )}
            </button>
          </div>
        </div>
      </section>

      {/* Recent Quizzes */}
      {recentQuizzes.length > 0 && (
        <section className="border-t border-slate-200 pt-8 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-900">최근 생성한 복습 퀴즈</h2>
            <span className="text-xs text-slate-500 tabular-nums">
              최근 {recentQuizzes.length}개 저장됨
            </span>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {recentQuizzes.map((quiz) => (
              <button
                key={quiz.id}
                type="button"
                onClick={() => onResumeQuiz(quiz)}
                className="flex flex-col items-start justify-between rounded-xl border border-slate-200 bg-white p-4 text-left transition-colors hover:border-sky-300 hover:bg-slate-50/70"
              >
                <div className="w-full space-y-1.5">
                  <div className="text-xs text-slate-500 tabular-nums">
                    {quiz.subjectLabel} · {quiz.difficulty} · {quiz.questions.length}문제 ·{' '}
                    {formatKoreanDate(quiz.createdAt)}
                  </div>
                  <div className="text-sm font-semibold text-slate-900 line-clamp-2">
                    {quiz.quizTitle}
                  </div>
                </div>
                <div className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-sky-700">
                  <Clock className="h-3.5 w-3.5" />
                  <span>이 퀴즈 다시 풀기</span>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}
    </main>
  );
};
