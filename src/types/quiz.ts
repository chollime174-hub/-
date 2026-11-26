export type SubjectId = 'math' | 'science' | 'social' | 'korean' | 'english';

export type SemesterId = '1학기' | '2학기' | '전체';

export type DifficultyLevel = '기초 개념' | '단원 마무리' | '심화 도전';

export type QuestionFormat = 'mixed' | 'multiple_choice';

export type QuestionType = 'multiple_choice' | 'short_answer';

export interface CurriculumUnit {
  id: string;
  subject: SubjectId;
  semester: '1학기' | '2학기';
  order: number;
  title: string;
  keyTopics: string[];
}

export interface CoreConcept {
  title: string;
  summary: string;
  keyPoint: string;
}

export interface SolutionStep {
  stepTitle: string;
  explanation: string;
  formulaOrKey?: string;
}

export interface QuestionSolution {
  summary: string;
  steps: SolutionStep[];
  commonMistake: string;
  conceptTip: string;
}

export interface QuizQuestion {
  id: string;
  type: QuestionType;
  difficulty: '기초' | '표준' | '심화';
  conceptTag: string;
  question: string;
  choices?: string[];
  correctChoiceIndex?: number;
  correctAnswerText: string;
  acceptedAnswers?: string[];
  hint: string;
  solution: QuestionSolution;
}

export interface GeneratedQuiz {
  id: string;
  subject: SubjectId;
  subjectLabel: string;
  semester: string;
  unitTitle: string;
  quizTitle: string;
  difficulty: DifficultyLevel;
  createdAt: string;
  coreConcepts: CoreConcept[];
  questions: QuizQuestion[];
}

export interface AnswerRecord {
  questionId: string;
  userAnswerText: string;
  userChoiceIndex?: number;
  isCorrect: boolean;
  answeredAt: string;
}

export interface ClarifyResponse {
  simpleExplanation: string;
  example: string;
  checkPoint: string;
}

export interface WrongNoteEntry {
  id: string;
  subject: SubjectId;
  subjectLabel: string;
  unitTitle: string;
  conceptTag: string;
  difficulty: '기초' | '표준' | '심화';
  question: QuizQuestion;
  userWrongAnswer: string;
  createdAt: string;
  lastReviewedAt: string;
  wrongCount: number;
  resolved: boolean;
  studentMemo: string;
}
