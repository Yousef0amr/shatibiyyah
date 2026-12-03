import {
  ChapterQuizQuestion,
  StoryScene,
  VerseGlossaryItem,
  VerseSymbolTag,
} from '../data/types';

export interface VerseExplanationPayload {
  simpleExplanation: string;
  practicalTakeaway: string;
  quranicExample?: string;
  glossary: VerseGlossaryItem[];
  symbolsInVerse: VerseSymbolTag[];
}

export interface ChapterStoryPayload {
  storyTitle: string;
  storyIntro: string;
  storyScenes: StoryScene[];
  simplifiedSummary: string;
  keyPrinciples: string[];
  quiz: Omit<ChapterQuizQuestion, 'id'>[];
}

const verseCache = new Map<number, VerseExplanationPayload>();
const chapterCache = new Map<string, ChapterStoryPayload>();

export async function fetchVerseExplanation(params: {
  verseNumber: number;
  sadr: string;
  ajuz: string;
  chapterTitle: string;
  prevVerse?: string;
  nextVerse?: string;
}): Promise<VerseExplanationPayload> {
  const cached = verseCache.get(params.verseNumber);
  if (cached) return cached;

  const response = await fetch('/api/explain/verse', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });

  const data = (await response.json().catch(() => ({}))) as Partial<VerseExplanationPayload> & {
    error?: string;
  };

  if (!response.ok || !data.simpleExplanation) {
    throw new Error(data.error || 'تعذّر تحميل شرح هذا البيت حالياً.');
  }

  const normalized: VerseExplanationPayload = {
    simpleExplanation: data.simpleExplanation,
    practicalTakeaway: data.practicalTakeaway || '',
    quranicExample: data.quranicExample || undefined,
    glossary: Array.isArray(data.glossary) ? data.glossary : [],
    symbolsInVerse: Array.isArray(data.symbolsInVerse)
      ? data.symbolsInVerse.map((s) => ({
          symbol: s.symbol,
          represents: s.represents,
          category:
            s.category === 'فردي' || s.category === 'جماعي' || s.category === 'صريح'
              ? s.category
              : 'فردي',
        }))
      : [],
  };

  verseCache.set(params.verseNumber, normalized);
  return normalized;
}

export async function fetchChapterStory(params: {
  chapterId: string;
  chapterTitle: string;
  verseRange: string;
  sampleVerses: string[];
}): Promise<ChapterStoryPayload> {
  const cached = chapterCache.get(params.chapterId);
  if (cached) return cached;

  const response = await fetch('/api/explain/chapter', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });

  const data = (await response.json().catch(() => ({}))) as Partial<ChapterStoryPayload> & {
    error?: string;
  };

  if (!response.ok || !data.storyTitle || !Array.isArray(data.storyScenes)) {
    throw new Error(data.error || 'تعذّر تحميل القصة التعليمية التفصيلية لهذا الفصل.');
  }

  const normalized: ChapterStoryPayload = {
    storyTitle: data.storyTitle,
    storyIntro: data.storyIntro || '',
    storyScenes: data.storyScenes,
    simplifiedSummary: data.simplifiedSummary || '',
    keyPrinciples: Array.isArray(data.keyPrinciples) ? data.keyPrinciples : [],
    quiz: Array.isArray(data.quiz) ? data.quiz : [],
  };

  chapterCache.set(params.chapterId, normalized);
  return normalized;
}
