import type { CurriculumUnit, SubjectId } from '../types/quiz';

export interface SubjectInfo {
  id: SubjectId;
  label: string;
  shortDesc: string;
}

export const SUBJECTS: SubjectInfo[] = [
  {
    id: 'math',
    label: '수학',
    shortDesc: '약수와 배수, 분수 계산, 도형 넓이 등 핵심 연산과 원리',
  },
  {
    id: 'science',
    label: '과학',
    shortDesc: '온도와 열, 태양계, 용해와 용액, 산과 염기 등 탐구 개념',
  },
  {
    id: 'social',
    label: '사회',
    shortDesc: '우리 국토, 인권과 법, 한국사 흐름과 문화유산 정리',
  },
  {
    id: 'korean',
    label: '국어',
    shortDesc: '글의 구조 파악, 주장과 근거, 관용 표현과 공감적 대화',
  },
  {
    id: 'english',
    label: '영어',
    shortDesc: '5학년 필수 의사소통 표현과 기본 문장 구조 복습',
  },
];

export const SUBJECT_LABEL_MAP: Record<SubjectId, string> = {
  math: '수학',
  science: '과학',
  social: '사회',
  korean: '국어',
  english: '영어',
};

export const CURRICULUM_UNITS: CurriculumUnit[] = [
  // 수학 1학기
  {
    id: 'math-1-1',
    subject: 'math',
    semester: '1학기',
    order: 1,
    title: '자연수의 혼합 계산',
    keyTopics: ['덧셈·뺄셈·곱셈·나눗셈 순서', '괄호 안 먼저 계산하기'],
  },
  {
    id: 'math-1-2',
    subject: 'math',
    semester: '1학기',
    order: 2,
    title: '약수와 배수',
    keyTopics: ['약수와 배수의 관계', '최대공약수와 최소공배수'],
  },
  {
    id: 'math-1-3',
    subject: 'math',
    semester: '1학기',
    order: 3,
    title: '규칙과 대응',
    keyTopics: ['두 양 사이의 대응 관계', '기호를 사용한 식 만들기'],
  },
  {
    id: 'math-1-4',
    subject: 'math',
    semester: '1학기',
    order: 4,
    title: '약분과 통분',
    keyTopics: ['크기가 같은 분수', '기약분수 만들기', '분모 통분과 크기 비교'],
  },
  {
    id: 'math-1-5',
    subject: 'math',
    semester: '1학기',
    order: 5,
    title: '분수의 덧셈과 뺄셈',
    keyTopics: ['분모가 다른 진분수·대분수 덧셈과 뺄셈', '받아내림 계산'],
  },
  {
    id: 'math-1-6',
    subject: 'math',
    semester: '1학기',
    order: 6,
    title: '다각형의 둘레와 넓이',
    keyTopics: ['정다각형 둘레', '1㎠·1㎡ 단위', '평행사변형·삼각형·마름모·사다리꼴 넓이'],
  },
  // 수학 2학기
  {
    id: 'math-2-1',
    subject: 'math',
    semester: '2학기',
    order: 1,
    title: '수의 범위와 어림하기',
    keyTopics: ['이상·이하·초과·미만', '올림·버림·반올림'],
  },
  {
    id: 'math-2-2',
    subject: 'math',
    semester: '2학기',
    order: 2,
    title: '분수의 곱셈',
    keyTopics: ['분수×자연수', '자연수×분수', '진분수·대분수 곱셈'],
  },
  {
    id: 'math-2-3',
    subject: 'math',
    semester: '2학기',
    order: 3,
    title: '합동과 대칭',
    keyTopics: ['도형의 합동', '선대칭도형과 점대칭도형의 성질'],
  },
  {
    id: 'math-2-4',
    subject: 'math',
    semester: '2학기',
    order: 4,
    title: '소수의 곱셈',
    keyTopics: ['소수×자연수', '소수×소수', '곱의 소수점 위치'],
  },
  {
    id: 'math-2-5',
    subject: 'math',
    semester: '2학기',
    order: 5,
    title: '직육면체',
    keyTopics: ['직육면체와 정육면체 성질', '겨냥도와 전개도 그리기'],
  },
  {
    id: 'math-2-6',
    subject: 'math',
    semester: '2학기',
    order: 6,
    title: '평균과 가능성',
    keyTopics: ['평균 구하기', '일이 일어날 가능성 말로 표현하고 비교하기'],
  },

  // 과학 1학기
  {
    id: 'sci-1-1',
    subject: 'science',
    semester: '1학기',
    order: 1,
    title: '과학자의 탐구',
    keyTopics: ['탐구 문제 정하기', '변인 통제와 실험 설계', '자료 변환과 결론 도출'],
  },
  {
    id: 'sci-1-2',
    subject: 'science',
    semester: '1학기',
    order: 2,
    title: '온도와 열',
    keyTopics: ['온도계 사용법', '고체에서의 전도', '액체·기체에서의 대류'],
  },
  {
    id: 'sci-1-3',
    subject: 'science',
    semester: '1학기',
    order: 3,
    title: '태양계와 별',
    keyTopics: ['태양계 행성의 특징', '별자리와 북극성 찾기'],
  },
  {
    id: 'sci-1-4',
    subject: 'science',
    semester: '1학기',
    order: 4,
    title: '용해와 용액',
    keyTopics: ['용질·용매·용액', '물에 녹는 양과 온도', '용액의 진하기 비교'],
  },
  {
    id: 'sci-1-5',
    subject: 'science',
    semester: '1학기',
    order: 5,
    title: '다양한 생물과 우리 생활',
    keyTopics: ['균류·원생생물·세균의 특징', '첨단 생명과학과 우리 생활'],
  },
  // 과학 2학기
  {
    id: 'sci-2-1',
    subject: 'science',
    semester: '2학기',
    order: 1,
    title: '생물과 환경',
    keyTopics: ['생태계 구성 요소', '먹이 사슬과 먹이 그물', '환경 오염과 생태계 보전'],
  },
  {
    id: 'sci-2-2',
    subject: 'science',
    semester: '2학기',
    order: 2,
    title: '날씨와 우리 생활',
    keyTopics: ['습도 측정', '이슬·안개·구름·비', '고기압과 저기압', '계절별 날씨'],
  },
  {
    id: 'sci-2-3',
    subject: 'science',
    semester: '2학기',
    order: 3,
    title: '물체의 운동',
    keyTopics: ['운동의 표현', '속력 구하기(거리÷시간)', '속력과 안전'],
  },
  {
    id: 'sci-2-4',
    subject: 'science',
    semester: '2학기',
    order: 4,
    title: '산과 염기',
    keyTopics: ['리트머스 종이·페놀프탈레인·양배추 지시약', '산성 용액과 염기성 용액 성질'],
  },

  // 사회 1학기
  {
    id: 'soc-1-1',
    subject: 'social',
    semester: '1학기',
    order: 1,
    title: '국토와 우리 생활',
    keyTopics: ['우리나라의 위치와 영역', '지형과 기후의 특징', '인구 분포와 도시'],
  },
  {
    id: 'soc-1-2',
    subject: 'social',
    semester: '1학기',
    order: 2,
    title: '인권 존중과 정의로운 사회',
    keyTopics: ['인권의 의미와 신장 노력', '법의 역할과 준법', '헌법과 국민의 권리·의무'],
  },
  // 사회 2학기
  {
    id: 'soc-2-1',
    subject: 'social',
    semester: '2학기',
    order: 1,
    title: '옛사람들의 삶과 문화',
    keyTopics: ['고조선·삼국·고려의 건국과 문화', '조선의 건국과 민족 문화 발전'],
  },
  {
    id: 'soc-2-2',
    subject: 'social',
    semester: '2학기',
    order: 2,
    title: '사회의 새로운 변화와 오늘날의 우리',
    keyTopics: ['조선 후기 실학', '개항과 근대화 노력', '일제 강점기와 독립운동'],
  },

  // 국어 1·2학기
  {
    id: 'kor-1-1',
    subject: 'korean',
    semester: '1학기',
    order: 1,
    title: '대화의 원리와 공감하며 듣기',
    keyTopics: ['공감적 듣기 방법', '상황에 알맞은 말하기', '상대를 배려하는 대화'],
  },
  {
    id: 'kor-1-2',
    subject: 'korean',
    semester: '1학기',
    order: 2,
    title: '작품 속 인물과 이야기 구조',
    keyTopics: ['인물의 성격과 가치관', '이야기 흐름 파악', '시·이야기 감상'],
  },
  {
    id: 'kor-1-3',
    subject: 'korean',
    semester: '1학기',
    order: 3,
    title: '글의 구조와 요약하기',
    keyTopics: ['설명하는 글의 짜임', '중심 문장과 뒷받침 문장', '관용 표현의 뜻'],
  },
  {
    id: 'kor-2-1',
    subject: 'korean',
    semester: '2학기',
    order: 1,
    title: '타당한 근거와 토의하기',
    keyTopics: ['주장과 근거의 타당성 판단', '토의 절차와 의견 조율'],
  },
  {
    id: 'kor-2-2',
    subject: 'korean',
    semester: '2학기',
    order: 2,
    title: '매체 읽기와 낱말의 짜임',
    keyTopics: ['단일어와 복합어(합성어·파생어)', '매체 자료의 신뢰성 평가'],
  },

  // 영어 1·2학기
  {
    id: 'eng-1-1',
    subject: 'english',
    semester: '1학기',
    order: 1,
    title: '출신과 취미 묻고 답하기',
    keyTopics: ['Where are you from?', 'What do you do in your free time?'],
  },
  {
    id: 'eng-1-2',
    subject: 'english',
    semester: '1학기',
    order: 2,
    title: '허락 요청과 소유 표현하기',
    keyTopics: ['May I borrow your pencil?', 'Whose book is this?'],
  },
  {
    id: 'eng-2-1',
    subject: 'english',
    semester: '2학기',
    order: 1,
    title: '위치·길 안내와 음식 주문하기',
    keyTopics: ['How can I get to the museum?', 'What would you like to order?'],
  },
  {
    id: 'eng-2-2',
    subject: 'english',
    semester: '2학기',
    order: 2,
    title: '과거 경험과 미래 계획 말하기',
    keyTopics: ['What did you do last weekend?', 'What are you going to do?'],
  },
];
