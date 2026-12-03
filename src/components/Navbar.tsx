import { useState } from 'react';
import { Menu, X } from 'lucide-react';

export type AppView = 'home' | 'reader' | 'symbols' | 'quiz';

interface NavbarProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  onStartReading: () => void;
  ctaLabel: string;
}

const NAV_ITEMS: { id: AppView; label: string }[] = [
  { id: 'home', label: 'الرئيسية' },
  { id: 'reader', label: 'القصص والفيديو' },
  { id: 'symbols', label: 'مفاتيح الرموز' },
  { id: 'quiz', label: 'اختبر فهمك' },
];

export function Navbar({ activeView, onNavigate, onStartReading, ctaLabel }: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleSelect = (view: AppView) => {
    onNavigate(view);
    setMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 bg-[#F9F8F5]/95 backdrop-blur-sm border-b border-[#E5E1D8]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={() => handleSelect('home')}
          className="font-serif text-2xl font-bold text-[#14453D] tracking-tight whitespace-nowrap shrink-0 hover:opacity-85 transition-opacity focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#14453D] cursor-pointer"
        >
          حكايات الشاطبية
        </button>

        {/* Zone 2: 4 concise single-line text nav links */}
        <nav className="hidden md:flex items-center gap-8" aria-label="التنقل الرئيسي">
          {NAV_ITEMS.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                className={`text-sm font-medium whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#14453D] ${
                  isActive
                    ? 'text-[#14453D] border-[#14453D]'
                    : 'text-[#57534E] border-transparent hover:text-[#1C1917] hover:border-[#D6D0C4]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action (plus mobile menu trigger on small screens) */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => {
              onStartReading();
              setMobileMenuOpen(false);
            }}
            className="hidden sm:inline-flex items-center justify-center px-4 py-2 text-sm font-medium text-white bg-[#14453D] hover:bg-[#0E342E] rounded-lg transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14453D]"
          >
            {ctaLabel}
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg text-[#1C1917] hover:bg-[#EFECE5] transition-colors cursor-pointer"
            aria-label={mobileMenuOpen ? 'إغلاق القائمة' : 'فتح القائمة'}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown Navigation */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-[#E5E1D8] bg-[#F9F8F5] px-4 py-4 space-y-2">
          {NAV_ITEMS.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                className={`block w-full text-right px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-[#14453D]/10 text-[#14453D]'
                    : 'text-[#1C1917] hover:bg-[#EFECE5]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
          <div className="pt-2 border-t border-[#E5E1D8]">
            <button
              type="button"
              onClick={() => {
                onStartReading();
                setMobileMenuOpen(false);
              }}
              className="w-full py-2.5 px-4 text-sm font-medium text-white bg-[#14453D] hover:bg-[#0E342E] rounded-lg transition-colors cursor-pointer"
            >
              {ctaLabel}
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
