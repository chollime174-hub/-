import React, { useMemo, useState } from 'react';
import { ArrowRight, BookOpen } from 'lucide-react';
import { CURRICULUM_UNITS, SUBJECTS, SUBJECT_LABEL_MAP } from '../data/curriculum5th';
import type { GeneratedQuiz, SemesterId, SubjectId } from '../types/quiz';

interface ConceptsReferenceViewProps {
  recentQuizzes: GeneratedQuiz[];
  onQuickStartUnit: (subject: SubjectId, unitTitle: string) => void;
}

export const ConceptsReferenceView: React.FC<ConceptsReferenceViewProps> = ({
  recentQuizzes,
  onQuickStartUnit,
}) => {
  const [subject, setSubject] = useState<SubjectId>('math');
  const [semester, setSemester] = useState<SemesterId>('전체');

  const units = useMemo(() => {
    return CURRICULUM_UNITS.filter(
      (u) =>
        u.subject === subject &&
        (semester === '전체' || u.semester === semester)
    );
  }, [subject, semester]);

  const savedConceptsByUnit = useMemo(() => {
    const map = new Map<string, GeneratedQuiz['coreConcepts']>();
    for (const quiz of recentQuizzes) {
      if (quiz.coreConcepts.length > 0 && !map.has(quiz.unitTitle)) {
        map.set(quiz.unitTitle, quiz.coreConcepts);
      }
    }
    return map;
  }, [recentQuizzes]);

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 space-y-8">
      <section className="flex flex-col gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1.5">
          <div className="text-xs font-medium text-slate-500">
            초등학교 5학년 1·2학기 전 과목 교육과정
          </div>
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
            단원별 핵심 개념 지도
          </h1>
          <p className="text-sm text-slate-600">
            5학년 단원별 핵심 학습 요소를 확인하고, 원하는 단원을 선택해 바로 마무리 퀴즈를 생성하세요.
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 self-start">
          {(['전체', '1학기', '2학기'] as SemesterId[]).map((sem) => (
            <button
              key={sem}
              type="button"
              onClick={() => setSemester(sem)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                semester === sem
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {sem}
            </button>
          ))}
        </div>
      </section>

      {/* Subject Switcher */}
      <div className="flex flex-wrap gap-2">
        {SUBJECTS.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => setSubject(s.id)}
            className={`rounded-lg border px-4 py-2 text-sm font-semibold whitespace-nowrap transition-colors ${
              subject === s.id
                ? 'border-sky-600 bg-sky-600 text-white'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            5학년 {s.label}
          </button>
        ))}
      </div>

      {/* Units Grid */}
      <div className="grid gap-4 md:grid-cols-2">
        {units.map((unit) => {
          const savedConcepts = savedConceptsByUnit.get(unit.title);
          return (
            <article
              key={unit.id}
              className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 space-y-4"
            >
              <div className="space-y-3">
                <div className="text-xs text-slate-500 tabular-nums">
                  {SUBJECT_LABEL_MAP[unit.subject]} · {unit.semester} · {unit.order}단원
                </div>
                <h2 className="text-lg font-semibold text-slate-900">{unit.title}</h2>
                <ul className="space-y-1.5 text-sm text-slate-700">
                  {unit.keyTopics.map((topic, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="font-mono text-xs text-slate-400 mt-0.5 tabular-nums">
                        0{idx + 1}
                      </span>
                      <span>{topic}</span>
                    </li>
                  ))}
                </ul>

                {savedConcepts && (
                  <div className="border-t border-slate-100 pt-3 space-y-2">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-sky-700">
                      <BookOpen className="h-3.5 w-3.5" />
                      <span>생성된 단원 핵심 요약</span>
                    </div>
                    {savedConcepts.slice(0, 2).map((c, idx) => (
                      <div key={idx} className="rounded-lg bg-slate-50 p-3 text-xs space-y-1">
                        <div className="font-semibold text-slate-900">{c.title}</div>
                        <p className="text-slate-600 leading-relaxed">{c.summary}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => onQuickStartUnit(unit.subject, unit.title)}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-sky-700 hover:text-sky-800 whitespace-nowrap"
                >
                  <span>이 단원으로 복습 퀴즈 만들기</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </main>
  );
};
