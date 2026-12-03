import { useEffect, useState } from 'react';
import {
  ALL_SHATIBIYYAH_CHAPTERS,
  TOTAL_SHATIBIYYAH_VERSES,
} from './data/shatibiyyahCatalog';
import { AppView, Navbar } from './components/Navbar';
import { OverviewHome } from './components/OverviewHome';
import { ChapterReader } from './components/ChapterReader';
import { SymbolDecoder } from './components/SymbolDecoder';
import { MasterQuiz } from './components/MasterQuiz';
import { VoiceOption } from './utils/audioPlayer';

const STORAGE_COMPLETED_KEY = 'shatibiyyah_completed_chapters_v2';
const STORAGE_LAST_CHAPTER_KEY = 'shatibiyyah_last_chapter_v2';

export default function App() {
  const [activeView, setActiveView] = useState<AppView>('home');
  const [voice, setVoice] = useState<VoiceOption>('hamed');
  const [initialVerseNumber, setInitialVerseNumber] = useState<number | null>(null);

  const [activeChapterId, setActiveChapterId] = useState<string>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_LAST_CHAPTER_KEY);
      if (saved && ALL_SHATIBIYYAH_CHAPTERS.some((c) => c.id === saved)) {
        return saved;
      }
    } catch {
      // Ignore storage access errors
    }
    return ALL_SHATIBIYYAH_CHAPTERS[0].id;
  });

  const [completedChapterIds, setCompletedChapterIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_COMPLETED_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          return parsed.filter((id): id is string => typeof id === 'string');
        }
      }
    } catch {
      // Ignore storage errors
    }
    return [];
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_COMPLETED_KEY, JSON.stringify(completedChapterIds));
    } catch {
      // Ignore storage errors
    }
  }, [completedChapterIds]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_LAST_CHAPTER_KEY, activeChapterId);
    } catch {
      // Ignore storage errors
    }
  }, [activeChapterId]);

  const handleOpenChapter = (chapterId: string, verseNumber?: number) => {
    setActiveChapterId(chapterId);
    setInitialVerseNumber(verseNumber ?? null);
    setActiveView('reader');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleComplete = (chapterId: string) => {
    setCompletedChapterIds((prev) =>
      prev.includes(chapterId)
        ? prev.filter((id) => id !== chapterId)
        : [...prev, chapterId]
    );
  };

  const handleNavigate = (view: AppView) => {
    setActiveView(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const nextUnfinishedChapter =
    ALL_SHATIBIYYAH_CHAPTERS.find((c) => !completedChapterIds.includes(c.id)) ||
    ALL_SHATIBIYYAH_CHAPTERS[0];

  const ctaLabel =
    completedChapterIds.length > 0 &&
    completedChapterIds.length < ALL_SHATIBIYYAH_CHAPTERS.length
      ? `أكمل الباب ${String(nextUnfinishedChapter.number).padStart(2, '0')}`
      : 'ابدأ القصة الأولى';

  // Chapters that already contain curated quizzes for the MasterQuiz filter dropdown
  const quizChapters = ALL_SHATIBIYYAH_CHAPTERS.filter((c) => c.quiz.length > 0);

  return (
    <div className="min-h-screen flex flex-col bg-[#F9F8F5] text-[#1C1917]">
      <Navbar
        activeView={activeView}
        onNavigate={handleNavigate}
        onStartReading={() => handleOpenChapter(nextUnfinishedChapter.id)}
        ctaLabel={ctaLabel}
      />

      <div className="flex-1">
        {activeView === 'home' && (
          <OverviewHome
            chapters={ALL_SHATIBIYYAH_CHAPTERS}
            completedChapterIds={completedChapterIds}
            voice={voice}
            onVoiceChange={setVoice}
            onOpenChapter={handleOpenChapter}
            onOpenSymbols={() => handleNavigate('symbols')}
            onOpenQuiz={() => handleNavigate('quiz')}
          />
        )}

        {activeView === 'reader' && (
          <ChapterReader
            chapters={ALL_SHATIBIYYAH_CHAPTERS}
            activeChapterId={activeChapterId}
            initialVerseNumber={initialVerseNumber}
            completedChapterIds={completedChapterIds}
            voice={voice}
            onVoiceChange={setVoice}
            onSelectChapter={handleOpenChapter}
            onToggleComplete={handleToggleComplete}
            onOpenSymbols={() => handleNavigate('symbols')}
          />
        )}

        {activeView === 'symbols' && <SymbolDecoder />}

        {activeView === 'quiz' && (
          <MasterQuiz
            chapters={quizChapters}
            onOpenChapter={handleOpenChapter}
          />
        )}
      </div>

      {/* Quiet Editorial Footer */}
      <footer className="border-t border-[#E5E1D8] mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs sm:text-sm text-[#57534E]">
          <div>
            حكايات الشاطبية — متن حرز الأماني ووجه التهاني كاملاً ({TOTAL_SHATIBIYYAH_VERSES} بيتاً) مع القصص والشرح والصوت.
          </div>
          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={() => handleNavigate('reader')}
              className="hover:text-[#14453D] transition-colors cursor-pointer"
            >
              الأبواب الـ {ALL_SHATIBIYYAH_CHAPTERS.length}
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('symbols')}
              className="hover:text-[#14453D] transition-colors cursor-pointer"
            >
              مفاتيح الرموز
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('quiz')}
              className="hover:text-[#14453D] transition-colors cursor-pointer"
            >
              اختبر فهمك
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
