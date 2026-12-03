export type ChapterCategory = 'usul' | 'farsh' | 'khatimah';

export interface Rawi {
  name: string;
  symbol: string;
  era: string;
  note: string;
}

export interface Qari {
  id: string;
  order: number;
  name: string;
  city: string;
  symbol: string;
  trioWord: string;
  trioLetters: [string, string, string];
  summary: string;
  rawis: [Rawi, Rawi];
}

export interface CollectiveSymbol {
  code: string;
  type: 'letter' | 'word';
  qariIds: string[];
  membersLabel: string;
  mnemonic: string;
  exampleVerse: string;
}

export interface VerseGlossaryItem {
  term: string;
  meaning: string;
}

export interface VerseSymbolTag {
  symbol: string;
  represents: string;
  category: 'فردي' | 'جماعي' | 'صريح';
}

export interface PoemVerse {
  number: number;
  sadr: string;
  ajuz: string;
  simpleExplanation: string;
  practicalTakeaway: string;
  quranicExample?: string;
  glossary: VerseGlossaryItem[];
  symbolsInVerse: VerseSymbolTag[];
  hasDetailedExplanation?: boolean;
}

export interface StoryScene {
  sceneTitle: string;
  narration: string;
  lessonCue: string;
}

export interface RuleComparison {
  title: string;
  quranicExample: string;
  surahRef: string;
  readings: {
    readers: string;
    howRead: string;
    detail: string;
  }[];
}

export interface ChapterQuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface Chapter {
  id: string;
  number: number;
  category: ChapterCategory;
  title: string;
  classicalBab: string;
  startVerse: number;
  endVerse: number;
  verseRange: string;
  readingTime: string;
  shortHook: string;
  image?: string;
  imageCaption?: string;
  storyTitle: string;
  storyIntro: string;
  storyScenes: StoryScene[];
  simplifiedSummary: string;
  keyPrinciples: string[];
  comparisons: RuleComparison[];
  verses: PoemVerse[];
  quiz: ChapterQuizQuestion[];
  hasCuratedStory?: boolean;
}
