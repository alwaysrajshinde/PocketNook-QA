import React, { useState, useEffect } from 'react';
import { Bell, Sun, Moon, Search, X, ArrowLeft, Calendar } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { IS_QA } from '../utils/appBrand';

let hasPlayedHeaderGreetingThisLoad = false;

export default function Header({
  userName = "User",
  userEmail = "",
  selectedMonth = "2026-11",
  availableMonths = [],
  onSelectMonth,
  onOpenNotifications,
  onOpenProfile,
  onOpenAppSettings,
  onBackHome,
  settingsSection = 'account',
  onLogout,
  hasUnreadNotifications = false,
  activeTab = 'home',
  authProvider = 'password',
  emailVerified = false,
  onResendVerification,
  onOpenImport,
  onExportExcel,
  onExportJson,
  reportsActiveTab = 'overview',
  onSelectReportsTab,
  settingsSearch = '',
  onSettingsSearchChange
}) {
  const { toggleTheme, isDark } = useTheme();
  const { t, language } = useLanguage();
  const [showHeaderGreeting, setShowHeaderGreeting] = useState(() => !hasPlayedHeaderGreetingThisLoad);
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    if (activeTab !== 'home') return undefined;
    const interval = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(interval);
  }, [activeTab]);

  useEffect(() => {
    if (!showHeaderGreeting || activeTab !== 'home') return undefined;
    hasPlayedHeaderGreetingThisLoad = true;
    const timer = setTimeout(() => {
      setShowHeaderGreeting(false);
    }, 3000);
    return () => clearTimeout(timer);
  }, [showHeaderGreeting, activeTab]);

  const cleanFirstName = (userName || 'Friend').trim().split(' ')[0].split('@')[0];
  const displayFirstName = cleanFirstName ? cleanFirstName.charAt(0).toUpperCase() + cleanFirstName.slice(1) : 'Friend';

  const hour = now.getHours();
  const greetingLabel = hour < 12
    ? t('goodMorning', 'Good Morning')
    : hour < 17
      ? t('goodAfternoon', 'Good Afternoon')
      : t('goodEvening', 'Good Evening');

  const getTodayLockup = () => {
    const locale = language === 'mr' ? 'mr-IN' : language === 'hi' ? 'hi-IN' : language === 'es' ? 'es-ES' : 'en-US';
    return {
      weekday: now.toLocaleDateString(locale, { weekday: 'short' }),
      dayMonth: now.toLocaleDateString(locale, { month: 'short', day: 'numeric' }),
      time: now.toLocaleTimeString(locale, { hour: 'numeric', minute: '2-digit' })
    };
  };
  const todayLockup = getTodayLockup();

  return (
    <header className="px-4 pt-3 pb-1.5 relative transition-colors bg-transparent">
      {/* HOME HEADER: Centered PocketNook Wordmark + Noticeable Welcome-to-Date/Time Slot-Roll */}
      {activeTab === 'home' ? (
        <div
          className="flex flex-col items-center justify-center pt-1.5 pb-0.5 select-none cursor-pointer"
          onClick={() => setShowHeaderGreeting((prev) => !prev)}
        >
          {/* Line 1: Clean Centered PocketNook Wordmark (No background) */}
          <span className="text-[19px] font-extrabold tracking-[-0.02em] text-[#0B1220] dark:text-white leading-none">
            Pocket<span className="text-[#1D72B8] dark:text-[#60A5FA]">Nook</span>
            {IS_QA && <span className="ml-1.5 text-[10px] font-bold text-amber-500 align-middle">QA</span>}
          </span>

          {/* Line 2: High-Contrast Subtitle Slot-Roll (Welcome Back, Name -> Weekday, Date · Time) */}
          <div className="relative h-7 w-full overflow-hidden flex items-center justify-center mt-2">
            <span
              data-testid="mobile-welcome-greeting"
              className={`absolute inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-[#1D72B8]/12 dark:bg-[#60A5FA]/15 border border-[#1D72B8]/20 dark:border-[#60A5FA]/25 text-[12.5px] font-bold text-[#0B1220] dark:text-white whitespace-nowrap transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                showHeaderGreeting
                  ? 'opacity-100 translate-y-0 scale-100'
                  : 'opacity-0 -translate-y-4 scale-95 pointer-events-none'
              }`}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-[#1D72B8] dark:bg-[#60A5FA]" />
              <span>{t('welcomeBack', 'Welcome Back')},</span>
              <span className="text-[#1D72B8] dark:text-[#60A5FA]">{displayFirstName}</span>
            </span>
            <span
              data-testid="mobile-today-date"
              className={`absolute inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-white/80 dark:bg-white/[0.08] border border-slate-200/90 dark:border-white/12 shadow-2xs text-[12.5px] font-semibold text-slate-700 dark:text-slate-200 whitespace-nowrap transition-all duration-500 delay-75 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                showHeaderGreeting
                  ? 'opacity-0 translate-y-4 scale-95 pointer-events-none'
                  : 'opacity-100 translate-y-0 scale-100'
              }`}
            >
              <Calendar size={12} className="text-[#1D72B8] dark:text-[#60A5FA] flex-shrink-0" strokeWidth={2.3} />
              <span>{todayLockup.weekday}, {todayLockup.dayMonth}</span>
              <span className="text-slate-300 dark:text-slate-600">•</span>
              <span className="tabular-nums font-bold text-[#0B1220] dark:text-white">{todayLockup.time}</span>
            </span>
          </div>
        </div>
      ) : (
        /* NON-HOME TABS HEADER (Transactions, Analytics, More — Finora Native Header) */
        <>
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0 flex-1">
              {activeTab === 'transactions' ? (
                <h1 className="text-xl font-extrabold text-[#0B1220] dark:text-white tracking-tight truncate">
                  {t('transactions', 'Transactions')}
                </h1>
              ) : activeTab === 'reports' ? (
                <h1 className="text-xl font-extrabold text-[#0B1220] dark:text-white tracking-tight truncate">
                  {t('reports', 'Insights')}
                </h1>
              ) : settingsSection === 'app-settings' ? (
                <div className="flex items-center gap-2">
                  {onBackHome && (
                    <button
                      type="button"
                      onClick={onBackHome}
                      aria-label="Back to Overview"
                      className="w-8 h-8 rounded-full bg-white/80 dark:bg-[#111B2E] border border-white/60 dark:border-white/10 flex items-center justify-center text-[#0B1220] dark:text-white shadow-xs cursor-pointer"
                    >
                      <ArrowLeft size={15} strokeWidth={2.2} />
                    </button>
                  )}
                  <h1 className="text-xl font-extrabold text-[#0B1220] dark:text-white tracking-tight truncate">
                    {t('settings', 'Settings')}
                  </h1>
                </div>
              ) : (
                <h1 className="text-xl font-extrabold text-[#0B1220] dark:text-white tracking-tight truncate">
                  {t('more', 'More')}
                </h1>
              )}
            </div>

            <div className="flex items-center gap-2 flex-shrink-0">
              {IS_QA && (
                <span
                  data-testid="qa-env-badge"
                  className="px-2 py-0.5 rounded-full bg-[#0B1220]/10 dark:bg-amber-500/20 text-[#0B1220] dark:text-amber-300 text-[9px] font-bold tracking-wider uppercase"
                >
                  QA
                </span>
              )}
              <button
                type="button"
                onClick={toggleTheme}
                aria-label="Toggle Theme"
                title={`Switch to ${isDark ? 'Light' : 'Dark'} mode`}
                className="w-9 h-9 rounded-full bg-white/80 dark:bg-[#111B2E] border border-white/60 dark:border-white/10 flex items-center justify-center text-[#0B1220] dark:text-amber-300 hover:bg-white transition-colors shadow-xs cursor-pointer"
              >
                {isDark ? <Sun size={15} /> : <Moon size={15} />}
              </button>
              <button
                type="button"
                onClick={onOpenNotifications}
                aria-label="Notifications"
                className="relative w-9 h-9 rounded-full bg-white/80 dark:bg-[#111B2E] border border-white/60 dark:border-white/10 flex items-center justify-center text-[#0B1220] dark:text-slate-200 hover:bg-white transition-colors shadow-xs cursor-pointer"
              >
                <Bell size={15} />
                {hasUnreadNotifications && (
                  <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-[#1D72B8] ring-2 ring-white dark:ring-[#111B2E]" />
                )}
              </button>
            </div>
          </div>

          {activeTab === 'reports' && (
            <div className="mt-3 w-full bg-white/90 dark:bg-[#111B2E] p-1 rounded-full border border-slate-200/80 dark:border-white/10 flex items-center justify-between gap-1 shadow-xs">
              {[
                { id: 'overview', label: t('overview', 'Overview') },
                { id: 'category', label: t('categories', 'Categories') },
                { id: 'payment', label: t('paymentModes', 'Payment') },
                { id: 'yearly', label: t('yearly', 'Yearly') }
              ].map((tab) => {
                const isActive = (reportsActiveTab || 'overview') === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => onSelectReportsTab && onSelectReportsTab(tab.id)}
                    className={`flex-1 py-1.5 px-1 rounded-full text-[11px] sm:text-xs tracking-tight transition-colors cursor-pointer whitespace-nowrap text-center ${
                      isActive
                        ? 'bg-[#1D72B8] text-white font-semibold shadow-xs'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white font-medium'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          )}

          {activeTab === 'settings' && (
            <div className="mt-3 flex items-center gap-2.5 px-3 py-2 rounded-2xl bg-white/80 dark:bg-[#111B2E]/90 backdrop-blur-md border border-white/90 dark:border-white/10 shadow-[0_4px_16px_rgba(15,23,42,0.05)] focus-within:bg-white dark:focus-within:bg-[#111B2E] focus-within:border-[#1D72B8]/40 focus-within:ring-4 focus-within:ring-[#1D72B8]/10 transition-all">
              <span className="w-7 h-7 rounded-xl bg-[#1D72B8]/10 dark:bg-[#60A5FA]/15 text-[#1D72B8] dark:text-[#60A5FA] flex items-center justify-center shrink-0">
                <Search size={14} strokeWidth={2.4} />
              </span>
              <input
                type="text"
                value={settingsSearch || ''}
                onChange={(e) => onSettingsSearchChange && onSettingsSearchChange(e.target.value)}
                placeholder={t('searchSettingsPlaceholder', 'Search settings, budget, export...')}
                className="flex-1 min-w-0 bg-transparent text-xs font-medium text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none"
              />
              {settingsSearch && (
                <button
                  type="button"
                  onClick={() => onSettingsSearchChange && onSettingsSearchChange('')}
                  aria-label="Clear Search"
                  className="w-6 h-6 rounded-full bg-slate-100 dark:bg-white/10 text-slate-500 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-white/20 flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                >
                  <X size={12} strokeWidth={2.5} />
                </button>
              )}
            </div>
          )}
        </>
      )}
    </header>
  );
}
