import React from 'react';

export type AppView = 'setup' | 'concepts' | 'wrong-notes';

interface TopBarProps {
  activeView: AppView;
  isInQuizSession: boolean;
  wrongNotesUnresolvedCount: number;
  onNavigate: (view: AppView) => void;
  onStartNewQuiz: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  activeView,
  isInQuizSession,
  wrongNotesUnresolvedCount,
  onNavigate,
  onStartNewQuiz,
}) => {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-4 py-3.5 sm:px-6">
        <button
          type="button"
          onClick={() => onNavigate('setup')}
          className="text-left text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 rounded"
        >
          단원쏙 5학년
        </button>

        <nav
          aria-label="주요 메뉴"
          className="flex items-center gap-5 sm:gap-7 text-sm font-medium text-slate-600"
        >
          <button
            type="button"
            onClick={() => onNavigate('setup')}
            className={`py-1 whitespace-nowrap shrink-0 transition-colors border-b-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 ${
              activeView === 'setup' && !isInQuizSession
                ? 'border-sky-600 text-slate-900 font-semibold'
                : 'border-transparent hover:text-slate-900 hover:border-slate-300'
            }`}
          >
            퀴즈 만들기
          </button>

          <button
            type="button"
            onClick={() => onNavigate('concepts')}
            className={`py-1 whitespace-nowrap shrink-0 transition-colors border-b-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 ${
              activeView === 'concepts' && !isInQuizSession
                ? 'border-sky-600 text-slate-900 font-semibold'
                : 'border-transparent hover:text-slate-900 hover:border-slate-300'
            }`}
          >
            단원 핵심 개념
          </button>

          <button
            type="button"
            onClick={() => onNavigate('wrong-notes')}
            className={`py-1 whitespace-nowrap shrink-0 transition-colors border-b-2 tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 ${
              activeView === 'wrong-notes' && !isInQuizSession
                ? 'border-sky-600 text-slate-900 font-semibold'
                : 'border-transparent hover:text-slate-900 hover:border-slate-300'
            }`}
          >
            오답 노트{wrongNotesUnresolvedCount > 0 ? ` (${wrongNotesUnresolvedCount})` : ''}
          </button>
        </nav>

        <div className="hidden sm:flex items-center shrink-0">
          <button
            type="button"
            onClick={onStartNewQuiz}
            className="rounded-lg bg-sky-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-sky-700 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 focus-visible:ring-offset-2"
          >
            새 퀴즈 시작
          </button>
        </div>
      </div>
    </header>
  );
};
