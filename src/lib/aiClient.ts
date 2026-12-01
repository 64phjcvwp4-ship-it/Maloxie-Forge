export async function postAiJson<T>(
  url: string,
  payload: unknown,
  fallbackError: string,
): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  const contentType = res.headers.get('content-type') || '';
  const rawText = await res.text();

  if (!contentType.includes('application/json')) {
    if (rawText.trimStart().startsWith('<')) {
      throw new Error(
        'The AI endpoint returned HTML instead of JSON. Reload the preview or verify the backend server and GEMINI_API_KEY in Settings > Secrets.',
      );
    }
    throw new Error(rawText || `${fallbackError} (HTTP ${res.status})`);
  }

  let data: Record<string, unknown>;
  try {
    data = JSON.parse(rawText) as Record<string, unknown>;
  } catch {
    throw new Error(`${fallbackError} (invalid JSON response)`);
  }

  if (!res.ok) {
    throw new Error(
      typeof data.error === 'string' && data.error ? data.error : `${fallbackError} (HTTP ${res.status})`,
    );
  }

  return data as T;
}
