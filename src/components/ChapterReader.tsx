import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  Loader2,
  RefreshCw,
  Search,
  XCircle,
} from 'lucide-react';
import { Chapter, ChapterCategory, PoemVerse } from '../data/types';
import { stripArabicDiacritics } from '../data/shatibiyyahCatalog';
import { VoiceOption } from '../utils/audioPlayer';
import {
  ChapterStoryPayload,
  fetchChapterStory,
  fetchVerseExplanation,
  VerseExplanationPayload,
} from '../utils/explainApi';
import { StoryVideoPlayer } from './StoryVideoPlayer';
import { AudioClipButton } from './AudioClipButton';

type ChapterTab = 'story' | 'verses' | 'rules' | 'quiz';
type SidebarFilter = 'all' | ChapterCategory;

interface ChapterReaderProps {
  chapters: Chapter[];
  activeChapterId: string;
  initialVerseNumber?: number | null;
  completedChapterIds: string[];
  voice: VoiceOption;
  onVoiceChange: (voice: VoiceOption) => void;
  onSelectChapter: (chapterId: string, verseNumber?: number) => void;
  onToggleComplete: (chapterId: string) => void;
  onOpenSymbols: () => void;
}

export function ChapterReader({
  chapters,
  activeChapterId,
  initialVerseNumber,
  completedChapterIds,
  voice,
  onVoiceChange,
  onSelectChapter,
  onToggleComplete,
  onOpenSymbols,
}: ChapterReaderProps) {
  const [activeTab, setActiveTab] = useState<ChapterTab>('story');
  const [selectedVerseIndex, setSelectedVerseIndex] = useState(0);
  const [largePoetry, setLargePoetry] = useState(false);
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});

  // Sidebar search & category filter across all 78 chapters
  const [sidebarFilter, setSidebarFilter] = useState<SidebarFilter>('all');
  const [sidebarQuery, setSidebarQuery] = useState('');
  const [verseSearchQuery, setVerseSearchQuery] = useState('');

  // Dynamic cached verse explanations & chapter stories
  const [verseDetailsMap, setVerseDetailsMap] = useState<
    Record<number, VerseExplanationPayload>
  >({});
  const [loadingVerseNum, setLoadingVerseNum] = useState<number | null>(null);
  const [verseError, setVerseError] = useState<string | null>(null);

  const [chapterStoriesMap, setChapterStoriesMap] = useState<
    Record<string, ChapterStoryPayload>
  >({});
  const [loadingChapterStory, setLoadingChapterStory] = useState(false);
  const [chapterStoryError, setChapterStoryError] = useState<string | null>(null);

  const chapterIndex = Math.max(
    0,
    chapters.findIndex((c) => c.id === activeChapterId)
  );
  const baseChapter = chapters[chapterIndex] || chapters[0];
  const dynamicStory = chapterStoriesMap[baseChapter.id];

  // Merge dynamic expanded story/rules/quiz seamlessly into active chapter
  const chapter: Chapter = useMemo(() => {
    if (!dynamicStory) return baseChapter;
    return {
      ...baseChapter,
      storyTitle: dynamicStory.storyTitle,
      storyIntro: dynamicStory.storyIntro,
      storyScenes: dynamicStory.storyScenes,
      simplifiedSummary: dynamicStory.simplifiedSummary,
      keyPrinciples: dynamicStory.keyPrinciples,
      quiz:
        baseChapter.quiz.length > 0
          ? baseChapter.quiz
          : dynamicStory.quiz.map((q, idx) => ({
              ...q,
              id: `${baseChapter.id}-dyn-q-${idx}`,
            })),
      hasCuratedStory: true,
    };
  }, [baseChapter, dynamicStory]);

  const isCompleted = completedChapterIds.includes(chapter.id);

  // Sync tab & verse when chapter or initialVerseNumber changes
  useEffect(() => {
    setQuizAnswers({});
    setVerseSearchQuery('');
    setVerseError(null);
    setChapterStoryError(null);

    if (initialVerseNumber) {
      const idx = baseChapter.verses.findIndex((v) => v.number === initialVerseNumber);
      if (idx >= 0) {
        setSelectedVerseIndex(idx);
        setActiveTab('verses');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
    }

    setSelectedVerseIndex(0);
    setActiveTab('story');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [baseChapter.id, baseChapter.verses, initialVerseNumber]);

  const baseActiveVerse: PoemVerse =
    chapter.verses[selectedVerseIndex] || chapter.verses[0];
  const dynamicVerseDetail = baseActiveVerse
    ? verseDetailsMap[baseActiveVerse.number]
    : undefined;

  const activeVerse: PoemVerse = useMemo(() => {
    if (!baseActiveVerse) return baseActiveVerse;
    if (!dynamicVerseDetail) return baseActiveVerse;
    return {
      ...baseActiveVerse,
      simpleExplanation: dynamicVerseDetail.simpleExplanation,
      practicalTakeaway: dynamicVerseDetail.practicalTakeaway,
      quranicExample: dynamicVerseDetail.quranicExample,
      glossary: dynamicVerseDetail.glossary,
      symbolsInVerse:
        dynamicVerseDetail.symbolsInVerse.length > 0
          ? dynamicVerseDetail.symbolsInVerse
          : baseActiveVerse.symbolsInVerse,
      hasDetailedExplanation: true,
    };
  }, [baseActiveVerse, dynamicVerseDetail]);

  const loadExplanationForVerse = useCallback(
    async (verseIdx: number) => {
      const target = chapter.verses[verseIdx];
      if (!target) return;
      if (target.hasDetailedExplanation || verseDetailsMap[target.number]) return;

      setLoadingVerseNum(target.number);
      setVerseError(null);

      const prev = chapter.verses[verseIdx - 1];
      const next = chapter.verses[verseIdx + 1];

      try {
        const result = await fetchVerseExplanation({
          verseNumber: target.number,
          sadr: target.sadr,
          ajuz: target.ajuz,
          chapterTitle: chapter.classicalBab,
          prevVerse: prev ? `${prev.sadr} — ${prev.ajuz}` : undefined,
          nextVerse: next ? `${next.sadr} — ${next.ajuz}` : undefined,
        });
        setVerseDetailsMap((m) => ({ ...m, [target.number]: result }));
      } catch (err) {
        setVerseError(
          err instanceof Error ? err.message : 'تعذّر تحميل شرح هذا البيت حالياً.'
        );
      } finally {
        setLoadingVerseNum((curr) => (curr === target.number ? null : curr));
      }
    },
    [chapter.classicalBab, chapter.verses, verseDetailsMap]
  );

  // Automatically fetch detailed verse explanation when user opens the verses tab on an un-explained verse
  useEffect(() => {
    if (activeTab !== 'verses') return;
    if (!baseActiveVerse) return;
    if (baseActiveVerse.hasDetailedExplanation || verseDetailsMap[baseActiveVerse.number]) {
      return;
    }
    void loadExplanationForVerse(selectedVerseIndex);
  }, [
    activeTab,
    baseActiveVerse,
    selectedVerseIndex,
    verseDetailsMap,
    loadExplanationForVerse,
  ]);

  const handleLoadDetailedChapterStory = async () => {
    setLoadingChapterStory(true);
    setChapterStoryError(null);
    try {
      const sampleVerses = chapter.verses
        .slice(0, 10)
        .map((v) => `(${v.number}) ${v.sadr} — ${v.ajuz}`);
      const payload = await fetchChapterStory({
        chapterId: chapter.id,
        chapterTitle: chapter.classicalBab,
        verseRange: chapter.verseRange,
        sampleVerses,
      });
      setChapterStoriesMap((prev) => ({ ...prev, [chapter.id]: payload }));
    } catch (err) {
      setChapterStoryError(
        err instanceof Error
          ? err.message
          : 'تعذّر توليد القصة التعليمية المفصّلة حالياً.'
      );
    } finally {
      setLoadingChapterStory(false);
    }
  };

  // Filtered chapters for right sidebar
  const sidebarChapters = useMemo(() => {
    const q = stripArabicDiacritics(sidebarQuery.trim());
    const numQ = /^\d+$/.test(sidebarQuery.trim()) ? Number(sidebarQuery.trim()) : null;
    return chapters.filter((item) => {
      if (sidebarFilter !== 'all' && item.category !== sidebarFilter) return false;
      if (!q && !numQ) return true;
      if (numQ && numQ >= item.startVerse && numQ <= item.endVerse) return true;
      return (
        stripArabicDiacritics(item.title).includes(q) ||
        stripArabicDiacritics(item.classicalBab).includes(q)
      );
    });
  }, [chapters, sidebarFilter, sidebarQuery]);

  // Filtered verses inside active chapter
  const visibleVersesWithIndex = useMemo(() => {
    const q = stripArabicDiacritics(verseSearchQuery.trim());
    const numQ = /^\d+$/.test(verseSearchQuery.trim())
      ? Number(verseSearchQuery.trim())
      : null;

    return chapter.verses
      .map((v, index) => ({ verse: v, index }))
      .filter(({ verse }) => {
        if (!q && !numQ) return true;
        if (numQ && verse.number === numQ) return true;
        return stripArabicDiacritics(`${verse.sadr} ${verse.ajuz}`).includes(q);
      });
  }, [chapter.verses, verseSearchQuery]);

  const prevChapter = chapterIndex > 0 ? chapters[chapterIndex - 1] : null;
  const nextChapter = chapterIndex < chapters.length - 1 ? chapters[chapterIndex + 1] : null;

  const handleSelectAnswer = (questionId: string, optionIndex: number) => {
    setQuizAnswers((prev) => ({ ...prev, [questionId]: optionIndex }));
  };

  const allQuizAnswered =
    chapter.quiz.length > 0 &&
    chapter.quiz.every((q) => quizAnswers[q.id] !== undefined);
  const correctCount = chapter.quiz.filter(
    (q) => quizAnswers[q.id] === q.correctIndex
  ).length;

  const isCurrentVerseLoading = loadingVerseNum === baseActiveVerse?.number;

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-12">
      <div className="flex flex-col lg:flex-row gap-8 lg:gap-10 items-start">
        {/* Sticky 78-Chapter Index Sidebar (Right side in RTL) */}
        <aside className="w-full lg:w-76 shrink-0 lg:sticky lg:top-20 space-y-4 bg-white lg:bg-transparent border lg:border-0 border-[#E5E1D8] rounded-xl p-4 lg:p-0">
          <div className="flex items-center justify-between pb-3 border-b border-[#E5E1D8]">
            <h2 className="font-serif text-xl font-bold text-[#1C1917]">
              أبواب الشاطبية ({chapters.length})
            </h2>
            <span className="text-xs text-[#57534E] tabular-nums">
              {completedChapterIds.length} / {chapters.length}
            </span>
          </div>

          {/* Compact Category Filter */}
          <div className="grid grid-cols-4 gap-1 p-1 bg-[#EFECE5] rounded-lg text-[11px]">
            {(
              [
                { id: 'all', label: 'الكل' },
                { id: 'usul', label: 'الأصول' },
                { id: 'farsh', label: 'الفرش' },
                { id: 'khatimah', label: 'الخاتمة' },
              ] as { id: SidebarFilter; label: string }[]
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setSidebarFilter(f.id)}
                className={`py-1.5 rounded-md font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  sidebarFilter === f.id
                    ? 'bg-white text-[#14453D] shadow-xs'
                    : 'text-[#57534E] hover:text-[#1C1917]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {/* Quick Sidebar Search */}
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#57534E] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={sidebarQuery}
              onChange={(e) => setSidebarQuery(e.target.value)}
              placeholder="ابحث بباب أو سورة أو رقم بيت..."
              aria-label="تصفية قائمة الأبواب"
              className="w-full bg-white border border-[#E5E1D8] rounded-lg pr-9 pl-3 py-2 text-xs text-[#1C1917] placeholder:text-[#78716C] focus:outline-none focus:border-[#14453D]"
            />
          </div>

          <nav
            aria-label="فهرس الأبواب"
            className="space-y-1 max-h-[54vh] overflow-y-auto pl-1"
          >
            {sidebarChapters.map((item) => {
              const isCurrent = item.id === chapter.id;
              const done = completedChapterIds.includes(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectChapter(item.id)}
                  className={`w-full text-right px-3 py-2.5 rounded-lg transition-colors duration-150 flex items-start gap-2.5 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#14453D] ${
                    isCurrent
                      ? 'bg-[#14453D] text-white'
                      : 'text-[#1C1917] hover:bg-white'
                  }`}
                >
                  <span
                    className={`font-serif text-sm font-bold tabular-nums shrink-0 mt-0.5 ${
                      isCurrent ? 'text-[#E7D7B5]' : 'text-[#8F6B29]'
                    }`}
                  >
                    {String(item.number).padStart(2, '0')}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs sm:text-sm font-medium leading-snug truncate">
                      {item.title}
                    </div>
                    <div
                      className={`text-[11px] mt-0.5 tabular-nums ${
                        isCurrent ? 'text-white/80' : 'text-[#57534E]'
                      }`}
                    >
                      {item.verseRange} ({item.verses.length})
                    </div>
                  </div>
                  {done && (
                    <CheckCircle2
                      className={`w-4 h-4 shrink-0 mt-0.5 ${
                        isCurrent ? 'text-[#E7D7B5]' : 'text-[#14453D]'
                      }`}
                      aria-label="باب مكتمل"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          <div className="pt-3 border-t border-[#E5E1D8]">
            <button
              type="button"
              onClick={onOpenSymbols}
              className="w-full py-2 px-4 text-xs font-medium text-[#14453D] bg-white border border-[#E5E1D8] hover:border-[#14453D] rounded-lg transition-colors cursor-pointer"
            >
              مراجعة جدول رموز القراء (35 رمزاً)
            </button>
          </div>
        </aside>

        {/* Main Editorial Study Stage */}
        <article className="flex-1 min-w-0 w-full space-y-8">
          {/* Chapter Header */}
          <header className="space-y-4 pb-6 border-b border-[#E5E1D8]">
            <div className="text-xs sm:text-sm text-[#57534E] flex flex-wrap items-center gap-2 tabular-nums">
              <span>الباب {String(chapter.number).padStart(2, '0')}</span>
              <span aria-hidden="true">·</span>
              <span>{chapter.classicalBab}</span>
              <span aria-hidden="true">·</span>
              <span>{chapter.verseRange}</span>
              <span aria-hidden="true">·</span>
              <span>{chapter.verses.length} بيتاً كاملاً</span>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <h1 className="font-serif text-3xl sm:text-4xl font-bold text-[#1C1917] leading-tight">
                {chapter.title}
              </h1>

              <button
                type="button"
                onClick={() => onToggleComplete(chapter.id)}
                className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 self-start cursor-pointer ${
                  isCompleted
                    ? 'bg-[#14453D]/10 border-[#14453D]/30 text-[#14453D]'
                    : 'bg-white border-[#E5E1D8] text-[#57534E] hover:border-[#14453D] hover:text-[#14453D]'
                }`}
              >
                {isCompleted ? (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    <span>مكتمل — أزل العلامة</span>
                  </>
                ) : (
                  <>
                    <Circle className="w-4 h-4" />
                    <span>تحديد الباب كمكتمل</span>
                  </>
                )}
              </button>
            </div>

            <p className="text-base text-[#57534E] leading-relaxed max-w-3xl">
              {chapter.shortHook}
            </p>
          </header>

          {/* Interactive Study Layer Tabs */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div
              role="tablist"
              aria-label="أقسام دراسة الباب"
              className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#EFECE5] rounded-lg"
            >
              {(
                [
                  { id: 'story', label: 'الفيديو والقصة' },
                  { id: 'verses', label: `جميع الأبيات والشرح (${chapter.verses.length})` },
                  { id: 'rules', label: 'الخلاصة والأمثلة' },
                  { id: 'quiz', label: 'اختبار الفهم' },
                ] as { id: ChapterTab; label: string }[]
              ).map((tab) => {
                const selected = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    role="tab"
                    type="button"
                    aria-selected={selected}
                    onClick={() => setActiveTab(tab.id)}
                    className={`px-4 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                      selected
                        ? 'bg-white text-[#14453D] shadow-xs'
                        : 'text-[#57534E] hover:text-[#1C1917]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {activeTab === 'verses' && (
              <div className="flex items-center gap-2 text-xs text-[#57534E]">
                <span>خط الأبيات:</span>
                <button
                  type="button"
                  onClick={() => setLargePoetry((v) => !v)}
                  className="px-3 py-1.5 bg-white border border-[#E5E1D8] hover:border-[#14453D] rounded-md text-[#1C1917] font-medium whitespace-nowrap cursor-pointer"
                >
                  {largePoetry ? 'خط قياسي' : 'تكبير الخط'}
                </button>
              </div>
            )}
          </div>

          {/* TAB 1: ANIMATED VIDEO + EDUCATIONAL STORY */}
          {activeTab === 'story' && (
            <section className="space-y-8">
              <StoryVideoPlayer
                chapter={chapter}
                voice={voice}
                onVoiceChange={onVoiceChange}
              />

              <div className="bg-white border border-[#E5E1D8] rounded-xl p-6 sm:p-8 space-y-8">
                <div className="space-y-3 pb-6 border-b border-[#E5E1D8]">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="text-xs text-[#8F6B29] font-medium">
                      القصة التعليمية للباب
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {!chapter.hasCuratedStory && (
                        <button
                          type="button"
                          disabled={loadingChapterStory}
                          onClick={handleLoadDetailedChapterStory}
                          className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-white bg-[#14453D] hover:bg-[#0E342E] rounded-lg transition-colors whitespace-nowrap cursor-pointer disabled:opacity-60"
                        >
                          {loadingChapterStory && (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          )}
                          <span>
                            {loadingChapterStory
                              ? 'جارٍ إعداد القصة التفصيلية...'
                              : 'إعداد القصة والشرح التفصيلي لهذا الباب'}
                          </span>
                        </button>
                      )}
                      <AudioClipButton
                        text={`${chapter.storyTitle}. ${chapter.storyIntro}`}
                        label="استمع لمقدمة القصة"
                        voice={voice}
                        onFallbackToHamed={() => onVoiceChange('hamed')}
                        mode="story"
                      />
                    </div>
                  </div>

                  {chapterStoryError && (
                    <div
                      role="alert"
                      className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800"
                    >
                      {chapterStoryError}
                    </div>
                  )}

                  <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#1C1917]">
                    {chapter.storyTitle}
                  </h2>
                  <p className="text-base sm:text-lg text-[#1C1917] leading-loose max-w-3xl">
                    {chapter.storyIntro}
                  </p>
                </div>

                <div className="space-y-8">
                  {chapter.storyScenes.map((scene, idx) => (
                    <div
                      key={idx}
                      className={idx > 0 ? 'pt-8 border-t border-[#E5E1D8] space-y-3' : 'space-y-3'}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <h3 className="font-serif text-xl sm:text-2xl font-bold text-[#14453D]">
                          {scene.sceneTitle}
                        </h3>
                        <AudioClipButton
                          text={`${scene.sceneTitle}. ${scene.narration} ${scene.lessonCue}`}
                          label="استمع للمشهد"
                          voice={voice}
                          onFallbackToHamed={() => onVoiceChange('hamed')}
                          mode="story"
                        />
                      </div>
                      <p className="text-base text-[#1C1917] leading-[1.9] max-w-3xl">
                        {scene.narration}
                      </p>
                      <div className="bg-[#F9F8F5] border border-[#E5E1D8] rounded-lg px-4 py-3 text-sm text-[#1C1917]">
                        <span className="font-semibold text-[#14453D]">الفائدة التعليمية: </span>
                        {scene.lessonCue}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="pt-6 border-t border-[#E5E1D8] flex flex-wrap items-center justify-between gap-4">
                  <p className="text-sm text-[#57534E]">
                    انتقل الآن لتصفح جميع أبيات هذا الباب ({chapter.verses.length} بيتاً) مع الشرح والإنشاد لكل بيت.
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveTab('verses')}
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#14453D] hover:bg-[#0E342E] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <span>عرض الأبيات الـ {chapter.verses.length} وشرحها</span>
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </section>
          )}

          {/* TAB 2: COMPLETE VERSE-BY-VERSE EXPLORER (ALL VERSES IN CHAPTER) */}
          {activeTab === 'verses' && activeVerse && (
            <section className="space-y-6">
              {/* Detailed Breakdown Panel Placed Prominently at Top for Selected Verse */}
              <div className="bg-white border border-[#E5E1D8] rounded-xl p-6 sm:p-8 space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-[#E5E1D8]">
                  <div className="space-y-1">
                    <div className="text-xs text-[#8F6B29] font-medium tabular-nums">
                      البيت {activeVerse.number} من 1173 · ({selectedVerseIndex + 1} من{' '}
                      {chapter.verses.length} في هذا الباب)
                    </div>
                    <h2 className="font-serif text-2xl font-bold text-[#1C1917]">
                      توضيح البيت وفكّ الرموز
                    </h2>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={selectedVerseIndex === 0}
                      onClick={() => setSelectedVerseIndex((i) => Math.max(0, i - 1))}
                      className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium bg-[#F9F8F5] border border-[#E5E1D8] rounded-lg text-[#1C1917] hover:border-[#14453D] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
                    >
                      <ChevronRight className="w-4 h-4" />
                      <span>البيت السابق</span>
                    </button>
                    <button
                      type="button"
                      disabled={selectedVerseIndex === chapter.verses.length - 1}
                      onClick={() =>
                        setSelectedVerseIndex((i) =>
                          Math.min(chapter.verses.length - 1, i + 1)
                        )
                      }
                      className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium bg-[#F9F8F5] border border-[#E5E1D8] rounded-lg text-[#1C1917] hover:border-[#14453D] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
                    >
                      <span>البيت التالي</span>
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Focused Verse Echo + Audio Recitation Controls */}
                <div className="py-5 px-5 bg-[#F9F8F5] border border-[#E5E1D8] rounded-lg text-center space-y-4">
                  <div
                    className={`font-serif font-bold text-[#14453D] leading-relaxed ${
                      largePoetry ? 'text-2xl sm:text-3xl' : 'text-xl sm:text-2xl'
                    }`}
                  >
                    {activeVerse.sadr} &nbsp; ❖ &nbsp; {activeVerse.ajuz}
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-3">
                    <AudioClipButton
                      text={`${activeVerse.sadr}، ${activeVerse.ajuz}`}
                      label="استمع لإنشاد البيت"
                      voice={voice}
                      onFallbackToHamed={() => onVoiceChange('hamed')}
                      mode="poetry"
                      variant="primary"
                    />
                    {activeVerse.simpleExplanation && (
                      <AudioClipButton
                        text={`البيت رقم ${activeVerse.number}. ${activeVerse.simpleExplanation} ${activeVerse.practicalTakeaway}`}
                        label="استمع للشرح الميسّر"
                        voice={voice}
                        onFallbackToHamed={() => onVoiceChange('hamed')}
                        mode="explain"
                      />
                    )}
                  </div>
                </div>

                {/* Explanation Area: Loading / Complete Breakdown + Quiet Retry if Deep Fetch Busy */}
                {isCurrentVerseLoading && !activeVerse.simpleExplanation ? (
                  <div className="py-8 flex flex-col items-center justify-center gap-3 text-sm text-[#57534E]">
                    <Loader2 className="w-6 h-6 text-[#14453D] animate-spin" />
                    <span>جارٍ تحضير الشرح العلمي الميسّر واستخراج الرموز لهذا البيت...</span>
                  </div>
                ) : (
                  <>
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <h3 className="text-sm font-semibold text-[#1C1917]">الشرح المبسط</h3>
                          {isCurrentVerseLoading && (
                            <span className="inline-flex items-center gap-1.5 text-xs text-[#8F6B29]">
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              <span>جارٍ إثراء الشرح التفصيلي...</span>
                            </span>
                          )}
                        </div>
                        {!activeVerse.hasDetailedExplanation && !isCurrentVerseLoading && (
                          <button
                            type="button"
                            onClick={() => void loadExplanationForVerse(selectedVerseIndex)}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-[#14453D] bg-[#F9F8F5] border border-[#E5E1D8] hover:border-[#14453D] rounded-md transition-colors cursor-pointer"
                          >
                            <RefreshCw className="w-3 h-3" />
                            <span>إثراء الشرح بالمثال القرآني</span>
                          </button>
                        )}
                      </div>
                      <p className="text-base text-[#1C1917] leading-[1.9] max-w-3xl">
                        {activeVerse.simpleExplanation}
                      </p>
                      {verseError && !activeVerse.hasDetailedExplanation && (
                        <p className="text-xs text-[#8F6B29]">
                          {verseError} — يظهر أعلاه التحليل المنهجي للبيت ويمكنك طلب الإثراء التفصيلي لاحقاً.
                        </p>
                      )}
                    </div>

                    {activeVerse.quranicExample && (
                      <div className="p-4 rounded-lg bg-[#F9F8F5] border border-[#E5E1D8] space-y-1">
                        <div className="text-xs font-medium text-[#8F6B29]">
                          مثال قرآني تطبيقي
                        </div>
                        <div className="font-serif text-xl font-bold text-[#14453D]">
                          {activeVerse.quranicExample}
                        </div>
                      </div>
                    )}

                    {activeVerse.practicalTakeaway && (
                      <div className="pt-5 border-t border-[#E5E1D8] space-y-2">
                        <h3 className="text-sm font-semibold text-[#14453D]">
                          الخلاصة العملية
                        </h3>
                        <p className="text-sm sm:text-base text-[#57534E] leading-relaxed">
                          {activeVerse.practicalTakeaway}
                        </p>
                      </div>
                    )}

                    {/* Glossary & Symbols Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-5 border-t border-[#E5E1D8]">
                      <div className="space-y-3">
                        <h3 className="text-sm font-semibold text-[#1C1917]">
                          معاني المفردات
                        </h3>
                        {activeVerse.glossary.length === 0 ? (
                          <p className="text-sm text-[#57534E]">
                            ألفاظ هذا البيت واضحة ومباشرة في سياق الباب.
                          </p>
                        ) : (
                          <dl className="space-y-2.5">
                            {activeVerse.glossary.map((g, i) => (
                              <div key={i} className="text-sm leading-relaxed">
                                <dt className="inline font-serif text-base font-bold text-[#14453D]">
                                  {g.term}:{' '}
                                </dt>
                                <dd className="inline text-[#57534E]">{g.meaning}</dd>
                              </div>
                            ))}
                          </dl>
                        )}
                      </div>

                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <h3 className="text-sm font-semibold text-[#1C1917]">
                            رموز القراء في هذا البيت
                          </h3>
                          <button
                            type="button"
                            onClick={onOpenSymbols}
                            className="text-xs text-[#14453D] hover:underline cursor-pointer"
                          >
                            جدول الرموز الكامل
                          </button>
                        </div>
                        {activeVerse.symbolsInVerse.length === 0 ? (
                          <p className="text-sm text-[#57534E]">
                            هذا البيت يقرر قاعدة عامة أو تمهيداً ولا يخصّ قارئاً برمز منفرد.
                          </p>
                        ) : (
                          <ul className="divide-y divide-[#E5E1D8] border border-[#E5E1D8] rounded-lg bg-[#F9F8F5]">
                            {activeVerse.symbolsInVerse.map((sym, i) => (
                              <li
                                key={i}
                                className="px-4 py-2.5 flex items-center justify-between gap-3 text-sm"
                              >
                                <span className="font-serif text-base font-bold text-[#14453D]">
                                  {sym.symbol}
                                </span>
                                <span className="text-[#1C1917] text-left">
                                  {sym.represents}{' '}
                                  <span className="text-xs text-[#57534E]">
                                    ({sym.category})
                                  </span>
                                </span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    </div>
                  </>
                )}
              </div>

              {/* Complete List of All Verses in This Chapter */}
              <div className="bg-white border border-[#E5E1D8] rounded-xl overflow-hidden">
                <div className="px-5 py-4 border-b border-[#E5E1D8] flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#F9F8F5]">
                  <div className="text-sm font-semibold text-[#1C1917] tabular-nums">
                    متن أبيات الباب كاملة ({chapter.verses.length} بيتاً · {chapter.verseRange})
                  </div>
                  {chapter.verses.length > 8 && (
                    <div className="relative w-full sm:w-64">
                      <Search className="w-3.5 h-3.5 text-[#57534E] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="search"
                        value={verseSearchQuery}
                        onChange={(e) => setVerseSearchQuery(e.target.value)}
                        placeholder="انتقل برقم بيت أو كلمة..."
                        aria-label="ابحث داخل أبيات هذا الباب"
                        className="w-full bg-white border border-[#E5E1D8] rounded-lg pr-8 pl-3 py-1.5 text-xs text-[#1C1917] focus:outline-none focus:border-[#14453D]"
                      />
                    </div>
                  )}
                </div>

                <div className="divide-y divide-[#E5E1D8] max-h-[540px] overflow-y-auto">
                  {visibleVersesWithIndex.map(({ verse, index }) => {
                    const isSelected = index === selectedVerseIndex;
                    const hasCachedExplanation =
                      verse.hasDetailedExplanation || Boolean(verseDetailsMap[verse.number]);
                    return (
                      <button
                        key={verse.number}
                        type="button"
                        onClick={() => {
                          setSelectedVerseIndex(index);
                          window.scrollTo({ top: 180, behavior: 'smooth' });
                        }}
                        className={`w-full text-right p-4 sm:px-6 transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#14453D] ${
                          isSelected
                            ? 'bg-[#14453D]/[0.07]'
                            : 'hover:bg-[#F9F8F5]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-4 mb-2">
                          <span className="text-xs text-[#57534E] tabular-nums">
                            البيت {verse.number}
                            {isSelected ? ' · معروض للشرح أعلاه' : ''}
                          </span>
                          <span className="text-xs text-[#8F6B29]">
                            {hasCachedExplanation ? 'مشروح جاهز' : 'اضغط للشرح'}
                          </span>
                        </div>

                        <div
                          className={`font-serif font-bold text-[#1C1917] grid grid-cols-1 md:grid-cols-2 gap-2 md:gap-8 text-center md:text-right leading-relaxed ${
                            largePoetry ? 'text-2xl' : 'text-lg sm:text-xl'
                          }`}
                        >
                          <div className={isSelected ? 'text-[#14453D]' : ''}>
                            {verse.sadr}
                          </div>
                          <div className={isSelected ? 'text-[#14453D]' : ''}>
                            {verse.ajuz}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>
          )}

          {/* TAB 3: SIMPLIFIED RULES & QURANIC COMPARISONS */}
          {activeTab === 'rules' && (
            <section className="space-y-8">
              <div className="bg-white border border-[#E5E1D8] rounded-xl p-6 sm:p-8 space-y-6">
                <div className="space-y-3 pb-5 border-b border-[#E5E1D8]">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#1C1917]">
                      الخلاصة التعليمية للباب
                    </h2>
                    <div className="flex flex-wrap items-center gap-2">
                      {!chapter.hasCuratedStory && (
                        <button
                          type="button"
                          disabled={loadingChapterStory}
                          onClick={handleLoadDetailedChapterStory}
                          className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-white bg-[#14453D] hover:bg-[#0E342E] rounded-lg transition-colors whitespace-nowrap cursor-pointer disabled:opacity-60"
                        >
                          {loadingChapterStory && (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          )}
                          <span>توسيع خلاصة وقواعد هذا الباب</span>
                        </button>
                      )}
                      <AudioClipButton
                        text={`${chapter.classicalBab}. ${chapter.simplifiedSummary}`}
                        label="استمع لخلاصة الباب"
                        voice={voice}
                        onFallbackToHamed={() => onVoiceChange('hamed')}
                        mode="explain"
                      />
                    </div>
                  </div>
                  <p className="text-base text-[#1C1917] leading-relaxed max-w-3xl">
                    {chapter.simplifiedSummary}
                  </p>
                </div>

                <div className="space-y-3">
                  <h3 className="text-sm font-semibold text-[#14453D]">
                    القواعد الأساسية التي يلزم حفظها
                  </h3>
                  <ol className="space-y-3">
                    {chapter.keyPrinciples.map((point, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-3 text-sm sm:text-base text-[#1C1917] leading-relaxed"
                      >
                        <span className="font-serif font-bold text-[#8F6B29] tabular-nums shrink-0 mt-0.5">
                          {idx + 1}.
                        </span>
                        <span>{point}</span>
                      </li>
                    ))}
                  </ol>
                </div>
              </div>

              {chapter.comparisons.map((comp, idx) => (
                <div
                  key={idx}
                  className="bg-white border border-[#E5E1D8] rounded-xl overflow-hidden"
                >
                  <div className="p-6 sm:p-8 border-b border-[#E5E1D8] space-y-3">
                    <div className="text-xs text-[#57534E]">{comp.surahRef}</div>
                    <h3 className="font-serif text-2xl font-bold text-[#1C1917]">
                      {comp.title}
                    </h3>
                    <div className="pt-2 font-serif text-2xl sm:text-3xl font-bold text-[#14453D]">
                      ﴿ {comp.quranicExample} ﴾
                    </div>
                  </div>

                  <div className="divide-y divide-[#E5E1D8]">
                    {comp.readings.map((r, rIdx) => (
                      <div
                        key={rIdx}
                        className="p-5 sm:px-8 grid grid-cols-1 md:grid-cols-12 gap-3 md:gap-6 items-start"
                      >
                        <div className="md:col-span-4 text-sm font-semibold text-[#1C1917]">
                          {r.readers}
                        </div>
                        <div className="md:col-span-3 font-serif text-lg font-bold text-[#14453D]">
                          {r.howRead}
                        </div>
                        <div className="md:col-span-5 text-sm text-[#57534E] leading-relaxed">
                          {r.detail}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </section>
          )}

          {/* TAB 4: CHAPTER QUIZ */}
          {activeTab === 'quiz' && (
            <section className="bg-white border border-[#E5E1D8] rounded-xl p-6 sm:p-8 space-y-8">
              <div className="space-y-1.5 pb-5 border-b border-[#E5E1D8]">
                <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#1C1917]">
                  تأكيد فهم الباب
                </h2>
                <p className="text-sm text-[#57534E]">
                  أجب عن الأسئلة التالية للتأكد من ترسيخ قصة هذا الباب وأبياته في ذهنك.
                </p>
              </div>

              {chapter.quiz.length === 0 ? (
                <div className="py-8 text-center space-y-4">
                  <p className="text-sm text-[#57534E]">
                    اضغط أدناه لتوليد أسئلة مراجعة مخصصة لهذا الباب ({chapter.classicalBab}) مع شرح الإجابات.
                  </p>
                  {chapterStoryError && (
                    <p role="alert" className="text-xs text-red-700">
                      {chapterStoryError}
                    </p>
                  )}
                  <button
                    type="button"
                    disabled={loadingChapterStory}
                    onClick={handleLoadDetailedChapterStory}
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#14453D] hover:bg-[#0E342E] rounded-lg transition-colors cursor-pointer disabled:opacity-60"
                  >
                    {loadingChapterStory && <Loader2 className="w-4 h-4 animate-spin" />}
                    <span>
                      {loadingChapterStory
                        ? 'جارٍ إعداد أسئلة الباب...'
                        : 'إعداد اختبار فهم لهذا الباب'}
                    </span>
                  </button>
                </div>
              ) : (
                <>
                  <div className="space-y-8">
                    {chapter.quiz.map((q, qIdx) => {
                      const chosen = quizAnswers[q.id];
                      const answered = chosen !== undefined;
                      const isCorrect = chosen === q.correctIndex;

                      return (
                        <div
                          key={q.id}
                          className={
                            qIdx > 0 ? 'pt-6 border-t border-[#E5E1D8] space-y-4' : 'space-y-4'
                          }
                        >
                          <h3 className="text-base sm:text-lg font-semibold text-[#1C1917]">
                            <span className="text-[#8F6B29] tabular-nums ml-2">
                              {qIdx + 1}.
                            </span>
                            {q.question}
                          </h3>

                          <div className="space-y-2.5">
                            {q.options.map((opt, optIdx) => {
                              const selectedThis = chosen === optIdx;
                              const rightOption = optIdx === q.correctIndex;
                              let styleClass =
                                'bg-[#F9F8F5] border-[#E5E1D8] text-[#1C1917] hover:border-[#14453D]';
                              if (answered) {
                                if (rightOption) {
                                  styleClass =
                                    'bg-[#14453D]/10 border-[#14453D] text-[#14453D] font-medium';
                                } else if (selectedThis) {
                                  styleClass = 'bg-red-50 border-red-300 text-red-800';
                                } else {
                                  styleClass =
                                    'bg-[#F9F8F5] border-[#E5E1D8] text-[#57534E] opacity-75';
                                }
                              }

                              return (
                                <button
                                  key={optIdx}
                                  type="button"
                                  onClick={() => handleSelectAnswer(q.id, optIdx)}
                                  className={`w-full text-right px-4 py-3 rounded-lg border text-sm sm:text-base transition-colors flex items-center justify-between gap-3 cursor-pointer ${styleClass}`}
                                >
                                  <span>{opt}</span>
                                  {answered && rightOption && (
                                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#14453D] whitespace-nowrap">
                                      <CheckCircle2 className="w-4 h-4" />
                                      صحيحة
                                    </span>
                                  )}
                                  {answered && selectedThis && !rightOption && (
                                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-700 whitespace-nowrap">
                                      <XCircle className="w-4 h-4" />
                                      غير دقيقة
                                    </span>
                                  )}
                                </button>
                              );
                            })}
                          </div>

                          {answered && (
                            <div className="p-4 rounded-lg bg-[#F9F8F5] border border-[#E5E1D8] text-sm text-[#1C1917] leading-relaxed">
                              <span
                                className={`font-semibold ${
                                  isCorrect ? 'text-[#14453D]' : 'text-red-700'
                                }`}
                              >
                                {isCorrect ? 'إجابة صحيحة — ' : 'توضيح الإجابة الصحيحة — '}
                              </span>
                              {q.explanation}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {allQuizAnswered && (
                    <div className="pt-6 border-t border-[#E5E1D8] flex flex-wrap items-center justify-between gap-4">
                      <div className="text-sm font-medium text-[#1C1917] tabular-nums">
                        نتيجتك في هذا الباب: {correctCount} من {chapter.quiz.length}
                      </div>
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => setQuizAnswers({})}
                          className="px-4 py-2 text-xs font-medium text-[#57534E] bg-[#F9F8F5] border border-[#E5E1D8] hover:border-[#14453D] rounded-lg cursor-pointer"
                        >
                          إعادة المحاولة
                        </button>
                        {!isCompleted && (
                          <button
                            type="button"
                            onClick={() => onToggleComplete(chapter.id)}
                            className="px-4 py-2 text-xs font-medium text-white bg-[#14453D] hover:bg-[#0E342E] rounded-lg cursor-pointer"
                          >
                            اعتماد الباب كمكتمل
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </>
              )}
            </section>
          )}

          {/* Footer Chapter-to-Chapter Navigation */}
          <nav
            aria-label="التنقل بين الأبواب"
            className="pt-8 border-t border-[#E5E1D8] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4"
          >
            {prevChapter ? (
              <button
                type="button"
                onClick={() => onSelectChapter(prevChapter.id)}
                className="flex items-center gap-3 px-5 py-3.5 bg-white border border-[#E5E1D8] hover:border-[#14453D] rounded-xl text-right transition-colors cursor-pointer"
              >
                <ArrowRight className="w-4 h-4 text-[#14453D] shrink-0" />
                <div>
                  <div className="text-xs text-[#57534E]">الباب السابق</div>
                  <div className="text-sm font-semibold text-[#1C1917]">
                    {prevChapter.title}
                  </div>
                </div>
              </button>
            ) : (
              <div />
            )}

            {nextChapter && (
              <button
                type="button"
                onClick={() => onSelectChapter(nextChapter.id)}
                className="flex items-center justify-between sm:justify-end gap-3 px-5 py-3.5 bg-[#14453D] hover:bg-[#0E342E] text-white rounded-xl text-right transition-colors cursor-pointer"
              >
                <div>
                  <div className="text-xs text-white/75">الباب التالي</div>
                  <div className="text-sm font-semibold">{nextChapter.title}</div>
                </div>
                <ArrowLeft className="w-4 h-4 shrink-0" />
              </button>
            )}
          </nav>
        </article>
      </div>
    </main>
  );
}
