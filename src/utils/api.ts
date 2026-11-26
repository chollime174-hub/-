export async function postJson<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  const rawText = await res.text();
  let parsed: Record<string, unknown> | null = null;

  if (rawText) {
    try {
      parsed = JSON.parse(rawText) as Record<string, unknown>;
    } catch {
      parsed = null;
    }
  }

  if (!res.ok) {
    const serverError =
      parsed && typeof parsed.error === 'string'
        ? parsed.error
        : parsed &&
          typeof parsed.error === 'object' &&
          parsed.error !== null &&
          typeof (parsed.error as Record<string, unknown>).message === 'string'
        ? String((parsed.error as Record<string, unknown>).message)
        : null;

    if (serverError) {
      throw new Error(serverError);
    }

    if (res.status === 502 || res.status === 503 || res.status === 504) {
      throw new Error(
        'AI 서버가 일시적으로 바쁘거나 응답 시간이 초과되었습니다. 잠시 후 다시 시도해 주세요.'
      );
    }

    throw new Error(
      `요청을 처리하지 못했습니다 (상태 코드 ${res.status}). 잠시 후 다시 시도해 주세요.`
    );
  }

  if (!parsed) {
    throw new Error(
      '서버에서 올바른 응답을 받지 못했습니다. 잠시 후 다시 시도해 주세요.'
    );
  }

  return parsed as T;
}
