import { useEffect, useState } from 'react';
import { Loader2, Square, Volume2 } from 'lucide-react';
import {
  fetchArabicNarrationUrl,
  NarrationMode,
  TtsRequestError,
  VoiceOption,
} from '../utils/audioPlayer';

// Shared singleton tracker so only one audio clip speaks at a time
let activeAudioElement: HTMLAudioElement | null = null;
let activeStopCallback: (() => void) | null = null;

function stopGlobalClip() {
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

interface AudioClipButtonProps {
  text: string;
  label: string;
  voice: VoiceOption;
  onFallbackToHamed?: () => void;
  mode?: NarrationMode;
  variant?: 'primary' | 'subtle';
}

export function AudioClipButton({
  text,
  label,
  voice,
  onFallbackToHamed,
  mode = 'explain',
  variant = 'subtle',
}: AudioClipButtonProps) {
  const [status, setStatus] = useState<'idle' | 'loading' | 'playing'>('idle');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showHamedSwitch, setShowHamedSwitch] = useState(false);

  useEffect(() => {
    return () => {
      if (status === 'playing') {
        stopGlobalClip();
      }
    };
  }, [status]);

  const playWithVoice = async (selectedVoice: VoiceOption) => {
    setErrorMsg(null);
    setShowHamedSwitch(false);
    stopGlobalClip();
    setStatus('loading');

    try {
      const url = await fetchArabicNarrationUrl(text, selectedVoice, mode);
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
    } catch (err) {
      setStatus('idle');
      if (err instanceof TtsRequestError && err.code === 'QUOTA_EXHAUSTED') {
        setShowHamedSwitch(true);
        setErrorMsg(err.message);
      } else {
        setErrorMsg(
          err instanceof Error ? err.message : 'تعذّر تشغيل الصوت حالياً.'
        );
      }
    }
  };

  const handleClick = () => {
    if (status === 'playing') {
      stopGlobalClip();
      setStatus('idle');
      return;
    }
    void playWithVoice(voice);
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
          className="text-xs text-red-800 bg-red-50 border border-red-200 rounded-lg px-3 py-2 max-w-md space-y-1.5 text-right"
        >
          <p className="leading-relaxed">{errorMsg}</p>
          {showHamedSwitch && (
            <button
              type="button"
              onClick={() => {
                onFallbackToHamed?.();
                void playWithVoice('hamed');
              }}
              className="text-xs font-semibold text-[#14453D] underline underline-offset-4 cursor-pointer"
            >
              تشغيل بصوت حامد العربي الفصيح (بلا حدود)
            </button>
          )}
        </div>
      )}
    </div>
  );
}
