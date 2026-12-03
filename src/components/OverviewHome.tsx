import { useMemo, useState } from 'react';
import { ArrowLeft, CheckCircle2, Play, Search } from 'lucide-react';
import { Chapter, ChapterCategory } from '../data/types';
import {
  stripArabicDiacritics,
  TOTAL_SHATIBIYYAH_VERSES,
} from '../data/shatibiyyahCatalog';
import { VoiceOption } from '../utils/audioPlayer';
import { ResilientImage } from './ResilientImage';
import { StoryVideoPlayer } from './StoryVideoPlayer';

interface OverviewHomeProps {
  chapters: Chapter[];
  completedChapterIds: string[];
  voice: VoiceOption;
  onVoiceChange: (voice: VoiceOption) => void;
  onOpenChapter: (chapterId: string, initialVerseNumber?: number) => void;
  onOpenSymbols: () => void;
  onOpenQuiz: () => void;
}

type FilterTab = 'all' | ChapterCategory;

export function OverviewHome({
  chapters,
  completedChapterIds,
  voice,
  onVoiceChange,
  onOpenChapter,
  onOpenSymbols,
  onOpenQuiz,
}: OverviewHomeProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<FilterTab>('all');
  const [previewChapterId, setPreviewChapterId] = useState<string>(chapters[0].id);

  const previewChapter =
    chapters.find((c) => c.id === previewChapterId) || chapters[0];

  const completedCount = completedChapterIds.length;

  const usulCount = useMemo(
    () => chapters.filter((c) => c.category === 'usul').length,
    [chapters]
  );
  const farshCount = useMemo(
    () => chapters.filter((c) => c.category === 'farsh').length,
    [chapters]
  );
  const khatimahCount = useMemo(
    () => chapters.filter((c) => c.category === 'khatimah').length,
    [chapters]
  );

  // Featured video playlist shows the rich foundational Usul chapters + Al-Baqarah + Al-Khatimah
  const videoPlaylist = useMemo(() => {
    const preferredStarts = [1, 95, 100, 108, 116, 158, 168, 183, 291, 445, 1134, 1160];
    return preferredStarts
      .map((start) => chapters.find((c) => c.startVerse === start))
      .filter((c): c is Chapter => Boolean(c));
  }, [chapters]);

  const featuredChapters = useMemo(
    () => chapters.filter((c) => Boolean(c.image)).slice(0, 3),
    [chapters]
  );

  const normalizedQuery = stripArabicDiacritics(searchQuery.trim());
  const numericQuery = /^\d+$/.test(searchQuery.trim())
    ? Number(searchQuery.trim())
    : null;

  // Direct verse search across all 1,173 verses when user types a word or verse number
  const matchedVerses = useMemo(() => {
    if (!normalizedQuery || normalizedQuery.length < 2) {
      if (numericQuery && numericQuery >= 1 && numericQuery <= TOTAL_SHATIBIYYAH_VERSES) {
        const ch = chapters.find(
          (c) => numericQuery >= c.startVerse && numericQuery <= c.endVerse
        );
        const v = ch?.verses.find((item) => item.number === numericQuery);
        return ch && v ? [{ chapter: ch, verse: v }] : [];
      }
      return [];
    }

    const hits: { chapter: Chapter; verse: Chapter['verses'][number] }[] = [];
    for (const ch of chapters) {
      for (const v of ch.verses) {
        if (
          (numericQuery && v.number === numericQuery) ||
          stripArabicDiacritics(`${v.sadr} ${v.ajuz}`).includes(normalizedQuery)
        ) {
          hits.push({ chapter: ch, verse: v });
          if (hits.length >= 12) return hits;
        }
      }
    }
    return hits;
  }, [chapters, normalizedQuery, numericQuery]);

  const filteredChapters = useMemo(() => {
    return chapters.filter((ch) => {
      if (categoryFilter !== 'all' && ch.category !== categoryFilter) {
        return false;
      }
      if (!normalizedQuery && !numericQuery) return true;
      if (numericQuery && numericQuery >= ch.startVerse && numericQuery <= ch.endVerse) {
        return true;
      }
      return (
        stripArabicDiacritics(ch.title).includes(normalizedQuery) ||
        stripArabicDiacritics(ch.classicalBab).includes(normalizedQuery) ||
        stripArabicDiacritics(ch.shortHook).includes(normalizedQuery)
      );
    });
  }, [chapters, categoryFilter, normalizedQuery, numericQuery]);

  const categoryLabel = (cat: ChapterCategory) =>
    cat === 'usul' ? 'الأصول' : cat === 'farsh' ? 'فرش الحروف' : 'المخارج والخاتمة';

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-16 space-y-16 lg:space-y-24">
      {/* Hero Section */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
        <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
          <div className="text-sm text-[#57534E] flex items-center gap-2 tabular-nums">
            <span>حرز الأماني ووجه التهاني كاملاً</span>
            <span aria-hidden="true">·</span>
            <span>{TOTAL_SHATIBIYYAH_VERSES} بيتاً مشكولاً</span>
          </div>

          <h1 className="font-serif text-4xl sm:text-5xl lg:text-[3.35rem] font-bold text-[#1C1917] leading-[1.28]">
            الشاطبية كاملةً بالقصص والفيديوهات التوضيحية والسرد الصوتي
          </h1>

          <p className="text-base sm:text-lg text-[#57534E] leading-relaxed max-w-xl">
            جميع أبواب منظومة الشاطبية الـ {chapters.length} (الأصول وفرش الحروف لجميع
            السور والمخارج والخاتمة) بأبياتها الـ {TOTAL_SHATIBIYYAH_VERSES} كاملةً ومشكولة،
            مع شرح مبسّط لكل بيت وصوت عربي فصيح وفيديوهات توضيحية متحركة.
          </p>

          <div className="flex flex-wrap items-center gap-4 pt-2">
            <a
              href="#video-cinema"
              className="inline-flex items-center gap-2 px-6 py-3 text-sm font-medium text-white bg-[#14453D] hover:bg-[#0E342E] rounded-lg transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14453D]"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>شاهد الفيديو التوضيحي الآن</span>
            </a>

            <button
              type="button"
              onClick={() => onOpenChapter(chapters[0].id)}
              className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium text-[#1C1917] bg-white border border-[#E5E1D8] hover:border-[#14453D] hover:text-[#14453D] rounded-lg transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14453D]"
            >
              <span>تصفّح الأبواب الـ {chapters.length}</span>
              <ArrowLeft className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="lg:col-span-6 flex flex-col">
          <div className="flex-1 overflow-hidden rounded-xl border border-[#E5E1D8] bg-[#EFECE5]">
            <ResilientImage
              src="/src/assets/images/hero_shatibiyyah_manuscript_1796300895597.jpg"
              alt="مكتب علمي أندلسي بمخطوطة مفتوحة وقلم قصب وضوء صباحي عبر المشربية"
              fallbackTitle="مخطوطة حرز الأماني ووجه التهاني"
              className="w-full h-72 sm:h-80 lg:h-full object-cover"
            />
          </div>
          <p className="text-xs text-[#57534E] mt-2.5">
            المدرسة الفاضلية بالقاهرة — حيث أملى الإمام الشاطبي قصيدته اللامية في {TOTAL_SHATIBIYYAH_VERSES} بيتاً.
          </p>
        </div>
      </section>

      {/* Full-width 4-Column Editorial Overview Strip */}
      <section
        aria-label="ملخص المتن الكامل"
        className="grid grid-cols-2 lg:grid-cols-4 gap-6 py-7 border-y border-[#E5E1D8]"
      >
        <div className="space-y-1">
          <div className="font-serif text-3xl font-bold text-[#14453D] tabular-nums">
            {chapters.length} باباً
          </div>
          <div className="text-sm text-[#57534E]">الأصول ({usulCount}) وفرش السور ({farshCount}) والخاتمة ({khatimahCount})</div>
        </div>
        <div className="space-y-1">
          <div className="font-serif text-3xl font-bold text-[#14453D] tabular-nums">
            {TOTAL_SHATIBIYYAH_VERSES} بيتاً
          </div>
          <div className="text-sm text-[#57534E]">النص الكامل بالتشكيل مع الشرح والإنشاد لكل بيت</div>
        </div>
        <div className="space-y-1">
          <div className="font-serif text-3xl font-bold text-[#14453D] tabular-nums">
            35 رمزاً
          </div>
          <div className="text-sm text-[#57534E]">للقراء السبعة ورواتهم الأربعة عشر</div>
        </div>
        <div className="space-y-1">
          <div className="font-serif text-3xl font-bold text-[#14453D] tabular-nums">
            {completedCount} / {chapters.length}
          </div>
          <div className="text-sm text-[#57534E]">تقدّمك الشخصي في ختم المنظومة</div>
        </div>
      </section>

      {/* Interactive Story Cinema & Audio Library */}
      <section id="video-cinema" className="space-y-6 scroll-mt-24">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <h2 className="font-serif text-3xl font-bold text-[#1C1917]">
              مسرح القصص والفيديوهات التوضيحية الناطقة
            </h2>
            <p className="text-sm sm:text-base text-[#57534E]">
              اختر أي باب وشغّل الفيديو التوضيحي بالصوت العربي الفصيح والرسوم المتحركة، أو افتح جميع أبياته المشروحة.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onOpenChapter(previewChapter.id)}
            className="text-sm font-medium text-[#14453D] hover:underline underline-offset-4 whitespace-nowrap shrink-0 self-start sm:self-auto cursor-pointer"
          >
            افتح {previewChapter.classicalBab} ({previewChapter.verses.length} بيتاً) ←
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8">
            <StoryVideoPlayer
              chapter={previewChapter}
              voice={voice}
              onVoiceChange={onVoiceChange}
              compact
            />
          </div>

          <div className="lg:col-span-4 bg-white border border-[#E5E1D8] rounded-xl overflow-hidden">
            <div className="px-4 py-3 border-b border-[#E5E1D8] flex items-center justify-between">
              <span className="text-sm font-semibold text-[#1C1917]">
                حلقات مختارة من الأبواب
              </span>
              <span className="text-xs text-[#57534E] tabular-nums">
                صوت + رسوم
              </span>
            </div>
            <div className="divide-y divide-[#E5E1D8] max-h-[430px] overflow-y-auto">
              {videoPlaylist.map((ch) => {
                const isSelected = ch.id === previewChapter.id;
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => setPreviewChapterId(ch.id)}
                    className={`w-full text-right px-4 py-3 transition-colors flex items-start gap-3 cursor-pointer ${
                      isSelected
                        ? 'bg-[#14453D]/10 text-[#14453D]'
                        : 'hover:bg-[#F9F8F5] text-[#1C1917]'
                    }`}
                  >
                    <span className="font-serif text-base font-bold text-[#8F6B29] tabular-nums shrink-0 mt-0.5">
                      {String(ch.number).padStart(2, '0')}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-semibold truncate">{ch.title}</div>
                      <div className="text-xs text-[#57534E] mt-0.5 tabular-nums truncate">
                        {ch.verseRange} · {ch.verses.length} بيتاً
                      </div>
                    </div>
                    <Play
                      className={`w-4 h-4 shrink-0 mt-1 ${
                        isSelected ? 'text-[#14453D] fill-current' : 'text-[#57534E]'
                      }`}
                    />
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Featured Visual Chapters */}
      <section className="space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-2">
            <h2 className="font-serif text-3xl font-bold text-[#1C1917]">
              مدخل الرحلة: أبواب التأسيس الأولى
            </h2>
            <p className="text-sm sm:text-base text-[#57534E]">
              ابدأ بهذه المحطات التأسيسية لفهم منهج الإمام الشاطبي ورموزه قبل الانطلاق في سائر الأبواب والسور.
            </p>
          </div>
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={onOpenSymbols}
              className="text-sm font-medium text-[#14453D] hover:underline underline-offset-4 whitespace-nowrap cursor-pointer"
            >
              مفاتيح الرموز
            </button>
            <button
              type="button"
              onClick={onOpenQuiz}
              className="text-sm font-medium text-[#14453D] hover:underline underline-offset-4 whitespace-nowrap cursor-pointer"
            >
              اختبر فهمك ←
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {featuredChapters.map((chapter) => {
            const isCompleted = completedChapterIds.includes(chapter.id);
            return (
              <article
                key={chapter.id}
                onClick={() => onOpenChapter(chapter.id)}
                className="group bg-white border border-[#E5E1D8] rounded-xl overflow-hidden flex flex-col hover:border-[#14453D]/60 transition-colors duration-150 cursor-pointer"
              >
                <div className="aspect-[4/3] overflow-hidden bg-[#EFECE5] border-b border-[#E5E1D8]">
                  <ResilientImage
                    src={chapter.image || ''}
                    alt={chapter.imageCaption || chapter.title}
                    fallbackTitle={chapter.classicalBab}
                    className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                  />
                </div>
                <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                  <div className="space-y-2.5">
                    <div className="text-xs text-[#57534E] flex items-center gap-2 tabular-nums">
                      <span>الباب {String(chapter.number).padStart(2, '0')}</span>
                      <span aria-hidden="true">·</span>
                      <span>{chapter.verseRange}</span>
                      <span aria-hidden="true">·</span>
                      <span>{chapter.verses.length} بيتاً</span>
                      {isCompleted && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#14453D] font-medium inline-flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            مكتمل
                          </span>
                        </>
                      )}
                    </div>
                    <h3 className="font-serif text-2xl font-bold text-[#1C1917] group-hover:text-[#14453D] transition-colors">
                      {chapter.title}
                    </h3>
                    <p className="text-sm text-[#57534E] leading-relaxed">
                      {chapter.shortHook}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-[#E5E1D8] flex items-center justify-between text-sm font-medium text-[#14453D]">
                    <span>افتح جميع الأبيات والشرح</span>
                    <ArrowLeft className="w-4 h-4 transition-transform group-hover:-translate-x-1" />
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Complete 78-Chapter & 1,173-Verse Catalogue Index */}
      <section className="space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-[#E5E1D8]">
          <div className="space-y-1.5">
            <h2 className="font-serif text-3xl font-bold text-[#1C1917]">
              فهرس منظومة الشاطبية الكامل ({chapters.length} باباً · {TOTAL_SHATIBIYYAH_VERSES} بيتاً)
            </h2>
            <p className="text-sm text-[#57534E]">
              ابحث باسم أي باب أو سورة أو كلمة قرآنية أو رقم بيت (من 1 إلى {TOTAL_SHATIBIYYAH_VERSES}).
            </p>
          </div>

          <div className="relative w-full lg:w-96">
            <Search className="w-4 h-4 text-[#57534E] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ابحث بكلمة أو رقم بيت (مثلاً: 500 أو البقرة أو الصراط)..."
              aria-label="ابحث في جميع أبواب وأبيات الشاطبية"
              className="w-full bg-white border border-[#E5E1D8] rounded-lg pr-10 pl-4 py-2.5 text-sm text-[#1C1917] placeholder:text-[#78716C] focus:outline-none focus:border-[#14453D] transition-colors"
            />
          </div>
        </div>

        {/* Direct Verse Search Hits Across All 1,173 Verses */}
        {matchedVerses.length > 0 && (
          <div className="bg-white border border-[#E5E1D8] rounded-xl overflow-hidden">
            <div className="px-5 py-3 bg-[#F2EFE9]/70 border-b border-[#E5E1D8] text-xs font-semibold text-[#14453D] tabular-nums">
              نتائج مطابقة في أبيات القصيدة ({matchedVerses.length} {matchedVerses.length === 12 ? 'أول 12 نتيجة' : 'نتائج'})
            </div>
            <div className="divide-y divide-[#E5E1D8]">
              {matchedVerses.map(({ chapter, verse }) => (
                <button
                  key={verse.number}
                  type="button"
                  onClick={() => onOpenChapter(chapter.id, verse.number)}
                  className="w-full text-right px-5 py-3.5 hover:bg-[#F9F8F5] transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-2 cursor-pointer"
                >
                  <div className="space-y-1">
                    <div className="text-xs text-[#57534E] tabular-nums">
                      البيت {verse.number} · {chapter.classicalBab}
                    </div>
                    <div className="font-serif text-lg font-bold text-[#1C1917]">
                      {verse.sadr} &nbsp; ❖ &nbsp; {verse.ajuz}
                    </div>
                  </div>
                  <span className="text-xs font-medium text-[#14453D] whitespace-nowrap shrink-0">
                    اشرح واستمع للبيت ←
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Category Filter Segmented Control */}
        <div
          role="tablist"
          aria-label="تصنيف أبواب الشاطبية"
          className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#EFECE5] rounded-lg"
        >
          {(
            [
              { id: 'all', label: `الكل (${chapters.length})` },
              { id: 'usul', label: `أبواب الأصول (${usulCount})` },
              { id: 'farsh', label: `فرش الحروف — السور (${farshCount})` },
              { id: 'khatimah', label: `التكبير والمخارج والخاتمة (${khatimahCount})` },
            ] as { id: FilterTab; label: string }[]
          ).map((tab) => {
            const active = categoryFilter === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => setCategoryFilter(tab.id)}
                className={`px-4 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-white text-[#14453D] shadow-xs'
                    : 'text-[#57534E] hover:text-[#1C1917]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Chapters Archive List */}
        {filteredChapters.length === 0 ? (
          <div className="py-12 text-center bg-white border border-[#E5E1D8] rounded-xl space-y-2">
            <p className="text-base font-medium text-[#1C1917]">
              لم نعثر على باب يطابق «{searchQuery}»
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setCategoryFilter('all');
              }}
              className="text-sm text-[#14453D] hover:underline cursor-pointer"
            >
              عرض جميع الأبواب الـ {chapters.length}
            </button>
          </div>
        ) : (
          <div className="divide-y divide-[#E5E1D8] border-y border-[#E5E1D8] bg-white rounded-xl overflow-hidden">
            {filteredChapters.map((chapter) => {
              const isCompleted = completedChapterIds.includes(chapter.id);
              return (
                <button
                  key={chapter.id}
                  type="button"
                  onClick={() => onOpenChapter(chapter.id)}
                  className="w-full text-right py-4 px-5 hover:bg-[#F9F8F5] transition-colors duration-150 flex flex-col sm:flex-row sm:items-center justify-between gap-3 group cursor-pointer focus-visible:outline-2 focus-visible:outline-[#14453D]"
                >
                  <div className="flex items-start gap-4">
                    <span className="font-serif text-xl font-bold text-[#8F6B29] tabular-nums w-8 shrink-0 pt-0.5">
                      {String(chapter.number).padStart(2, '0')}
                    </span>
                    <div className="space-y-1">
                      <div className="text-xs text-[#57534E] flex flex-wrap items-center gap-2 tabular-nums">
                        <span>{categoryLabel(chapter.category)}</span>
                        <span aria-hidden="true">·</span>
                        <span>{chapter.verseRange}</span>
                        <span aria-hidden="true">·</span>
                        <span>{chapter.verses.length} بيتاً</span>
                      </div>
                      <h3 className="font-serif text-xl font-bold text-[#1C1917] group-hover:text-[#14453D] transition-colors">
                        {chapter.title}
                      </h3>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 shrink-0 self-end sm:self-center">
                    {isCompleted ? (
                      <span className="text-xs font-medium text-[#14453D] inline-flex items-center gap-1.5 whitespace-nowrap">
                        <CheckCircle2 className="w-4 h-4" />
                        مكتمل
                      </span>
                    ) : (
                      <span className="text-xs text-[#57534E] whitespace-nowrap">
                        افتح الباب
                      </span>
                    )}
                    <ArrowLeft className="w-4 h-4 text-[#57534E] group-hover:text-[#14453D] group-hover:-translate-x-1 transition-all" />
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}
