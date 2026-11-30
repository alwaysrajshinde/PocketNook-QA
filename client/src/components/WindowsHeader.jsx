import React, { useState } from 'react';
import { Calendar, ChevronDown, Bell, Sun, Moon } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';

export default function WindowsHeader({
  userName = 'User',
  selectedMonth = '2026-11',
  availableMonths = [],
  onSelectMonth,
  onOpenNotifications,
  hasUnreadNotifications = false,
  activeTab = 'home',
  settingsSection = 'account'
}) {
  const { toggleTheme, isDark } = useTheme();
  const { t } = useLanguage();
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return t('goodMorning', 'Good Morning');
    if (hour < 17) return t('goodAfternoon', 'Good Afternoon');
    return t('goodEvening', 'Good Evening');
  };

  const formatMonthName = (monthKey) => {
    if (!monthKey || monthKey === 'all') return 'All Time';
    const [year, month] = monthKey.split('-');
    const date = new Date(parseInt(year, 10), parseInt(month, 10) - 1, 1);
    return date.toLocaleString('default', { month: 'short', year: 'numeric' });
  };

  const renderTitle = () => {
    if (activeTab === 'transactions') {
      return { title: t('transactions', 'Transactions'), sub: t('expenseRecords', 'Expense records & history') };
    }
    if (activeTab === 'reports') {
      return { title: t('reports', 'Insights'), sub: t('spendingAnalytics', 'Spending & expense analytics') };
    }
    if (activeTab === 'settings') {
      return settingsSection === 'app-settings'
        ? { title: t('settings', 'Settings'), sub: 'Preferences, data & app info' }
        : { title: t('account', 'Account'), sub: 'Profile, budget, categories & security' };
    }
    return {
      title: `${getGreeting()}, ${(userName || 'User').split(' ')[0]}`,
      sub: 'Overview of your monthly spending'
    };
  };

  const { title, sub } = renderTitle();

  return (
    <div className="flex items-center justify-between gap-4 pb-2">
      {/* Page Title */}
      <div>
        <h1 className="text-2xl font-extrabold text-[#0B1220] dark:text-white tracking-tight">
          {title}
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          {sub}
        </p>
      </div>

      {/* Minimal Right Controls: Month Pill | Theme | Notifications */}
      <div className="flex items-center gap-2">
        {availableMonths && availableMonths.length > 0 && onSelectMonth && (
          <div className="relative">
            <button
              type="button"
              onClick={() => setDropdownOpen(!dropdownOpen)}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white/90 dark:bg-[#111B2E] border border-slate-200/80 dark:border-white/10 text-xs font-semibold text-[#0B1220] dark:text-white shadow-xs hover:border-[#1D72B8]/40 transition-colors cursor-pointer"
            >
              <Calendar size={13} className="text-[#1D72B8] dark:text-[#60A5FA]" />
              <span>{formatMonthName(selectedMonth)}</span>
              <ChevronDown size={13} className="text-slate-400" />
            </button>

            {dropdownOpen && (
              <>
                <div className="fixed inset-0 z-30" onClick={() => setDropdownOpen(false)} />
                <div className="absolute right-0 mt-2 w-44 max-h-64 overflow-y-auto bg-white dark:bg-[#111B2E] rounded-2xl shadow-xl border border-slate-200/90 dark:border-white/10 p-1.5 z-40">
                  {availableMonths.map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => {
                        onSelectMonth(m);
                        setDropdownOpen(false);
                      }}
                      className={`w-full text-left px-3 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                        m === selectedMonth
                          ? 'bg-[#1D72B8] text-white'
                          : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5'
                      }`}
                    >
                      {formatMonthName(m)}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        )}

        <button
          type="button"
          onClick={toggleTheme}
          title={`Switch to ${isDark ? 'Light' : 'Dark'} mode`}
          aria-label="Toggle Theme"
          className="w-9 h-9 rounded-full bg-white/90 dark:bg-[#111B2E] border border-slate-200/80 dark:border-white/10 flex items-center justify-center text-[#0B1220] dark:text-amber-300 shadow-xs hover:bg-white transition-colors cursor-pointer"
        >
          {isDark ? <Sun size={15} /> : <Moon size={15} />}
        </button>

        <button
          type="button"
          onClick={onOpenNotifications}
          aria-label="Notifications"
          className="relative w-9 h-9 rounded-full bg-white/90 dark:bg-[#111B2E] border border-slate-200/80 dark:border-white/10 flex items-center justify-center text-[#0B1220] dark:text-slate-200 shadow-xs hover:bg-white transition-colors cursor-pointer"
        >
          <Bell size={15} />
          {hasUnreadNotifications && (
            <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-[#1D72B8] ring-2 ring-white dark:ring-[#111B2E]" />
          )}
        </button>
      </div>
    </div>
  );
}
