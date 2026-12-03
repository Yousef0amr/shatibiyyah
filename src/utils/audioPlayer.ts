export type VoiceOption = 'hamed' | 'shakir' | 'zariyah' | 'Charon' | 'Kore';
export type NarrationMode = 'story' | 'poetry' | 'explain';

export const VOICE_OPTIONS: { id: VoiceOption; label: string }[] = [
  { id: 'hamed', label: 'حامد · صوت فصيح وقور' },
  { id: 'shakir', label: 'شاكر · صوت عربي دافئ' },
  { id: 'zariyah', label: 'زارية · صوت تعليمي واضح' },
  { id: 'Charon', label: 'Gemini · راوٍ وقور' },
  { id: 'Kore', label: 'Gemini · صوت تعليمي' },
];

export class TtsRequestError extends Error {
  code: string;
  status: number;

  constructor(message: string, code: string, status: number) {
    super(message);
    this.name = 'TtsRequestError';
    this.code = code;
    this.status = status;
  }
}

const clientAudioCache = new Map<string, string>();
const inFlightRequests = new Map<string, Promise<string>>();

export async function fetchArabicNarrationUrl(
  text: string,
  voice: VoiceOption = 'hamed',
  mode: NarrationMode = 'story',
  signal?: AbortSignal
): Promise<string> {
  const key = `${voice}|${mode}|${text}`;
  const cached = clientAudioCache.get(key);
  if (cached) {
    return cached;
  }

  const existing = inFlightRequests.get(key);
  if (existing && !signal) {
    return existing;
  }

  const requestPromise = (async () => {
    const response = await fetch('/api/tts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, voice, mode }),
      signal,
    });

    const payload = (await response.json().catch(() => ({}))) as {
      audioBase64?: string;
      mimeType?: string;
      code?: string;
      error?: string;
    };

    if (!response.ok || !payload.audioBase64) {
      throw new TtsRequestError(
        payload.error || 'تعذّر توليد السرد الصوتي في الوقت الحالي.',
        payload.code || 'TTS_ERROR',
        response.status
      );
    }

    const binaryString = atob(payload.audioBase64);
    const bytes = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }
    const blob = new Blob([bytes], { type: payload.mimeType || 'audio/mpeg' });
    const objectUrl = URL.createObjectURL(blob);
    clientAudioCache.set(key, objectUrl);
    return objectUrl;
  })();

  if (!signal) {
    inFlightRequests.set(key, requestPromise);
  }

  try {
    return await requestPromise;
  } finally {
    inFlightRequests.delete(key);
  }
}

export function prefetchArabicNarration(
  text: string,
  voice: VoiceOption = 'hamed',
  mode: NarrationMode = 'story'
): void {
  const key = `${voice}|${mode}|${text}`;
  if (clientAudioCache.has(key) || inFlightRequests.has(key)) return;
  void fetchArabicNarrationUrl(text, voice, mode).catch(() => {
    // Silent background prefetch
  });
}
