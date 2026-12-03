import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import type { Request, Response } from 'express';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const BASE_CACHE_DIR =
  process.env.NODE_ENV === 'production'
    ? path.join('/tmp', 'shatibiyyah-cache')
    : path.resolve(__dirname, '.cache');
const AUDIO_CACHE_DIR = path.join(BASE_CACHE_DIR, 'tts-audio');
const EXPLAIN_CACHE_DIR = path.join(BASE_CACHE_DIR, 'explanations');

const NEURAL_ARABIC_VOICES: Record<string, string> = {
  hamed: 'ar-SA-HamedNeural',
  shakir: 'ar-EG-ShakirNeural',
  zariyah: 'ar-SA-ZariyahNeural',
};

const GEMINI_VOICES = new Set(['Charon', 'Kore']);

// Lazily initialized Gemini client (v1beta supports Gemini 4 + thinkingConfig + responseSchema + Gemini 3.8 TTS)
let sharedGeminiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI {
  if (!sharedGeminiClient) {
    sharedGeminiClient = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      apiVersion: 'v1beta',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return sharedGeminiClient;
}

interface CachedAudio {
  base64: string;
  mimeType: string;
}

const MAX_MEMORY_ENTRIES = 160;
const memoryAudioCache = new Map<string, CachedAudio>();
const memoryExplainCache = new Map<string, unknown>();

function setMemoryAudioCache(key: string, value: CachedAudio) {
  if (memoryAudioCache.size >= MAX_MEMORY_ENTRIES) {
    const oldestKey = memoryAudioCache.keys().next().value;
    if (oldestKey) memoryAudioCache.delete(oldestKey);
  }
  memoryAudioCache.set(key, value);
}

async function readPersistentAudioCache(
  key: string,
  ext: 'mp3' | 'wav',
  mimeType: string
): Promise<CachedAudio | null> {
  const mem = memoryAudioCache.get(key);
  if (mem) return mem;
  try {
    const filePath = path.join(AUDIO_CACHE_DIR, `${key}.${ext}`);
    const buf = await fs.readFile(filePath);
    const entry: CachedAudio = { base64: buf.toString('base64'), mimeType };
    setMemoryAudioCache(key, entry);
    return entry;
  } catch {
    return null;
  }
}

async function writePersistentAudioCache(
  key: string,
  ext: 'mp3' | 'wav',
  entry: CachedAudio
): Promise<void> {
  setMemoryAudioCache(key, entry);
  try {
    await fs.mkdir(AUDIO_CACHE_DIR, { recursive: true });
    const filePath = path.join(AUDIO_CACHE_DIR, `${key}.${ext}`);
    await fs.writeFile(filePath, Buffer.from(entry.base64, 'base64'));
  } catch {
    // Non-fatal if cache directory is read-only
  }
}

async function readPersistentJsonCache<T>(key: string): Promise<T | null> {
  if (memoryExplainCache.has(key)) {
    return memoryExplainCache.get(key) as T;
  }
  try {
    const filePath = path.join(EXPLAIN_CACHE_DIR, `${key}.json`);
    const raw = await fs.readFile(filePath, 'utf8');
    const parsed = JSON.parse(raw) as T;
    memoryExplainCache.set(key, parsed);
    return parsed;
  } catch {
    return null;
  }
}

async function writePersistentJsonCache(key: string, data: unknown): Promise<void> {
  memoryExplainCache.set(key, data);
  try {
    await fs.mkdir(EXPLAIN_CACHE_DIR, { recursive: true });
    const filePath = path.join(EXPLAIN_CACHE_DIR, `${key}.json`);
    await fs.writeFile(filePath, JSON.stringify(data), 'utf8');
  } catch {
    // Non-fatal
  }
}

function sanitizeArabicForSsml(input: string): string {
  return input
    .replace(/ﷺ/g, ' صلى الله عليه وسلم ')
    .replace(/[﴿﴾«»❖۝◄←→•·]/g, ' ')
    .replace(/[—–]/g, '، ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function splitIntoSpeechChunks(text: string, maxLen = 280): string[] {
  if (text.length <= maxLen) return [text];

  const sentences = text.split(/(?<=[.،؛!؟])\s+/);
  const chunks: string[] = [];
  let current = '';

  for (const sentence of sentences) {
    if (!sentence.trim()) continue;
    if ((current + ' ' + sentence).trim().length <= maxLen) {
      current = (current ? `${current} ${sentence}` : sentence).trim();
    } else {
      if (current) chunks.push(current);
      if (sentence.length <= maxLen) {
        current = sentence.trim();
      } else {
        const words = sentence.split(/\s+/);
        let part = '';
        for (const word of words) {
          if ((part + ' ' + word).trim().length <= maxLen) {
            part = part ? `${part} ${word}` : word;
          } else {
            if (part) chunks.push(part);
            part = word;
          }
        }
        current = part;
      }
    }
  }
  if (current) chunks.push(current);
  return chunks.length > 0 ? chunks : [text];
}

// Serialize Edge TTS synthesis calls to prevent concurrent WebSocket resets
let neuralQueue: Promise<unknown> = Promise.resolve();

function enqueueNeuralTask<T>(task: () => Promise<T>): Promise<T> {
  const next = neuralQueue.then(task, task);
  neuralQueue = next.catch(() => {});
  return next;
}

async function synthesizeSingleNeuralChunk(
  chunkText: string,
  neuralVoiceShortName: string,
  rate: string
): Promise<Buffer> {
  const maxAttempts = 3;
  let lastError: unknown;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const tts = new MsEdgeTTS({
      connectionTimeoutMs: 12000,
      synthesisTimeoutMs: 25000,
    });
    try {
      await tts.setMetadata(
        neuralVoiceShortName,
        OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3
      );

      const { audioStream } = tts.toStream(chunkText, { rate });
      const buffers: Buffer[] = [];

      for await (const chunk of audioStream) {
        buffers.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
      }

      if (buffers.length === 0) {
        throw new Error('لم يتم استلام بيانات صوتية من الخادم.');
      }

      return Buffer.concat(buffers);
    } catch (err) {
      lastError = err;
      if (attempt < maxAttempts - 1) {
        await new Promise((resolve) => setTimeout(resolve, 450 * (attempt + 1)));
      }
    } finally {
      try {
        tts.close();
      } catch {
        // Ignore cleanup errors
      }
    }
  }

  throw lastError;
}

async function synthesizeNeuralArabicMp3(
  text: string,
  neuralVoiceShortName: string,
  mode: 'poetry' | 'story' | 'explain'
): Promise<string> {
  return enqueueNeuralTask(async () => {
    const cleanText = sanitizeArabicForSsml(text);
    const chunks = splitIntoSpeechChunks(cleanText, 280);
    const rate = mode === 'poetry' ? '-8%' : mode === 'story' ? '-4%' : '-3%';

    const audioBuffers: Buffer[] = [];
    for (const chunk of chunks) {
      const buf = await synthesizeSingleNeuralChunk(
        chunk,
        neuralVoiceShortName,
        rate
      );
      audioBuffers.push(buf);
    }

    return Buffer.concat(audioBuffers).toString('base64');
  });
}

interface ParsedApiError {
  httpStatus: number;
  code: string;
  userMessage: string;
}

function classifyGeminiError(err: unknown, contextLabel = 'الخدمة'): ParsedApiError {
  const rawMessage = err instanceof Error ? err.message : String(err);
  const numericStatus =
    typeof (err as { status?: unknown })?.status === 'number'
      ? (err as { status: number }).status
      : undefined;

  const isQuota =
    numericStatus === 429 ||
    rawMessage.includes('429') ||
    rawMessage.includes('RESOURCE_EXHAUSTED') ||
    rawMessage.toLowerCase().includes('quota');

  if (isQuota) {
    return {
      httpStatus: 429,
      code: 'QUOTA_EXHAUSTED',
      userMessage: `تم بلوغ الحد اليومي المجاني لـ${contextLabel}. يمكنك ترقية مفتاح API في Settings > Secrets لزيادة الحصة.`,
    };
  }

  const isAuth =
    numericStatus === 401 ||
    numericStatus === 403 ||
    rawMessage.includes('PERMISSION_DENIED') ||
    rawMessage.includes('API_KEY_INVALID');

  if (isAuth) {
    return {
      httpStatus: 403,
      code: 'API_KEY_ERROR',
      userMessage: 'يرجى التحقق من مفتاح Gemini API في لوحة Settings > Secrets.',
    };
  }

  const isUnavailable =
    numericStatus === 503 ||
    rawMessage.includes('503') ||
    rawMessage.includes('UNAVAILABLE') ||
    rawMessage.toLowerCase().includes('high demand');

  if (isUnavailable) {
    return {
      httpStatus: 503,
      code: 'SERVICE_BUSY',
      userMessage: `خدمة ${contextLabel} تشهد ضغطاً مؤقتاً حالياً، يرجى إعادة المحاولة بعد بضع ثوانٍ.`,
    };
  }

  return {
    httpStatus: 502,
    code: 'UPSTREAM_ERROR',
    userMessage: `تعذّر إتمام طلب ${contextLabel} حالياً، يرجى المحاولة مرة أخرى.`,
  };
}

async function synthesizeGeminiWav(
  text: string,
  voiceName: string,
  mode: 'poetry' | 'story' | 'explain'
): Promise<string> {
  const styleMap: Record<string, string> = {
    poetry:
      'Dignified, melodious classical Arabic poetry recitation with clear diacritics, measured poetic cadence, and warm scholarly reverence.',
    story:
      'Warm, expressive Modern Standard Arabic educational storyteller, clear articulation, calm scholarly pacing suitable for teaching classical Islamic heritage.',
    explain:
      'Clear, friendly, articulate Arabic teacher explaining Quranic recitation rules slowly and clearly with natural pauses.',
  };

  const modelsToTry = ['gemini-3.8-flash-tts', 'gemini-3.8-flash-lite-tts'];
  let lastErr: unknown;

  for (const model of modelsToTry) {
    try {
      const response = await getGeminiClient().models.generateContent({
        model,
        contents: [
          {
            role: 'user',
            parts: [
              {
                text,
                speechMetadata: {
                  style: styleMap[mode],
                },
              },
            ],
          },
        ],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName },
            },
          },
        },
      });

      const base64Audio =
        response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;

      if (!base64Audio) {
        throw new Error('لم يُرجع نموذج الصوت بيانات صوتية صالحة.');
      }
      return base64Audio;
    } catch (err) {
      lastErr = err;
      const classified = classifyGeminiError(err, 'صوت Gemini');
      if (classified.code !== 'QUOTA_EXHAUSTED') {
        throw err;
      }
    }
  }

  throw lastErr;
}

const SHATIBIYYAH_SYSTEM_INSTRUCTION = `أنت عالم متخصص ومعلّم ميسّر في علم القراءات السبع ومنظومة الشاطبية (حرز الأماني ووجه التهاني للإمام القاسم الشاطبي).
تلتزم بدقة رموز الشاطبية المعتمدة:
- الرموز الفردية: أبج (نافع، قالون، ورش)، دهز (ابن كثير، البزي، قنبل)، حطي (أبو عمرو، الدوري، السوسي)، كلم (ابن عامر، هشام، ابن ذكوان)، نصع (عاصم، شعبة، حفص)، فضق (حمزة، خلف، خلاد)، رست (الكسائي، أبو الحارث، الدوري).
- الرموز الجماعية الحرفية: ث (الكوفيون الثلاثة)، خ (الستة غير نافع)، ذ (الكوفيون وابن عامر)، ظ (الكوفيون وابن كثير)، غ (الكوفيون وأبو عمرو)، ش (حمزة والكسائي).
- الرموز الكلمية: صحبة (حمزة والكسائي وشعبة)، صحاب (حمزة والكسائي وحفص)، عمّ (نافع وابن عامر)، سما (نافع وابن كثير وأبو عمرو)، حق (ابن كثير وأبو عمرو)، نفر (ابن كثير وأبو عمرو وابن عامر)، حرمي (نافع وابن كثير)، حصن (نافع والكوفيون).
اكتب دائماً بلغة عربية فصحى ميسّرة وواضحة وممتعة للمتعلمين، بدون حشو، مع دقة علمية كاملة في نسبة القراءات والأمثلة القرآنية.`;

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // 1. Arabic TTS Endpoint (Neural Arabic + Optional Gemini TTS)
  app.post('/api/tts', async (req: Request, res: Response) => {
    try {
      const rawText = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
      const requestedVoice =
        typeof req.body?.voice === 'string' ? req.body.voice : 'hamed';
      const mode: 'poetry' | 'story' | 'explain' =
        req.body?.mode === 'poetry' || req.body?.mode === 'story' || req.body?.mode === 'explain'
          ? req.body.mode
          : 'story';

      if (!rawText) {
        res.status(400).json({ code: 'EMPTY_TEXT', error: 'النص المطلوب تحويله إلى صوت فارغ.' });
        return;
      }

      if (rawText.length > 2200) {
        res.status(400).json({ code: 'TEXT_TOO_LONG', error: 'النص طويل جداً للطلب الصوتي الواحد.' });
        return;
      }

      const isGeminiVoice = GEMINI_VOICES.has(requestedVoice);
      const neuralVoiceName = NEURAL_ARABIC_VOICES[requestedVoice] || NEURAL_ARABIC_VOICES.hamed;
      const normalizedVoiceKey = isGeminiVoice
        ? `gemini-${requestedVoice}`
        : `neural-v2-${neuralVoiceName}`;
      const ext: 'mp3' | 'wav' = isGeminiVoice ? 'wav' : 'mp3';
      const mimeType = isGeminiVoice ? 'audio/wav' : 'audio/mpeg';

      const cacheKey = crypto
        .createHash('sha256')
        .update(`${normalizedVoiceKey}|${mode}|${rawText}`)
        .digest('hex');

      const cached = await readPersistentAudioCache(cacheKey, ext, mimeType);
      if (cached) {
        res.json({ audioBase64: cached.base64, mimeType: cached.mimeType, cached: true });
        return;
      }

      if (isGeminiVoice) {
        if (!process.env.GEMINI_API_KEY) {
          res.status(503).json({
            code: 'MISSING_KEY',
            error: 'مفتاح Gemini API غير مهيأ حالياً. اختر صوت «حامد العربي الفصيح».',
          });
          return;
        }
        const wavBase64 = await synthesizeGeminiWav(rawText, requestedVoice, mode);
        await writePersistentAudioCache(cacheKey, 'wav', { base64: wavBase64, mimeType: 'audio/wav' });
        res.json({ audioBase64: wavBase64, mimeType: 'audio/wav', cached: false });
        return;
      }

      const mp3Base64 = await synthesizeNeuralArabicMp3(rawText, neuralVoiceName, mode);
      await writePersistentAudioCache(cacheKey, 'mp3', { base64: mp3Base64, mimeType: 'audio/mpeg' });
      res.json({ audioBase64: mp3Base64, mimeType: 'audio/mpeg', cached: false });
    } catch (err) {
      const isGeminiReq = GEMINI_VOICES.has(String(req.body?.voice || ''));
      if (isGeminiReq) {
        const classified = classifyGeminiError(err, 'صوت Gemini');
        res.status(classified.httpStatus).json({
          code: classified.code,
          error: classified.userMessage,
        });
        return;
      }

      console.warn('Neural Arabic TTS error:', err instanceof Error ? err.message : err);
      res.status(502).json({
        code: 'NEURAL_TTS_ERROR',
        error: 'تعذّر توليد الصوت العربي الآن، يرجى الضغط على تشغيل للمحاولة مرة أخرى.',
      });
    }
  });

function safeJsonParse(raw: string): Record<string, unknown> {
  const trimmed = raw.trim();
  const withoutFences = trimmed
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  return JSON.parse(withoutFences) as Record<string, unknown>;
}

async function generateStructuredArabicJson(
  prompt: string,
  responseSchema: Record<string, unknown>
): Promise<Record<string, unknown>> {
  const modelsToTry = ['gemini-4-hydrogen', 'gemini-3.1-flash-lite'];
  let lastErr: unknown;

  for (const model of modelsToTry) {
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        const config: Record<string, unknown> = {
          systemInstruction: SHATIBIYYAH_SYSTEM_INSTRUCTION,
          responseMimeType: 'application/json',
          responseSchema,
        };
        if (model === 'gemini-4-hydrogen') {
          config.thinkingConfig = { thinkingLevel: ThinkingLevel.LOW };
        }

        const response = await getGeminiClient().models.generateContent({
          model,
          contents: prompt,
          config,
        });

        const text = response.text ?? '';
        if (!text.trim()) {
          throw new Error(`Empty JSON response from ${model}`);
        }
        return safeJsonParse(text);
      } catch (err) {
        lastErr = err;
        const msg = err instanceof Error ? err.message : String(err);
        if (msg.includes('API_KEY_INVALID') || msg.includes('PERMISSION_DENIED')) {
          throw err;
        }
        const isTransient = msg.includes('503') || msg.includes('UNAVAILABLE');
        if (isTransient && attempt < 2) {
          await new Promise((r) => setTimeout(r, 900));
          continue;
        }
        console.warn(`Explain generation failed on ${model}:`, msg);
        break;
      }
    }
  }

  throw lastErr;
}

  // 2. Scholarly Verse-by-Verse Explanation Endpoint (Disk-Cached Forever per Verse 1..1173)
  app.post('/api/explain/verse', async (req: Request, res: Response) => {
    try {
      const verseNumber = Number(req.body?.verseNumber);
      const sadr = typeof req.body?.sadr === 'string' ? req.body.sadr.trim() : '';
      const ajuz = typeof req.body?.ajuz === 'string' ? req.body.ajuz.trim() : '';
      const chapterTitle =
        typeof req.body?.chapterTitle === 'string' ? req.body.chapterTitle.trim() : '';
      const prevVerse = typeof req.body?.prevVerse === 'string' ? req.body.prevVerse.trim() : '';
      const nextVerse = typeof req.body?.nextVerse === 'string' ? req.body.nextVerse.trim() : '';

      if (!Number.isInteger(verseNumber) || verseNumber < 1 || verseNumber > 1173 || !sadr || !ajuz) {
        res.status(400).json({ error: 'بيانات البيت غير مكتملة.' });
        return;
      }

      const cacheKey = `verse-v1-${verseNumber}`;
      const cached = await readPersistentJsonCache<Record<string, unknown>>(cacheKey);
      if (cached) {
        res.json({ ...cached, cached: true });
        return;
      }

      if (!process.env.GEMINI_API_KEY) {
        res.status(503).json({
          error: 'مفتاح GEMINI_API_KEY غير مهيأ لتوليد شرح البيت.',
        });
        return;
      }

      const prompt = [
        `اشرح البيت رقم ${verseNumber} من منظومة الشاطبية ضمن (${chapterTitle}):`,
        prevVerse ? `البيت السابق للسياق: ${prevVerse}` : '',
        `البيت المطلوب شرحه: ${sadr}  ***  ${ajuz}`,
        nextVerse ? `البيت التالي للسياق: ${nextVerse}` : '',
        'قدّم شرحاً ميسّراً دقيقاً يشمل: المعنى المبسط، الخلاصة التطبيقية للقراءة، مثالاً قرآنياً قصيراً إن انطبق، معاني المفردات الصعبة، واستخراج رموز القراء الموجودة في هذا البيت بدقة.',
      ]
        .filter(Boolean)
        .join('\n');

      const parsed = await generateStructuredArabicJson(prompt, {
        type: Type.OBJECT,
        properties: {
          simpleExplanation: {
            type: Type.STRING,
            description: 'شرح واضح ومبسط لمعنى البيت وأحكامه بلغة عربية سهلة في 2-3 جمل.',
          },
          practicalTakeaway: {
            type: Type.STRING,
            description: 'خلاصة عملية قصيرة (جملة أو جملتان) تبيّن كيف يُطبَّق البيت عند التلاوة.',
          },
          quranicExample: {
            type: Type.STRING,
            description: 'مثال قرآني قصير يوضح القاعدة في البيت، أو نص فارغ إذا كان البيت تمهيدياً.',
          },
          glossary: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                term: { type: Type.STRING },
                meaning: { type: Type.STRING },
              },
              required: ['term', 'meaning'],
            },
            description: 'أهم 2-4 مفردات غريبة أو مصطلحات في البيت ومعانيها.',
          },
          symbolsInVerse: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                symbol: { type: Type.STRING, description: 'الرمز والكلمة التي ورد فيها مثل: ن (ناصر) أو سما' },
                represents: { type: Type.STRING, description: 'اسم القارئ أو القراء الذين يرمز إليهم' },
                category: { type: Type.STRING, description: 'واحدة من: فردي أو جماعي أو صريح' },
              },
              required: ['symbol', 'represents', 'category'],
            },
            description: 'رموز القراء المذكورة في هذا البيت فقط (مصفوفة فارغة إن لم توجد رموز).',
          },
        },
        required: ['simpleExplanation', 'practicalTakeaway', 'glossary', 'symbolsInVerse'],
      });

      await writePersistentJsonCache(cacheKey, parsed);
      res.json({ ...parsed, cached: false });
    } catch (err) {
      const classified = classifyGeminiError(err, 'شرح الأبيات');
      console.error('Explain verse endpoint error:', err instanceof Error ? err.message : err);
      res.status(classified.httpStatus).json({ error: classified.userMessage, code: classified.code });
    }
  });

  // 3. Scholarly Chapter Story & Rules Generator Endpoint (Disk-Cached Forever per Chapter 1..78)
  app.post('/api/explain/chapter', async (req: Request, res: Response) => {
    try {
      const chapterId = typeof req.body?.chapterId === 'string' ? req.body.chapterId.trim() : '';
      const chapterTitle =
        typeof req.body?.chapterTitle === 'string' ? req.body.chapterTitle.trim() : '';
      const verseRange =
        typeof req.body?.verseRange === 'string' ? req.body.verseRange.trim() : '';
      const sampleVerses = Array.isArray(req.body?.sampleVerses)
        ? req.body.sampleVerses.slice(0, 12).map(String)
        : [];

      if (!chapterId || !chapterTitle) {
        res.status(400).json({ error: 'بيانات الفصل غير مكتملة.' });
        return;
      }

      const safeId = chapterId.replace(/[^a-zA-Z0-9_-]/g, '');
      const cacheKey = `chapter-v1-${safeId}`;
      const cached = await readPersistentJsonCache<Record<string, unknown>>(cacheKey);
      if (cached) {
        res.json({ ...cached, cached: true });
        return;
      }

      if (!process.env.GEMINI_API_KEY) {
        res.status(503).json({
          error: 'مفتاح GEMINI_API_KEY غير مهيأ لتوليد قصة الفصل.',
        });
        return;
      }

      const prompt = [
        `أعدّ قصة تعليمية شيّقة وشرحاً ميسّراً لباب «${chapterTitle}» (${verseRange}) من منظومة الشاطبية.`,
        sampleVerses.length > 0 ? `نماذج من أبيات الباب:\n${sampleVerses.join('\n')}` : '',
        'اجعل القصة قريبة من القارئ، مقسمة إلى 3 مشاهد قصيرة ممتعة، مع خلاصة مبسطة، و3-4 قواعد أساسية، وسؤالين لاختبار الفهم.',
      ]
        .filter(Boolean)
        .join('\n');

      const parsed = await generateStructuredArabicJson(prompt, {
        type: Type.OBJECT,
        properties: {
          storyTitle: { type: Type.STRING },
          storyIntro: { type: Type.STRING },
          storyScenes: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                sceneTitle: { type: Type.STRING },
                narration: { type: Type.STRING },
                lessonCue: { type: Type.STRING },
              },
              required: ['sceneTitle', 'narration', 'lessonCue'],
            },
          },
          simplifiedSummary: { type: Type.STRING },
          keyPrinciples: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          quiz: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                question: { type: Type.STRING },
                options: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                correctIndex: { type: Type.INTEGER },
                explanation: { type: Type.STRING },
              },
              required: ['question', 'options', 'correctIndex', 'explanation'],
            },
          },
        },
        required: [
          'storyTitle',
          'storyIntro',
          'storyScenes',
          'simplifiedSummary',
          'keyPrinciples',
          'quiz',
        ],
      });

      await writePersistentJsonCache(cacheKey, parsed);
      res.json({ ...parsed, cached: false });
    } catch (err) {
      const classified = classifyGeminiError(err, 'شرح الفصل');
      console.error('Explain chapter endpoint error:', err instanceof Error ? err.message : err);
      res.status(classified.httpStatus).json({ error: classified.userMessage, code: classified.code });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
