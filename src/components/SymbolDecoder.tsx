import { useState } from 'react';
import { Search } from 'lucide-react';
import { COLLECTIVE_SYMBOLS, SEVEN_QARIS } from '../data/symbols';

type SymbolTab = 'individual' | 'collective-letters' | 'collective-words';

export function SymbolDecoder() {
  const [activeTab, setActiveTab] = useState<SymbolTab>('individual');
  const [selectedQariId, setSelectedQariId] = useState<string>(SEVEN_QARIS[0].id);
  const [lookupInput, setLookupInput] = useState('');

  const selectedQari =
    SEVEN_QARIS.find((q) => q.id === selectedQariId) || SEVEN_QARIS[0];

  const qariCollectiveCodes = COLLECTIVE_SYMBOLS.filter((sym) =>
    sym.qariIds.includes(selectedQari.id)
  );

  // Instant symbol lookup across individual letters, Rawis, and collective codes
  const normalizedQuery = lookupInput.trim();
  const lookupResults = (() => {
    if (!normalizedQuery) return [];
    const results: { code: string; label: string; detail: string; kind: string }[] = [];

    for (const qari of SEVEN_QARIS) {
      if (
        qari.symbol === normalizedQuery ||
        qari.name.includes(normalizedQuery) ||
        qari.trioWord.includes(normalizedQuery)
      ) {
        results.push({
          code: qari.symbol,
          label: qari.name,
          detail: `إمام ${qari.city} — مجموعته: ${qari.trioWord} (${qari.rawis[0].name} و${qari.rawis[1].name})`,
          kind: 'رمز إمام فردي',
        });
      }
      for (const rawi of qari.rawis) {
        if (
          rawi.symbol === normalizedQuery ||
          (normalizedQuery === 'ه' && rawi.symbol === 'هـ') ||
          rawi.name.includes(normalizedQuery)
        ) {
          results.push({
            code: rawi.symbol,
            label: `${rawi.name} عن ${qari.name}`,
            detail: rawi.note,
            kind: 'رمز راوٍ فردي',
          });
        }
      }
    }

    for (const col of COLLECTIVE_SYMBOLS) {
      const cleanCode = col.code.replace(/[ًٌٍَُِّْ]/g, '');
      const cleanQuery = normalizedQuery.replace(/[ًٌٍَُِّْ]/g, '');
      if (
        cleanCode === cleanQuery ||
        cleanCode.includes(cleanQuery) ||
        col.membersLabel.includes(normalizedQuery)
      ) {
        results.push({
          code: col.code,
          label: col.membersLabel,
          detail: `${col.mnemonic} — الشاهد: «${col.exampleVerse}»`,
          kind: col.type === 'letter' ? 'رمز حرفي جماعي' : 'رمز كلمي جماعي',
        });
      }
    }

    return results;
  })();

  const collectiveLetters = COLLECTIVE_SYMBOLS.filter((s) => s.type === 'letter');
  const collectiveWords = COLLECTIVE_SYMBOLS.filter((s) => s.type === 'word');

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14 space-y-12">
      {/* Page Header */}
      <header className="space-y-3 pb-8 border-b border-[#E5E1D8] max-w-3xl">
        <div className="text-xs sm:text-sm text-[#8F6B29] font-medium">
          أبج · دهز · حطي · كلم · نصع · فضق · رست
        </div>
        <h1 className="font-serif text-3xl sm:text-4xl font-bold text-[#1C1917]">
          مفاتيح رموز الشاطبية التفاعلي
        </h1>
        <p className="text-base text-[#57534E] leading-relaxed">
          ابحث عن أي حرف أو كلمة رمزية من منظومة الشاطبية لتعرف فوراً مَن القراء المقصودون،
          أو استعرض القراء السبعة ورواتهم الأربعة عشر ورموزهم الجماعية.
        </p>
      </header>

      {/* Live Quick Symbol Decoder Box */}
      <section className="bg-white border border-[#E5E1D8] rounded-xl p-6 sm:p-8 space-y-5">
        <div className="space-y-1">
          <h2 className="font-serif text-2xl font-bold text-[#1C1917]">
            فكّاك الرمز السريع
          </h2>
          <p className="text-sm text-[#57534E]">
            اكتب أي رمز فردي (مثل: أ، ب، ج، د، ن، ف) أو رمز جماعي (مثل: ث، ش، سما، صحبة، نفر)
            أو اسم قارئ.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#57534E] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={lookupInput}
              onChange={(e) => setLookupInput(e.target.value)}
              placeholder="جرّب كتابة: ج أو سما أو ث أو ورش..."
              aria-label="ابحث عن رمز من رموز الشاطبية"
              className="w-full bg-[#F9F8F5] border border-[#E5E1D8] rounded-lg pr-10 pl-4 py-3 text-base text-[#1C1917] placeholder:text-[#78716C] focus:outline-none focus:border-[#14453D] focus:bg-white transition-colors"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {['أ', 'ج', 'د', 'ن', 'ث', 'ش', 'سما', 'صحبة'].map((sample) => (
              <button
                key={sample}
                type="button"
                onClick={() => setLookupInput(sample)}
                className="px-3.5 py-2.5 text-sm font-serif font-bold bg-[#F9F8F5] border border-[#E5E1D8] hover:border-[#14453D] text-[#14453D] rounded-lg transition-colors cursor-pointer"
              >
                {sample}
              </button>
            ))}
          </div>
        </div>

        {normalizedQuery && (
          <div className="pt-4 border-t border-[#E5E1D8]">
            {lookupResults.length === 0 ? (
              <p className="text-sm text-[#57534E]">
                لا يوجد رمز مطابق لـ«{normalizedQuery}». جرّب حرفاً مفرداً أو إحدى كلمات الرموز مثل «سما» أو «نفر».
              </p>
            ) : (
              <div className="divide-y divide-[#E5E1D8]">
                {lookupResults.map((res, idx) => (
                  <div
                    key={idx}
                    className="py-3.5 flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-6"
                  >
                    <div className="font-serif text-3xl font-bold text-[#14453D] w-20 shrink-0">
                      {res.code}
                    </div>
                    <div className="space-y-1 flex-1">
                      <div className="text-xs text-[#8F6B29]">{res.kind}</div>
                      <div className="text-base font-semibold text-[#1C1917]">{res.label}</div>
                      <p className="text-sm text-[#57534E] leading-relaxed">{res.detail}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Segmented Control for Symbol Categories */}
      <div className="space-y-6">
        <div
          role="tablist"
          aria-label="تصنيف رموز الشاطبية"
          className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#EFECE5] rounded-lg"
        >
          {(
            [
              { id: 'individual', label: 'القراء السبعة (21 حرفاً)' },
              { id: 'collective-letters', label: 'الرموز الحرفية الجماعية (6)' },
              { id: 'collective-words', label: 'الرموز الكلمية الجماعية (8)' },
            ] as { id: SymbolTab; label: string }[]
          ).map((tab) => {
            const selected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={selected}
                onClick={() => setActiveTab(tab.id)}
                className={`px-4 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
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

        {/* View 1: 7 Qaris Interactive Explorer */}
        {activeTab === 'individual' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* 7 Qaris Selector Grid */}
            <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2.5">
              {SEVEN_QARIS.map((qari) => {
                const isSelected = qari.id === selectedQari.id;
                return (
                  <button
                    key={qari.id}
                    type="button"
                    onClick={() => setSelectedQariId(qari.id)}
                    className={`w-full text-right p-4 rounded-xl border transition-colors duration-150 flex items-center justify-between gap-4 cursor-pointer ${
                      isSelected
                        ? 'bg-[#14453D] border-[#14453D] text-white'
                        : 'bg-white border-[#E5E1D8] text-[#1C1917] hover:border-[#14453D]'
                    }`}
                  >
                    <div className="space-y-0.5">
                      <div className="text-base font-bold">{qari.name}</div>
                      <div
                        className={`text-xs ${
                          isSelected ? 'text-white/80' : 'text-[#57534E]'
                        }`}
                      >
                        {qari.city} · {qari.rawis[0].name} و{qari.rawis[1].name}
                      </div>
                    </div>
                    <div
                      className={`font-serif text-2xl font-bold tracking-widest shrink-0 ${
                        isSelected ? 'text-[#E7D7B5]' : 'text-[#14453D]'
                      }`}
                    >
                      {qari.trioWord}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Selected Qari Detail Card */}
            <div className="lg:col-span-7 bg-white border border-[#E5E1D8] rounded-xl p-6 sm:p-8 space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-[#E5E1D8]">
                <div className="space-y-1.5">
                  <div className="text-xs text-[#57534E] tabular-nums">
                    الإمام رقم {selectedQari.order} · {selectedQari.city} · رمز الإمام: «{selectedQari.symbol}»
                  </div>
                  <h3 className="font-serif text-3xl font-bold text-[#1C1917]">
                    {selectedQari.name}
                  </h3>
                </div>
                <div className="font-serif text-4xl font-bold text-[#14453D] tracking-widest">
                  {selectedQari.trioWord}
                </div>
              </div>

              <p className="text-base text-[#1C1917] leading-relaxed">
                {selectedQari.summary}
              </p>

              {/* Two Rawis */}
              <div className="space-y-4 pt-4 border-t border-[#E5E1D8]">
                <h4 className="text-sm font-semibold text-[#14453D]">الراويان عن الإمام</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {selectedQari.rawis.map((rawi) => (
                    <div
                      key={rawi.symbol}
                      className="p-4 bg-[#F9F8F5] border border-[#E5E1D8] rounded-lg space-y-2"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-base text-[#1C1917]">
                          {rawi.name}
                        </span>
                        <span className="font-serif text-2xl font-bold text-[#14453D]">
                          {rawi.symbol}
                        </span>
                      </div>
                      <div className="text-xs text-[#57534E] tabular-nums">{rawi.era}</div>
                      <p className="text-sm text-[#57534E] leading-relaxed">{rawi.note}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Collective Symbols Involving This Qari */}
              <div className="space-y-3 pt-4 border-t border-[#E5E1D8]">
                <h4 className="text-sm font-semibold text-[#1C1917]">
                  الرموز الجماعية التي يدخل فيها {selectedQari.name}
                </h4>
                <div className="divide-y divide-[#E5E1D8] border border-[#E5E1D8] rounded-lg bg-[#F9F8F5]">
                  {qariCollectiveCodes.map((sym) => (
                    <div
                      key={sym.code}
                      className="px-4 py-2.5 flex items-center justify-between gap-4 text-sm"
                    >
                      <span className="font-serif text-xl font-bold text-[#14453D] w-16 shrink-0">
                        {sym.code}
                      </span>
                      <span className="text-[#1C1917] flex-1">{sym.membersLabel}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* View 2: Collective Letter Symbols (6) */}
        {activeTab === 'collective-letters' && (
          <div className="bg-white border border-[#E5E1D8] rounded-xl divide-y divide-[#E5E1D8]">
            {collectiveLetters.map((sym) => (
              <div
                key={sym.code}
                className="p-6 grid grid-cols-1 md:grid-cols-12 gap-4 items-start"
              >
                <div className="md:col-span-2 font-serif text-4xl font-bold text-[#14453D]">
                  {sym.code}
                </div>
                <div className="md:col-span-5 space-y-1">
                  <div className="text-base font-semibold text-[#1C1917]">
                    {sym.membersLabel}
                  </div>
                  <p className="text-sm text-[#57534E] leading-relaxed">{sym.mnemonic}</p>
                </div>
                <div className="md:col-span-5 font-serif text-lg text-[#1C1917] bg-[#F9F8F5] border border-[#E5E1D8] rounded-lg px-4 py-2.5 text-center">
                  {sym.exampleVerse}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* View 3: Collective Word Symbols (8) */}
        {activeTab === 'collective-words' && (
          <div className="bg-white border border-[#E5E1D8] rounded-xl divide-y divide-[#E5E1D8]">
            {collectiveWords.map((sym) => (
              <div
                key={sym.code}
                className="p-6 grid grid-cols-1 md:grid-cols-12 gap-4 items-start"
              >
                <div className="md:col-span-2 font-serif text-3xl font-bold text-[#14453D]">
                  {sym.code}
                </div>
                <div className="md:col-span-5 space-y-1">
                  <div className="text-base font-semibold text-[#1C1917]">
                    {sym.membersLabel}
                  </div>
                  <p className="text-sm text-[#57534E] leading-relaxed">{sym.mnemonic}</p>
                </div>
                <div className="md:col-span-5 font-serif text-lg text-[#1C1917] bg-[#F9F8F5] border border-[#E5E1D8] rounded-lg px-4 py-2.5 text-center">
                  {sym.exampleVerse}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
