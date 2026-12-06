import React, { useEffect, useState } from 'react';
import { Home, ReceiptText, Plus, BarChart2, Sparkles } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

const NAVBAR_INTRO_STORAGE_KEY = 'pocketnook_navbar_intro_seen';
const NAVBAR_INTRO_DURATION_MS = 3300;
let introShownThisLoad = false;

function shouldPlayNavbarIntro() {
  if (introShownThisLoad) return false;
  if (typeof window === 'undefined') return false;
  try {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches) {
      return false;
    }
    return window.sessionStorage.getItem(NAVBAR_INTRO_STORAGE_KEY) !== 'true';
  } catch {
    return true;
  }
}

export default function Navbar({
  activeTab,
  onTabChange,
  onOpenAddExpense,
  onOpenAskAi,
  isAiOpen = false,
  introReady = true
}) {
  const { t } = useLanguage();
  const [introPending] = useState(() => shouldPlayNavbarIntro());
  const [showBrandIntro, setShowBrandIntro] = useState(false);

  useEffect(() => {
    if (!introPending || !introReady) return undefined;
    introShownThisLoad = true;
    try {
      window.sessionStorage.setItem(NAVBAR_INTRO_STORAGE_KEY, 'true');
    } catch {}

    setShowBrandIntro(true);
    const timer = setTimeout(() => {
      setShowBrandIntro(false);
    }, NAVBAR_INTRO_DURATION_MS);

    return () => clearTimeout(timer);
  }, [introPending, introReady]);

  const items = [
    { id: 'home', label: t('home', 'Home'), icon: Home },
    { id: 'transactions', label: t('transactions', 'Transactions'), icon: ReceiptText },
    { id: 'add', label: t('add', 'Add'), icon: Plus, isAction: true },
    { id: 'reports', label: t('reports', 'Insights'), icon: BarChart2 },
    { id: 'ask-ai', label: t('askAi', 'Ask AI'), icon: Sparkles, isAi: true }
  ];

  return (
    <div className="fixed bottom-0 left-0 right-0 z-40 max-w-lg mx-auto px-4 pb-safe pointer-events-none lg:hidden">
      <nav
        aria-label="Mobile Navigation"
        className="relative overflow-hidden pointer-events-auto mb-2 bg-[#0B1220]/95 dark:bg-white/95 backdrop-blur-xl rounded-full px-2.5 py-2 shadow-[0_14px_34px_-6px_rgba(11,18,32,0.5)] dark:shadow-[0_14px_34px_-6px_rgba(0,0,0,0.65)] border border-white/10 dark:border-slate-200 flex items-center justify-between"
      >
        {showBrandIntro && (
          <div
            aria-hidden="true"
            data-testid="navbar-brand-intro"
            className="absolute inset-0 z-10 flex items-center justify-center pointer-events-none overflow-hidden"
          >
            <div className="w-full flex items-center justify-center animate-navbar-brand-rtl">
              <span className="text-base font-extrabold tracking-tight text-white dark:text-[#0B1220] select-none whitespace-nowrap">
                Pocket<span className="text-[#60A5FA] dark:text-[#1D72B8]">Nook</span>
              </span>
            </div>
          </div>
        )}

        {items.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          const navVisibilityClass = showBrandIntro
            ? 'opacity-0 pointer-events-none'
            : 'opacity-100 transition-opacity duration-300 ease-out';

          if (item.isAction) {
            return (
              <button
                key={item.id}
                type="button"
                tabIndex={showBrandIntro ? -1 : 0}
                onClick={onOpenAddExpense}
                aria-label="Add Transaction"
                className={`w-11 h-11 rounded-full bg-[#1D72B8] hover:bg-[#19629E] text-white flex items-center justify-center shadow-md shadow-blue-900/40 active:scale-90 transition-all cursor-pointer ${navVisibilityClass}`}
              >
                <Icon size={21} strokeWidth={2.5} />
              </button>
            );
          }

          if (item.isAi) {
            return (
              <button
                key={item.id}
                type="button"
                tabIndex={showBrandIntro ? -1 : 0}
                onClick={() => (onOpenAskAi ? onOpenAskAi() : onTabChange(item.id))}
                data-testid="navbar-ask-ai"
                aria-label={item.label}
                title={item.label}
                className={`relative h-11 px-3.5 rounded-full flex items-center justify-center gap-1.5 font-extrabold text-[11px] tracking-tight text-white bg-gradient-to-tr from-[#1D72B8] via-[#38BDF8] to-[#6366F1] shadow-md shadow-sky-500/35 ring-1 ring-white/25 hover:brightness-110 active:scale-90 transition-all cursor-pointer ${
                  isAiOpen ? 'ring-2 ring-white scale-105' : ''
                } ${navVisibilityClass}`}
              >
                <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-400 border-2 border-[#0B1220] dark:border-white animate-pulse" />
                <Icon size={15} strokeWidth={2.4} className="shrink-0" />
                <span>AI</span>
              </button>
            );
          }

          return (
            <button
              key={item.id}
              type="button"
              tabIndex={showBrandIntro ? -1 : 0}
              onClick={() => onTabChange(item.id)}
              aria-label={item.label}
              title={item.label}
              className={`w-11 h-11 rounded-full flex items-center justify-center transition-all cursor-pointer active:scale-90 ${
                isActive
                  ? 'bg-white text-[#0B1220] dark:bg-[#0B1220] dark:text-white shadow-sm'
                  : 'text-slate-400 hover:text-white dark:text-slate-500 dark:hover:text-[#0B1220]'
              } ${navVisibilityClass}`}
            >
              <Icon size={19} strokeWidth={isActive ? 2.4 : 1.9} />
            </button>
          );
        })}
      </nav>
    </div>
  );
}
