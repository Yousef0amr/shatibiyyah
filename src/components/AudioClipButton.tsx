import { useEffect, useState } from 'react';
import { Loader2, Square, Volume2 } from 'lucide-react';
import { fetchArabicNarrationUrl, NarrationMode } from '../utils/audioPlayer';
import { playVerseRecitation, stopVerseRecitation } from '../utils/verseRecitation';

// Shared singleton tracker so only one audio clip speaks at a time
let activeAudioElement: HTMLAudioElement | null = null;
let activeStopCallback: (() => void) | null = null;

function stopGlobalClip() {
  stopVerseRecitation();
  if (activeAudioElement) {
    activeAudioElement.pause();
    activeAudioElement.onended = null;
    activeAudioElement = null;
  }
  if (activeStopCallback) {
    const cb = activeStopCallback;
    activeStopCallback = null;
    cb();
  }
}

type AudioClipButtonProps = {
  label: string;
  variant?: 'primary' | 'subtle';
} & (
  | { /** Human recitation of this verse of the matn. */ verseNumber: number; text?: never; mode?: never }
  | { /** Prose spoken by the narration voice. */ text: string; mode?: NarrationMode; verseNumber?: never }
);

export function AudioClipButton(props: AudioClipButtonProps) {
  const { label, variant = 'subtle' } = props;
  const [status, setStatus] = useState<'idle' | 'loading' | 'playing'>('idle');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (status === 'playing') {
        stopGlobalClip();
      }
    };
  }, [status]);

  const playVerse = async (verseNumber: number) => {
    const playback = playVerseRecitation(verseNumber);
    activeStopCallback = () => setStatus('idle');
    setStatus('playing');
    await playback.done;
    if (activeStopCallback) activeStopCallback = null;
    setStatus('idle');
  };

  const playNarration = async (text: string, mode: NarrationMode) => {
    const url = await fetchArabicNarrationUrl(text, mode);
    const audio = new Audio(url);
    activeAudioElement = audio;
    activeStopCallback = () => setStatus('idle');

    audio.onended = () => {
      if (activeAudioElement === audio) {
        activeAudioElement = null;
        activeStopCallback = null;
      }
      setStatus('idle');
    };

    setStatus('playing');
    await audio.play();
  };

  const play = async () => {
    setErrorMsg(null);
    stopGlobalClip();
    setStatus('loading');
    try {
      if (props.verseNumber !== undefined) {
        await playVerse(props.verseNumber);
      } else {
        await playNarration(props.text, props.mode ?? 'explain');
      }
    } catch (err) {
      setStatus('idle');
      setErrorMsg(err instanceof Error ? err.message : 'تعذّر تشغيل الصوت حالياً.');
    }
  };

  const handleClick = () => {
    if (status === 'playing') {
      stopGlobalClip();
      setStatus('idle');
      return;
    }
    void play();
  };

  const baseClasses =
    variant === 'primary'
      ? 'bg-[#14453D] text-white hover:bg-[#0E342E] border-transparent'
      : 'bg-[#F9F8F5] text-[#14453D] border-[#E5E1D8] hover:border-[#14453D] hover:bg-white';

  return (
    <div className="inline-flex flex-col items-start gap-1.5">
      <button
        type="button"
        onClick={handleClick}
        disabled={status === 'loading'}
        className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14453D] ${baseClasses}`}
      >
        {status === 'loading' ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
        ) : status === 'playing' ? (
          <Square className="w-3.5 h-3.5 fill-current" />
        ) : (
          <Volume2 className="w-3.5 h-3.5" />
        )}
        <span>
          {status === 'loading'
            ? 'جارٍ التحضير...'
            : status === 'playing'
              ? 'إيقاف الصوت'
              : label}
        </span>
      </button>
      {errorMsg && (
        <div
          role="alert"
          className="text-xs text-red-800 bg-red-50 border border-red-200 rounded-lg px-3 py-2 max-w-md text-right"
        >
          <p className="leading-relaxed">{errorMsg}</p>
        </div>
      )}
    </div>
  );
}
