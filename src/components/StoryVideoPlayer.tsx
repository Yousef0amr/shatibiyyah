import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Captions,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { Chapter } from '../data/types';
import {
  fetchArabicNarrationUrl,
  NarrationMode,
  prefetchArabicNarration,
  TtsRequestError,
  VOICE_OPTIONS,
  VoiceOption,
} from '../utils/audioPlayer';
import { ChapterVisualDiagram } from './ChapterVisualDiagram';

interface VideoSceneItem {
  id: string;
  label: string;
  title: string;
  subtitle: string;
  narrationText: string;
  narrationMode: NarrationMode;
  visualType: 'cover' | 'story' | 'diagram' | 'verse';
  verseSadr?: string;
  verseAjuz?: string;
  verseNumber?: number;
  lessonCue?: string;
}

interface StoryVideoPlayerProps {
  chapter: Chapter;
  voice: VoiceOption;
  onVoiceChange: (voice: VoiceOption) => void;
  compact?: boolean;
}

const DEFAULT_FALLBACK_IMAGE =
  '/src/assets/images/hero_shatibiyyah_manuscript_1796300895597.jpg';

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s < 10 ? '0' : ''}${s}`;
}

export function StoryVideoPlayer({
  chapter,
  voice,
  onVoiceChange,
  compact = false,
}: StoryVideoPlayerProps) {
  const scenes: VideoSceneItem[] = useMemo(() => {
    const leadVerse = chapter.verses[0];
    const items: VideoSceneItem[] = [
      {
        id: `${chapter.id}-intro`,
        label: 'المقدمة',
        title: chapter.storyTitle,
        subtitle: chapter.storyIntro,
        narrationText: `${chapter.title}. ${chapter.storyIntro}`,
        narrationMode: 'story',
        visualType: 'cover',
        lessonCue: chapter.classicalBab,
      },
      ...chapter.storyScenes.map((scene, idx) => ({
        id: `${chapter.id}-scene-${idx}`,
        label: `المشهد ${idx + 1}`,
        title: scene.sceneTitle,
        subtitle: scene.narration,
        narrationText: `${scene.sceneTitle}. ${scene.narration} ${scene.lessonCue}`,
        narrationMode: 'story' as NarrationMode,
        visualType: (idx === 1 ? 'diagram' : 'story') as 'diagram' | 'story',
        lessonCue: scene.lessonCue,
      })),
    ];

    if (leadVerse) {
      items.push({
        id: `${chapter.id}-verse`,
        label: 'البيت الشاهد',
        title: `البيت رقم ${leadVerse.number} من منظومة الشاطبية`,
        subtitle: leadVerse.simpleExplanation,
        narrationText: `${leadVerse.sadr}، ${leadVerse.ajuz}. ومعناه المبسط: ${leadVerse.simpleExplanation}`,
        narrationMode: 'poetry',
        visualType: 'verse',
        verseSadr: leadVerse.sadr,
        verseAjuz: leadVerse.ajuz,
        verseNumber: leadVerse.number,
        lessonCue: leadVerse.practicalTakeaway,
      });
    }

    return items;
  }, [chapter]);

  const [sceneIndex, setSceneIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoadingAudio, setIsLoadingAudio] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [showCaptions, setShowCaptions] = useState(true);
  const [playbackRate, setPlaybackRate] = useState<number>(1);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [isQuotaError, setIsQuotaError] = useState(false);
  const [hasStartedOnce, setHasStartedOnce] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const timerRef = useRef<number | null>(null);

  const activeScene = scenes[sceneIndex] || scenes[0];
  const backdropSrc = chapter.image || DEFAULT_FALLBACK_IMAGE;

  const stopPlayback = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.onended = null;
      audioRef.current.ontimeupdate = null;
      audioRef.current.onloadedmetadata = null;
    }
    setIsLoadingAudio(false);
  }, []);

  // Reset when chapter changes
  useEffect(() => {
    stopPlayback();
    setSceneIndex(0);
    setIsPlaying(false);
    setHasStartedOnce(false);
    setCurrentTime(0);
    setDuration(0);
    setAudioError(null);
    setIsQuotaError(false);
  }, [chapter.id, stopPlayback]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopPlayback();
    };
  }, [stopPlayback]);

  // Keep audio element playbackRate & mute synced
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = playbackRate;
      audioRef.current.muted = isMuted;
    }
  }, [playbackRate, isMuted]);

  const advanceOrFinish = useCallback(() => {
    setSceneIndex((prev) => {
      if (prev < scenes.length - 1) {
        return prev + 1;
      }
      setIsPlaying(false);
      return prev;
    });
  }, [scenes.length]);

  const playSceneAudio = useCallback(
    async (scene: VideoSceneItem, selectedVoice: VoiceOption, idx: number) => {
      stopPlayback();
      setAudioError(null);
      setIsQuotaError(false);
      setCurrentTime(0);
      setDuration(0);

      if (isMuted) {
        const silentDuration = 8;
        setDuration(silentDuration);
        const start = Date.now();
        timerRef.current = window.setInterval(() => {
          const elapsed = ((Date.now() - start) / 1000) * playbackRate;
          if (elapsed >= silentDuration) {
            if (timerRef.current) {
              window.clearInterval(timerRef.current);
              timerRef.current = null;
            }
            advanceOrFinish();
          } else {
            setCurrentTime(elapsed);
          }
        }, 120);
        return;
      }

      const controller = new AbortController();
      abortRef.current = controller;
      setIsLoadingAudio(true);

      try {
        const audioUrl = await fetchArabicNarrationUrl(
          scene.narrationText,
          selectedVoice,
          scene.narrationMode,
          controller.signal
        );

        if (controller.signal.aborted) return;

        // Prefetch next scene silently for gapless video playback (for unlimited neural voices)
        const nextScene = scenes[idx + 1];
        if (
          nextScene &&
          (selectedVoice === 'hamed' ||
            selectedVoice === 'shakir' ||
            selectedVoice === 'zariyah')
        ) {
          prefetchArabicNarration(
            nextScene.narrationText,
            selectedVoice,
            nextScene.narrationMode
          );
        }

        const audio = new Audio(audioUrl);
        audio.playbackRate = playbackRate;
        audio.muted = isMuted;
        audioRef.current = audio;

        audio.onloadedmetadata = () => {
          setDuration(audio.duration || 0);
        };
        audio.ontimeupdate = () => {
          setCurrentTime(audio.currentTime || 0);
        };
        audio.onended = () => {
          advanceOrFinish();
        };

        setIsLoadingAudio(false);
        await audio.play();
      } catch (err) {
        if (controller.signal.aborted) return;
        setIsLoadingAudio(false);
        setIsPlaying(false);
        if (err instanceof TtsRequestError && err.code === 'QUOTA_EXHAUSTED') {
          setIsQuotaError(true);
          setAudioError(err.message);
        } else {
          const msg =
            err instanceof Error
              ? err.message
              : 'تعذّر تشغيل السرد الصوتي لهذا المشهد.';
          setAudioError(msg);
        }
      }
    },
    [advanceOrFinish, isMuted, playbackRate, scenes, stopPlayback]
  );

  useEffect(() => {
    if (!isPlaying) return;
    void playSceneAudio(activeScene, voice, sceneIndex);
  }, [isPlaying, sceneIndex, voice, activeScene, playSceneAudio]);

  const handleTogglePlay = () => {
    setHasStartedOnce(true);
    if (isPlaying) {
      stopPlayback();
      setIsPlaying(false);
    } else {
      if (sceneIndex === scenes.length - 1 && duration > 0 && currentTime >= duration - 0.3) {
        setSceneIndex(0);
      }
      setIsPlaying(true);
    }
  };

  const handleSelectScene = (idx: number) => {
    setHasStartedOnce(true);
    setSceneIndex(idx);
    if (isPlaying) return;
    stopPlayback();
    setCurrentTime(0);
    setDuration(0);
  };

  const handleRestart = () => {
    setHasStartedOnce(true);
    setSceneIndex(0);
    setIsPlaying(true);
  };

  const progressPct =
    duration > 0 ? Math.min(100, Math.max(0, (currentTime / duration) * 100)) : 0;

  return (
    <div className="rounded-xl overflow-hidden border border-[#E5E1D8] bg-[#141A18] text-white">
      {/* Main Animated Educational Video Canvas */}
      <div
        className={`relative w-full overflow-hidden select-none ${
          compact ? 'min-h-[340px] sm:min-h-[390px]' : 'min-h-[370px] sm:min-h-[440px]'
        } flex flex-col justify-between`}
      >
        {/* Animated Ken Burns Archival Background */}
        <motion.img
          key={`${chapter.id}-${sceneIndex}-bg`}
          src={backdropSrc}
          alt={chapter.title}
          referrerPolicy="no-referrer"
          initial={{ scale: 1.02 }}
          animate={{ scale: isPlaying ? 1.1 : 1.03 }}
          transition={{ duration: 14, ease: 'linear' }}
          className="absolute inset-0 w-full h-full object-cover opacity-35 pointer-events-none"
        />

        {/* Measured Contrast Scrim */}
        <div
          className="absolute inset-0 bg-gradient-to-t from-[#0D1412]/95 via-[#0F241F]/80 to-[#0D1412]/70 pointer-events-none"
          aria-hidden="true"
        />

        {/* Top Scene Kicker Row */}
        <div className="relative z-10 flex items-center justify-between gap-4 px-5 sm:px-7 pt-5 text-xs text-white/80">
          <div className="flex items-center gap-2 tabular-nums">
            <span className="text-[#E7D7B5] font-medium">
              فيديو الفصل 0{chapter.number}
            </span>
            <span aria-hidden="true">·</span>
            <span>{activeScene.label}</span>
            <span aria-hidden="true">·</span>
            <span>
              {sceneIndex + 1} / {scenes.length}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {isLoadingAudio && (
              <span className="inline-flex items-center gap-1.5 text-[#E7D7B5]">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>جارٍ تحضير الصوت العربي...</span>
              </span>
            )}
          </div>
        </div>

        {/* Center Visual Stage */}
        <div className="relative z-10 flex-1 flex flex-col items-center justify-center px-5 sm:px-10 py-6">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeScene.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.32 }}
              className="w-full space-y-4 text-center"
            >
              {activeScene.visualType === 'diagram' ? (
                <div className="space-y-4">
                  <h3 className="font-serif text-xl sm:text-2xl font-bold text-white">
                    {activeScene.title}
                  </h3>
                  <ChapterVisualDiagram
                    chapterId={chapter.id}
                    isPlaying={isPlaying}
                  />
                </div>
              ) : activeScene.visualType === 'verse' ? (
                <div className="max-w-2xl mx-auto space-y-4">
                  <div className="text-xs text-[#E7D7B5] font-medium tabular-nums">
                    إنشاد البيت الشاهد رقم {activeScene.verseNumber}
                  </div>
                  <div className="bg-white/10 border border-[#E7D7B5]/40 rounded-xl px-6 py-6 backdrop-blur-xs space-y-3">
                    <div className="font-serif text-2xl sm:text-3xl font-bold text-[#E7D7B5] leading-relaxed">
                      {activeScene.verseSadr}
                    </div>
                    <div className="font-serif text-2xl sm:text-3xl font-bold text-white leading-relaxed">
                      {activeScene.verseAjuz}
                    </div>
                  </div>
                  {activeScene.lessonCue && (
                    <div className="text-xs sm:text-sm text-white/85">
                      {activeScene.lessonCue}
                    </div>
                  )}
                </div>
              ) : (
                <div className="max-w-2xl mx-auto space-y-3">
                  <h3 className="font-serif text-2xl sm:text-3xl lg:text-4xl font-bold text-white leading-snug">
                    {activeScene.title}
                  </h3>
                  {activeScene.lessonCue && (
                    <div className="text-xs sm:text-sm text-[#E7D7B5] font-medium">
                      {activeScene.lessonCue}
                    </div>
                  )}
                </div>
              )}
            </motion.div>
          </AnimatePresence>

          {/* Center Play Overlay Before First Play */}
          {!hasStartedOnce && !isPlaying && (
            <button
              type="button"
              onClick={handleTogglePlay}
              className="mt-5 inline-flex items-center gap-2.5 px-6 py-3 bg-[#14453D] hover:bg-[#19574D] border border-[#E7D7B5]/40 text-white text-sm font-medium rounded-lg transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E7D7B5]"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>تشغيل الفيديو التوضيحي بالصوت العربي</span>
            </button>
          )}
        </div>

        {/* Synchronized Arabic Subtitles Bar */}
        {showCaptions && (
          <div className="relative z-10 px-5 sm:px-8 pb-4">
            <div className="max-w-3xl mx-auto bg-black/55 backdrop-blur-xs border border-white/10 rounded-lg px-4 py-3 text-center">
              <p className="text-sm sm:text-base text-white/95 leading-relaxed">
                {activeScene.subtitle}
              </p>
            </div>
          </div>
        )}

        {/* Explicit API Error Notice */}
        {audioError && (
          <div
            role="alert"
            className="relative z-10 mx-5 sm:mx-8 mb-3 px-4 py-3 rounded-lg bg-red-950/90 border border-red-400/40 text-xs sm:text-sm text-red-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <span className="leading-relaxed">{audioError}</span>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              {isQuotaError && (
                <button
                  type="button"
                  onClick={() => {
                    setAudioError(null);
                    setIsQuotaError(false);
                    onVoiceChange('hamed');
                    setIsPlaying(true);
                  }}
                  className="px-3 py-1.5 bg-[#E7D7B5] text-[#141A18] font-semibold rounded-md hover:bg-white transition-colors cursor-pointer whitespace-nowrap"
                >
                  التبديل لصوت حامد الفصيح
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setAudioError(null);
                  setIsQuotaError(false);
                  setIsMuted(true);
                  setIsPlaying(true);
                }}
                className="underline text-[#E7D7B5] cursor-pointer whitespace-nowrap"
              >
                متابعة صامتة
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Video Control Deck */}
      <div className="bg-[#0F1715] border-t border-white/10 px-4 sm:px-6 py-3.5 space-y-3">
        {/* Segmented Scene Timeline */}
        <div
          className="grid gap-1.5"
          style={{ gridTemplateColumns: `repeat(${scenes.length}, minmax(0, 1fr))` }}
        >
          {scenes.map((sc, idx) => {
            const isPast = idx < sceneIndex;
            const isCurrent = idx === sceneIndex;
            return (
              <button
                key={sc.id}
                type="button"
                onClick={() => handleSelectScene(idx)}
                title={sc.label}
                className="group py-1 text-right cursor-pointer focus-visible:outline-1 focus-visible:outline-[#E7D7B5]"
              >
                <div className="h-1.5 w-full bg-white/15 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#E7D7B5] transition-all duration-150"
                    style={{
                      width: isPast
                        ? '100%'
                        : isCurrent
                          ? `${progressPct || (hasStartedOnce ? 18 : 0)}%`
                          : '0%',
                    }}
                  />
                </div>
                <div
                  className={`text-[11px] mt-1 truncate ${
                    isCurrent
                      ? 'text-[#E7D7B5] font-medium'
                      : 'text-white/55 group-hover:text-white/85'
                  }`}
                >
                  {sc.label}
                </div>
              </button>
            );
          })}
        </div>

        {/* Transport & Audio Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleTogglePlay}
              disabled={isLoadingAudio}
              aria-label={isPlaying ? 'إيقاف مؤقت' : 'تشغيل'}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#14453D] hover:bg-[#19574D] text-white text-xs font-medium rounded-lg transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
            >
              {isLoadingAudio ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : isPlaying ? (
                <Pause className="w-4 h-4" />
              ) : (
                <Play className="w-4 h-4 fill-current" />
              )}
              <span>{isPlaying ? 'إيقاف' : 'تشغيل'}</span>
            </button>

            <button
              type="button"
              onClick={() => handleSelectScene(Math.max(0, sceneIndex - 1))}
              disabled={sceneIndex === 0}
              aria-label="المشهد السابق"
              className="p-2 text-white/80 hover:text-white hover:bg-white/10 rounded-lg disabled:opacity-35 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() =>
                handleSelectScene(Math.min(scenes.length - 1, sceneIndex + 1))
              }
              disabled={sceneIndex === scenes.length - 1}
              aria-label="المشهد التالي"
              className="p-2 text-white/80 hover:text-white hover:bg-white/10 rounded-lg disabled:opacity-35 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={handleRestart}
              aria-label="إعادة الفيديو من البداية"
              className="p-2 text-white/80 hover:text-white hover:bg-white/10 rounded-lg cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>

            <span className="text-xs text-white/70 tabular-nums px-1.5">
              {formatTime(currentTime)} / {formatTime(duration)}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Voice Selector */}
            <select
              value={voice}
              onChange={(e) => {
                setAudioError(null);
                setIsQuotaError(false);
                onVoiceChange(e.target.value as VoiceOption);
              }}
              aria-label="اختيار صوت الراوي"
              className="bg-white/10 border border-white/15 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-[#E7D7B5]"
            >
              {VOICE_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id} className="text-[#1C1917]">
                  {opt.label}
                </option>
              ))}
            </select>

            {/* Playback Speed */}
            <button
              type="button"
              onClick={() =>
                setPlaybackRate((r) => (r === 1 ? 1.15 : r === 1.15 ? 0.85 : 1))
              }
              className="px-2.5 py-1.5 bg-white/10 hover:bg-white/15 border border-white/15 rounded-lg text-xs text-white tabular-nums cursor-pointer whitespace-nowrap"
              title="تغيير سرعة السرد"
            >
              {playbackRate}x
            </button>

            {/* Captions Toggle */}
            <button
              type="button"
              onClick={() => setShowCaptions((c) => !c)}
              aria-label={showCaptions ? 'إخفاء النص' : 'إظهار النص'}
              className={`p-2 rounded-lg border transition-colors cursor-pointer ${
                showCaptions
                  ? 'bg-white/15 border-[#E7D7B5]/50 text-[#E7D7B5]'
                  : 'bg-white/5 border-white/10 text-white/60 hover:text-white'
              }`}
            >
              <Captions className="w-4 h-4" />
            </button>

            {/* Mute Toggle */}
            <button
              type="button"
              onClick={() => setIsMuted((m) => !m)}
              aria-label={isMuted ? 'تفعيل الصوت' : 'كتم الصوت'}
              className="p-2 bg-white/10 hover:bg-white/15 border border-white/15 rounded-lg text-white cursor-pointer"
            >
              {isMuted ? (
                <VolumeX className="w-4 h-4 text-red-300" />
              ) : (
                <Volume2 className="w-4 h-4 text-[#E7D7B5]" />
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
