import verseAudio from '../data/verseAudio.json';

/**
 * Human recitation of the Shatibiyyah matn (Sheikh Abdul Rashid Sufi, archive.org).
 *
 * Every verse is stored as an exact byte range of MPEG frames inside one chapter
 * recording: [fileNumber, firstByte, lastByte, durationSec]. The ranges were computed
 * offline (pause detection + speech-recognition check of each verse's opening words)
 * and snapped to MP3 frame boundaries. The browser downloads only those bytes and
 * plays them as a standalone clip, so playback never depends on the browser's
 * (inaccurate) seeking inside variable-bitrate MP3 files.
 */
type VerseSlice = [file: number, firstByte: number, lastByte: number, duration: number];

const slices = verseAudio.verses as VerseSlice[];

export const RECITER_NAME = verseAudio.reciter;
export const RECITATION_SOURCE_URL = verseAudio.source;

function fileUrl(file: number): string {
  return `${verseAudio.baseUrl}${String(file).padStart(3, '0')}${verseAudio.fileSuffix}`;
}

const clipCache = new Map<number, Promise<string>>();

/** Resolves to an object URL holding just this verse's audio. */
function loadVerseClip(verseNumber: number): Promise<string> {
  let pending = clipCache.get(verseNumber);
  if (!pending) {
    const slice = slices[verseNumber - 1];
    if (!slice) return Promise.reject(new Error('لا يوجد تسجيل لهذا البيت.'));
    const [file, firstByte, lastByte] = slice;
    pending = fetch(fileUrl(file), { headers: { Range: `bytes=${firstByte}-${lastByte}` } })
      .then(async (res) => {
        if (res.status !== 206) {
          // A full-file (200) answer would play the whole chapter; refuse it.
          throw new Error(`HTTP ${res.status}`);
        }
        const blob = await res.blob();
        return URL.createObjectURL(new Blob([blob], { type: 'audio/mpeg' }));
      })
      .catch((err) => {
        clipCache.delete(verseNumber);
        console.warn('Verse recitation download failed:', err);
        throw new Error('تعذّر تحميل تسجيل التلاوة. تحقق من اتصال الإنترنت ثم أعد المحاولة.');
      });
    clipCache.set(verseNumber, pending);
  }
  return pending;
}

export function prefetchVerseRecitation(verseNumber: number): void {
  if (slices[verseNumber - 1]) void loadVerseClip(verseNumber).catch(() => {});
}

export function getVerseDuration(verseNumber: number): number {
  return slices[verseNumber - 1]?.[3] ?? 0;
}

export interface VersePlayback {
  /** Resolves when the verse finishes or is stopped; rejects if it cannot load or play. */
  done: Promise<void>;
  stop: () => void;
  duration: number;
}

let currentStop: (() => void) | null = null;

export function stopVerseRecitation(): void {
  currentStop?.();
}

export function playVerseRecitation(
  verseNumber: number,
  options: { playbackRate?: number; onProgress?: (elapsed: number) => void } = {}
): VersePlayback {
  stopVerseRecitation();

  let stopped = false;
  let audio: HTMLAudioElement | null = null;
  let resolveDone!: () => void;
  const finished = new Promise<void>((resolve) => {
    resolveDone = resolve;
  });

  const stop = () => {
    if (stopped) return;
    stopped = true;
    if (currentStop === stop) currentStop = null;
    if (audio) {
      audio.pause();
      audio.ontimeupdate = null;
      audio.onended = null;
    }
    resolveDone();
  };
  currentStop = stop;

  const started = loadVerseClip(verseNumber).then(async (url) => {
    if (stopped) return;
    audio = new Audio(url);
    audio.playbackRate = options.playbackRate ?? 1;
    audio.ontimeupdate = () => options.onProgress?.(audio?.currentTime ?? 0);
    audio.onended = stop;
    await audio.play();
    // Warm the cache so "next verse" starts instantly.
    prefetchVerseRecitation(verseNumber + 1);
  });

  return {
    done: Promise.all([started, finished]).then(() => undefined),
    stop,
    duration: getVerseDuration(verseNumber),
  };
}
