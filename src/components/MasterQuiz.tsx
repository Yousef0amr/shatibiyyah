import { useMemo, useState } from 'react';
import { CheckCircle2, RotateCcw, XCircle } from 'lucide-react';
import { Chapter } from '../data/types';
import { COLLECTIVE_SYMBOLS, SEVEN_QARIS } from '../data/symbols';

type QuizMode = 'chapters' | 'symbols';

interface MasterQuizProps {
  chapters: Chapter[];
  onOpenChapter: (chapterId: string) => void;
}

interface UnifiedQuestion {
  id: string;
  sourceLabel: string;
  chapterId?: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export function MasterQuiz({ chapters, onOpenChapter }: MasterQuizProps) {
  const [mode, setMode] = useState<QuizMode>('chapters');
  const [chapterFilter, setChapterFilter] = useState<string>('all');
  const [answers, setAnswers] = useState<Record<string, number>>({});

  const symbolQuestions: UnifiedQuestion[] = useMemo(() => {
    const qariPrompts: UnifiedQuestion[] = [
      {
        id: 'sym-1',
        sourceLabel: 'تدريب الرموز الفردية',
        question: 'إلى مَن يرمز حرف «الجيم (ج)» في مجموعة «أبج»؟',
        options: ['قالون عن نافع', 'ورش عن نافع', 'ابن كثير المكي'],
        correctIndex: 1,
        explanation: 'في مجموعة «أبج»: الألف لنافع، والباء لقالون، والجيم لورش.',
      },
      {
        id: 'sym-2',
        sourceLabel: 'تدريب الرموز الفردية',
        question: 'ما الثلاثية الحرفية المخصصة للإمام عاصم الكوفي وراويَيه (شعبة وحفص)؟',
        options: ['حطي', 'نصع', 'فضق'],
        correctIndex: 1,
        explanation: 'مجموعة عاصم هي «نصع»: النون لعاصم، والصاد لشعبة، والعين لحفص.',
      },
      {
        id: 'sym-3',
        sourceLabel: 'تدريب الرموز الفردية',
        question: 'إلى مَن يرمز حرف «الياء (ي)» من مجموعة «حطي»؟',
        options: [
          'السوسي عن أبي عمرو البصري',
          'الدوري عن الكسائي',
          'هشام عن ابن عامر',
        ],
        correctIndex: 0,
        explanation: 'مجموعة «حطي» لأبي عمرو البصري (ح)، والدوري (ط)، والسوسي (ي).',
      },
      {
        id: 'sym-4',
        sourceLabel: 'تدريب الرموز الجماعية',
        question: 'مَن هم القراء الذين تجمعهم الكلمة الرمزية «حَرَمِيٌّ»؟',
        options: [
          'عاصم وحمزة والكسائي',
          'نافع المدني وابن كثير المكي',
          'ابن كثير وأبو عمرو البصري',
        ],
        correctIndex: 1,
        explanation: '«حرمي» نسبة إلى الحرمين الشريفين: المدينة المنورة (نافع) ومكة المكرمة (ابن كثير).',
      },
      {
        id: 'sym-5',
        sourceLabel: 'تدريب الرموز الجماعية',
        question: 'ما الفرق بين الرمزين الكلميين «صُحْبَة» و«صِحَاب»؟',
        options: [
          'صحبة تضم شعبة مع حمزة والكسائي، وصحاب تضم حفصاً مع حمزة والكسائي',
          'صحبة لنافع وحده، وصحاب لابن عامر',
          'لا فرق بينهما في الشاطبية',
        ],
        correctIndex: 0,
        explanation: 'كلاهما يشترك في حمزة والكسائي، لكن «صحبة» معهما شعبة، و«صحاب» معهما حفص.',
      },
      {
        id: 'sym-6',
        sourceLabel: 'تدريب الرموز الجماعية',
        question: 'إلى مَن يرمز الحرف الجماعي «ش» في منظومة الشاطبية؟',
        options: [
          'ابن عامر الشامي وحده',
          'حمزة والكسائي معاً',
          'الستة غير نافع',
        ],
        correctIndex: 1,
        explanation: 'الشين للأخوين حمزة والكسائي معاً كما في «وحمزة والكسائي شين محصلا».',
      },
    ];
    // Touch imports cleanly for reference counts
    if (SEVEN_QARIS.length > 0 && COLLECTIVE_SYMBOLS.length > 0) {
      return qariPrompts;
    }
    return qariPrompts;
  }, []);

  const activeQuestions: UnifiedQuestion[] = useMemo(() => {
    if (mode === 'symbols') return symbolQuestions;
    return chapters
      .filter((ch) => chapterFilter === 'all' || ch.id === chapterFilter)
      .flatMap((ch) =>
        ch.quiz.map((q) => ({
          id: q.id,
          sourceLabel: `الفصل 0${ch.number} · ${ch.classicalBab}`,
          chapterId: ch.id,
          question: q.question,
          options: q.options,
          correctIndex: q.correctIndex,
          explanation: q.explanation,
        }))
      );
  }, [mode, chapterFilter, chapters, symbolQuestions]);

  const answeredCount = activeQuestions.filter((q) => answers[q.id] !== undefined).length;
  const correctCount = activeQuestions.filter(
    (q) => answers[q.id] === q.correctIndex
  ).length;

  const handleReset = () => {
    setAnswers({});
  };

  return (
    <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14 space-y-10">
      <header className="space-y-3 pb-6 border-b border-[#E5E1D8]">
        <div className="text-xs sm:text-sm text-[#8F6B29] font-medium">
          مراجعة وتثبيت الفهم
        </div>
        <h1 className="font-serif text-3xl sm:text-4xl font-bold text-[#1C1917]">
          اختبر فهمك في الشاطبية ورموزها
        </h1>
        <p className="text-base text-[#57534E] leading-relaxed">
          اختر بين اختبار فصول الأصول وأبياتها، أو تدريب فك رموز القراء السبعة ورواتهم.
        </p>
      </header>

      {/* Controls Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div
          role="tablist"
          aria-label="نوع الاختبار"
          className="inline-flex items-center gap-1 p-1 bg-[#EFECE5] rounded-lg self-start"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'chapters'}
            onClick={() => {
              setMode('chapters');
              setAnswers({});
            }}
            className={`px-4 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              mode === 'chapters'
                ? 'bg-white text-[#14453D] shadow-xs'
                : 'text-[#57534E] hover:text-[#1C1917]'
            }`}
          >
            اختبار الفصول والأبيات
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'symbols'}
            onClick={() => {
              setMode('symbols');
              setAnswers({});
            }}
            className={`px-4 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              mode === 'symbols'
                ? 'bg-white text-[#14453D] shadow-xs'
                : 'text-[#57534E] hover:text-[#1C1917]'
            }`}
          >
            تدريب فك الرموز
          </button>
        </div>

        <div className="flex items-center gap-3">
          {mode === 'chapters' && (
            <select
              value={chapterFilter}
              onChange={(e) => {
                setChapterFilter(e.target.value);
                setAnswers({});
              }}
              aria-label="تصفية الأسئلة حسب الفصل"
              className="bg-white border border-[#E5E1D8] rounded-lg px-3.5 py-2 text-sm text-[#1C1917] focus:outline-none focus:border-[#14453D]"
            >
              <option value="all">جميع الفصول ({chapters.length})</option>
              {chapters.map((ch) => (
                <option key={ch.id} value={ch.id}>
                  0{ch.number}. {ch.title}
                </option>
              ))}
            </select>
          )}

          {answeredCount > 0 && (
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#57534E] bg-white border border-[#E5E1D8] hover:border-[#14453D] hover:text-[#14453D] rounded-lg cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>إعادة</span>
            </button>
          )}
        </div>
      </div>

      {/* Live Progress Summary Strip */}
      <div className="flex flex-wrap items-center justify-between gap-4 py-3.5 px-5 bg-white border border-[#E5E1D8] rounded-xl text-sm">
        <div className="text-[#57534E] tabular-nums">
          أجبت عن <span className="font-semibold text-[#1C1917]">{answeredCount}</span> من{' '}
          <span className="font-semibold text-[#1C1917]">{activeQuestions.length}</span> سؤالاً
        </div>
        <div className="text-[#14453D] font-semibold tabular-nums">
          الإجابات الصحيحة: {correctCount} / {answeredCount || activeQuestions.length}
        </div>
      </div>

      {/* Questions List */}
      <div className="space-y-6">
        {activeQuestions.map((q, idx) => {
          const chosen = answers[q.id];
          const answered = chosen !== undefined;
          const isCorrect = chosen === q.correctIndex;

          return (
            <article
              key={q.id}
              className="bg-white border border-[#E5E1D8] rounded-xl p-6 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#57534E]">
                <span>{q.sourceLabel}</span>
                {q.chapterId && (
                  <button
                    type="button"
                    onClick={() => onOpenChapter(q.chapterId!)}
                    className="text-[#14453D] hover:underline cursor-pointer"
                  >
                    مراجعة الفصل
                  </button>
                )}
              </div>

              <h2 className="text-base sm:text-lg font-semibold text-[#1C1917] leading-relaxed">
                <span className="font-serif text-[#8F6B29] tabular-nums ml-2">
                  {idx + 1}.
                </span>
                {q.question}
              </h2>

              <div className="space-y-2.5">
                {q.options.map((opt, optIdx) => {
                  const selectedThis = chosen === optIdx;
                  const rightOption = optIdx === q.correctIndex;

                  let btnClass =
                    'bg-[#F9F8F5] border-[#E5E1D8] text-[#1C1917] hover:border-[#14453D]';
                  if (answered) {
                    if (rightOption) {
                      btnClass =
                        'bg-[#14453D]/10 border-[#14453D] text-[#14453D] font-medium';
                    } else if (selectedThis) {
                      btnClass = 'bg-red-50 border-red-300 text-red-800';
                    } else {
                      btnClass = 'bg-[#F9F8F5] border-[#E5E1D8] text-[#57534E] opacity-75';
                    }
                  }

                  return (
                    <button
                      key={optIdx}
                      type="button"
                      onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: optIdx }))}
                      className={`w-full text-right px-4 py-3 rounded-lg border text-sm sm:text-base transition-colors flex items-center justify-between gap-3 cursor-pointer ${btnClass}`}
                    >
                      <span>{opt}</span>
                      {answered && rightOption && (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#14453D] whitespace-nowrap">
                          <CheckCircle2 className="w-4 h-4" />
                          إجابة صحيحة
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
                    {isCorrect ? 'أحسنت — ' : 'التوضيح — '}
                  </span>
                  {q.explanation}
                </div>
              )}
            </article>
          );
        })}
      </div>
    </main>
  );
}
