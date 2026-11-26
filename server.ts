import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '1mb' }));

// Always use port 3000 in development so Vite/nginx proxy matches cleanly.
const PORT =
  process.env.NODE_ENV === 'production'
    ? Number(process.env.PORT) || 3000
    : 3000;

const PRIMARY_MODEL = 'gemini-4-hydrogen';
const FALLBACK_MODEL = 'gemini-3.1-flash-lite';

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error(
      'GEMINI_API_KEY가 설정되지 않았습니다. Settings > Secrets 패널에서 API 키를 확인해 주세요.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function isTransientHighDemandError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return (
    msg.includes('503') ||
    msg.includes('UNAVAILABLE') ||
    msg.includes('high demand') ||
    msg.includes('overloaded') ||
    msg.includes('ETIMEDOUT') ||
    msg.includes('ECONNRESET')
  );
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function generateWithResilience(
  ai: GoogleGenAI,
  params: {
    contents: string;
    systemInstruction: string;
    responseSchema: Record<string, unknown>;
  }
) {
  const attempts: Array<{ model: string; delayMs: number }> = [
    { model: PRIMARY_MODEL, delayMs: 0 },
    { model: PRIMARY_MODEL, delayMs: 900 },
    { model: FALLBACK_MODEL, delayMs: 400 },
  ];

  let lastError: unknown;

  for (const attempt of attempts) {
    if (attempt.delayMs > 0) {
      await sleep(attempt.delayMs);
    }
    try {
      return await ai.models.generateContent({
        model: attempt.model,
        contents: params.contents,
        config: {
          systemInstruction: params.systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: params.responseSchema,
          thinkingConfig: {
            thinkingLevel: ThinkingLevel.LOW,
          },
        },
      });
    } catch (err) {
      lastError = err;
      if (!isTransientHighDemandError(err)) {
        throw err;
      }
      console.warn(
        `Transient Gemini error on ${attempt.model}, retrying/falling back...`
      );
    }
  }

  throw lastError;
}

function handleGeminiError(
  res: express.Response,
  err: unknown,
  fallbackMessage: string
) {
  console.error('Gemini API Error:', err);
  const rawMessage = err instanceof Error ? err.message : fallbackMessage;

  if (rawMessage.includes('GEMINI_API_KEY')) {
    return res.status(400).json({ error: rawMessage });
  }
  if (
    rawMessage.includes('403') ||
    rawMessage.includes('PERMISSION_DENIED') ||
    rawMessage.includes('API_KEY_INVALID')
  ) {
    return res.status(403).json({
      error:
        'API 키 권한이 없거나 올바르지 않습니다. Settings > Secrets 패널에서 API 키를 확인해 주세요.',
    });
  }
  if (rawMessage.includes('429') || rawMessage.includes('RESOURCE_EXHAUSTED')) {
    return res.status(429).json({
      error: '요청 한도에 도달했습니다. 잠시 후 다시 시도해 주세요.',
    });
  }
  if (isTransientHighDemandError(err)) {
    return res.status(503).json({
      error:
        '현재 AI 모델 접속량이 많아 응답이 지연되고 있습니다. 잠시 후 다시 눌러 주세요.',
    });
  }

  return res.status(500).json({ error: fallbackMessage });
}

const QUESTION_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    id: { type: Type.STRING },
    type: {
      type: Type.STRING,
      description: "'multiple_choice' 또는 'short_answer' 중 하나",
    },
    difficulty: {
      type: Type.STRING,
      description: "'기초', '표준', '심화' 중 하나",
    },
    conceptTag: {
      type: Type.STRING,
      description: '이 문제가 확인하는 핵심 세부 개념 이름 (10자 이내)',
    },
    question: {
      type: Type.STRING,
      description: '5학년 학생이 읽기 명확하고 정확한 문제 본문',
    },
    choices: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description:
        '객관식(multiple_choice)일 때만 4개의 보기 제공. 단답형(short_answer)일 때는 빈 배열 []',
    },
    correctChoiceIndex: {
      type: Type.INTEGER,
      description: '객관식일 때 정답 인덱스 (0~3). 단답형일 때는 -1',
    },
    correctAnswerText: {
      type: Type.STRING,
      description:
        '정답 텍스트. 객관식이면 정답 보기 텍스트와 일치, 단답형이면 정확한 모범 답안',
    },
    acceptedAnswers: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description:
        '단답형일 때 정답으로 인정할 띄어쓰기/단위 변형 답안 목록 (최대 4개)',
    },
    hint: {
      type: Type.STRING,
      description: '정답을 바로 알려주지 않고 생각의 방향을 짚어주는 1줄 힌트',
    },
    solution: {
      type: Type.OBJECT,
      properties: {
        summary: {
          type: Type.STRING,
          description: '핵심 한 줄 풀이 결론',
        },
        steps: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              stepTitle: {
                type: Type.STRING,
                description: '예: 1단계: 구하려는 것 찾기',
              },
              explanation: {
                type: Type.STRING,
                description: '5학년 학생이 이해하기 쉬운 친절한 단계 설명',
              },
              formulaOrKey: {
                type: Type.STRING,
                description: '핵심 식, 계산 과정, 또는 중요 문장 (선택)',
              },
            },
            required: ['stepTitle', 'explanation'],
          },
          description: '3단계로 구성된 간결하고 정확한 상세 풀이 과정',
        },
        commonMistake: {
          type: Type.STRING,
          description: '5학년 학생들이 이 문제에서 자주 하는 실수와 주의할 점',
        },
        conceptTip: {
          type: Type.STRING,
          description: '시험에 꼭 나오는 핵심 개념 한 줄 정리',
        },
      },
      required: ['summary', 'steps', 'commonMistake', 'conceptTip'],
    },
  },
  required: [
    'id',
    'type',
    'difficulty',
    'conceptTag',
    'question',
    'choices',
    'correctChoiceIndex',
    'correctAnswerText',
    'acceptedAnswers',
    'hint',
    'solution',
  ],
};

app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

app.post('/api/quiz/generate', async (req, res) => {
  try {
    const {
      subjectLabel,
      semester,
      unitTitle,
      keyTopics = [],
      customFocus = '',
      questionCount = 5,
      difficulty = '단원 마무리',
      questionFormat = 'mixed',
    } = req.body ?? {};

    if (!subjectLabel || !unitTitle) {
      return res.status(400).json({ error: '과목과 단원 정보를 입력해 주세요.' });
    }

    const safeCount = Math.min(Math.max(Number(questionCount) || 5, 3), 10);
    const ai = getAiClient();

    const formatInstruction =
      questionFormat === 'multiple_choice'
        ? '모든 문항은 4지선다 객관식(multiple_choice)으로 출제하세요.'
        : `전체 ${safeCount}문항 중 약 70%는 4지선다 객관식(multiple_choice), 약 30%(최소 1~2문제)는 단답형(short_answer)으로 출제하세요. 단답형은 답이 1~2단어나 숫자/분수로 명확하게 떨어지도록 내세요.`;

    const prompt = `대한민국 초등학교 5학년 교육과정(2022 개정 교육과정 기준)에 맞춰 단원 마무리 개념 복습 퀴즈를 출제해 주세요.

- 과목: 5학년 ${subjectLabel}
- 학기: ${semester || '전체'}
- 단원명: ${unitTitle}
- 핵심 학습 요소: ${Array.isArray(keyTopics) && keyTopics.length > 0 ? keyTopics.join(', ') : unitTitle}
${customFocus ? `- 학생이 추가로 집중하고 싶은 내용: ${customFocus}` : ''}
- 문항 수: 정확히 ${safeCount}문제
- 목표 난이도: ${difficulty}
- 출제 형식: ${formatInstruction}

출제 원칙:
1. 초등학교 5학년 수준에 정확히 맞고, 교육과정 범위 밖(중학교 개념 등)을 넘지 마세요.
2. 수학 문제는 계산 검산을 반드시 거쳐 보기와 정답, 풀이 과정에 오차가 없도록 정확히 작성하세요. 분수는 '3/4' 또는 '1과 2/5'처럼 명확하게 표기하세요.
3. 과학·사회·국어·영어는 단순 암기보다 핵심 원리와 이유를 이해했는지 확인하는 단원 마무리 문항으로 구성하세요.
4. 모든 문제마다 5학년 학생이 혼자 읽고도 완전히 이해할 수 있도록 3단계 상세 풀이(solution.steps), 자주 하는 실수(commonMistake), 핵심 개념 팁(conceptTip)을 간결하고 명확하게 작성하세요.
5. 단원 핵심 개념 요약(coreConcepts)은 이 단원에서 꼭 기억해야 할 핵심 개념 3가지를 정리해 주세요.`;

    const response = await generateWithResilience(ai, {
      contents: prompt,
      systemInstruction:
        '당신은 대한민국 초등학교 5학년 전담 베테랑 교사입니다. 개념 이해를 돕는 정확한 단원 마무리 문제와 친절하고 논리적인 단계별 풀이를 JSON으로 생성합니다.',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          quizTitle: {
            type: Type.STRING,
            description: '예: [수학 5-1] 4단원 약분과 통분 마무리 퀴즈',
          },
          coreConcepts: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                summary: { type: Type.STRING },
                keyPoint: { type: Type.STRING },
              },
              required: ['title', 'summary', 'keyPoint'],
            },
          },
          questions: {
            type: Type.ARRAY,
            items: QUESTION_SCHEMA,
          },
        },
        required: ['quizTitle', 'coreConcepts', 'questions'],
      },
    });

    const rawText = (response.text ?? '{}').trim();
    const parsed = JSON.parse(rawText);

    if (!Array.isArray(parsed.questions) || parsed.questions.length === 0) {
      throw new Error('문제를 생성하지 못했습니다. 다시 시도해 주세요.');
    }

    const normalizedQuestions = parsed.questions.map(
      (q: Record<string, unknown>, idx: number) => {
        const choices = Array.isArray(q.choices) ? q.choices.map(String) : [];
        const isMc = q.type === 'multiple_choice' && choices.length >= 2;
        const correctIdx =
          isMc && typeof q.correctChoiceIndex === 'number'
            ? Math.min(Math.max(q.correctChoiceIndex, 0), choices.length - 1)
            : undefined;
        const correctText =
          isMc && correctIdx !== undefined
            ? choices[correctIdx]
            : String(q.correctAnswerText ?? '');

        return {
          ...q,
          id: String(q.id || `q-${Date.now()}-${idx}`),
          type: isMc ? 'multiple_choice' : 'short_answer',
          choices: isMc ? choices : undefined,
          correctChoiceIndex: correctIdx,
          correctAnswerText: correctText,
          acceptedAnswers: Array.isArray(q.acceptedAnswers)
            ? q.acceptedAnswers.map(String)
            : [correctText],
        };
      }
    );

    res.json({
      quizTitle: parsed.quizTitle || `${subjectLabel} · ${unitTitle} 단원 마무리 퀴즈`,
      coreConcepts: Array.isArray(parsed.coreConcepts) ? parsed.coreConcepts : [],
      questions: normalizedQuestions,
    });
  } catch (err) {
    handleGeminiError(res, err, '퀴즈를 생성하는 중 문제가 발생했습니다.');
  }
});

app.post('/api/quiz/clarify', async (req, res) => {
  try {
    const {
      subjectLabel,
      unitTitle,
      question,
      userWrongAnswer,
      followUpPrompt,
    } = req.body ?? {};
    if (!question || !followUpPrompt) {
      return res.status(400).json({ error: '질문 내용이 필요합니다.' });
    }

    const ai = getAiClient();
    const prompt = `초등학교 5학년 학생이 다음 문제 풀이를 보다가 추가 질문을 했습니다.

- 과목/단원: 5학년 ${subjectLabel || ''} · ${unitTitle || ''}
- 문제: ${question.question}
- 정답: ${question.correctAnswerText}
${userWrongAnswer ? `- 학생이 고른 답: ${userWrongAnswer}` : ''}
- 기존 풀이 요약: ${question.solution?.summary || ''}
- 학생의 질문: ${followUpPrompt}

5학년 눈높이에 맞춰 다정하고 명확하게 설명해 주세요. 왜 그렇게 되는지 쉬운 일상 예시나 작은 숫자 예시를 들어 설명하고, 마지막에 기억할 체크 포인트를 알려주세요.`;

    const response = await generateWithResilience(ai, {
      contents: prompt,
      systemInstruction:
        '당신은 초등학교 5학년 학생의 눈높이에 맞춰 개념을 쉽게 풀어주는 다정한 선생님입니다.',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          simpleExplanation: {
            type: Type.STRING,
            description: '학생의 질문에 대한 쉽고 친절한 핵심 답변 (3~4문장)',
          },
          example: {
            type: Type.STRING,
            description: '이해를 돕는 쉬운 비유나 더 작은 숫자로 든 예시',
          },
          checkPoint: {
            type: Type.STRING,
            description: '다음에 비슷한 문제를 풀 때 꼭 확인할 한 가지 포인트',
          },
        },
        required: ['simpleExplanation', 'example', 'checkPoint'],
      },
    });

    const parsed = JSON.parse((response.text ?? '{}').trim());
    res.json(parsed);
  } catch (err) {
    handleGeminiError(res, err, '추가 설명을 불러오는 중 오류가 발생했습니다.');
  }
});

app.post('/api/quiz/twin', async (req, res) => {
  try {
    const { subjectLabel, unitTitle, originalQuestion } = req.body ?? {};
    if (!originalQuestion) {
      return res.status(400).json({ error: '원본 문제 정보가 필요합니다.' });
    }

    const ai = getAiClient();
    const prompt = `초등학교 5학년 학생이 틀린 아래 문제와 핵심 개념은 같지만, 숫자나 상황·문장을 새롭게 바꾼 "쌍둥이 복습 문제" 1문제를 만들어 주세요.

- 과목/단원: 5학년 ${subjectLabel || ''} · ${unitTitle || ''}
- 세부 개념: ${originalQuestion.conceptTag || ''}
- 기존 문제: ${originalQuestion.question}
- 기존 정답: ${originalQuestion.correctAnswerText}

조건:
1. 기존 문제를 그대로 베끼지 말고 숫자·대상·상황을 바꾼 새로운 문제로 만드세요.
2. 4지선다 객관식(multiple_choice)으로 출제하여 학생이 바로 풀고 확인할 수 있게 하세요.
3. 3단계 상세 풀이(solution)도 정확하게 작성하세요.`;

    const response = await generateWithResilience(ai, {
      contents: prompt,
      systemInstruction:
        '당신은 초등학교 5학년 오답 복습용 쌍둥이 문제를 출제하는 선생님입니다. 정확한 답과 단계별 풀이를 JSON으로 제공합니다.',
      responseSchema: QUESTION_SCHEMA,
    });

    const q = JSON.parse((response.text ?? '{}').trim());
    const choices = Array.isArray(q.choices) ? q.choices.map(String) : [];
    const correctIdx =
      choices.length >= 2 && typeof q.correctChoiceIndex === 'number'
        ? Math.min(Math.max(q.correctChoiceIndex, 0), choices.length - 1)
        : 0;

    res.json({
      ...q,
      id: `twin-${Date.now()}`,
      type: 'multiple_choice',
      choices,
      correctChoiceIndex: correctIdx,
      correctAnswerText: choices[correctIdx] ?? String(q.correctAnswerText ?? ''),
    });
  } catch (err) {
    handleGeminiError(res, err, '쌍둥이 문제를 생성하는 중 오류가 발생했습니다.');
  }
});

app.use('/api', (_req, res) => {
  res.status(404).json({ error: '요청한 API 경로를 찾을 수 없습니다.' });
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
