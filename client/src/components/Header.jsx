import React, { useState, useEffect } from 'react';
import {
  Calendar, ChevronDown, Bell, CheckCircle2, Sun, Moon, LogOut, User,
  Upload, FileSpreadsheet, Download, Search, X, Settings as SettingsIcon
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { IS_QA } from '../utils/appBrand';

export default function Header({
  userName = "User",
  userEmail = "",
  selectedMonth = "2026-11",
  availableMonths = [],
  onSelectMonth,
  onOpenNotifications,
  onOpenProfile,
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
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  useEffect(() => {
    function handleKeyDown(e) {
      if (e.key === 'Escape') {
        setProfileOpen(false);
        setDropdownOpen(false);
      }
    }
    if (profileOpen || dropdownOpen) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [profileOpen, dropdownOpen]);

  const getTodayShortString = () => {
    const today = new Date();
    const locale = language === 'mr' ? 'mr-IN' : language === 'hi' ? 'hi-IN' : language === 'es' ? 'es-ES' : 'en-US';
    return today.toLocaleDateString(locale, { weekday: 'short', day: 'numeric', month: 'short' });
  };

  const formatMonthName = (monthKey) => {
    if (!monthKey || monthKey === 'all') return 'All Time';
    const [year, month] = monthKey.split('-');
    const date = new Date(parseInt(year, 10), parseInt(month, 10) - 1, 1);
    return date.toLocaleString('default', { month: 'short', year: 'numeric' });
  };

  const currentCalendarMonth = new Date().toISOString().slice(0, 7);
  const isCurrentMonthSelected = !selectedMonth || selectedMonth === currentCalendarMonth;

  return (
    <header className={`px-4 sm:px-5 pt-3.5 pb-2 relative transition-colors ${activeTab === 'home' ? 'bg-transparent' : ''}`}>
      {/* HOME HEADER: Finora Video Top Bar (Brand + Month Pill on Left | Circular Glass Controls on Right) */}
      {activeTab === 'home' ? (
        <div className="flex items-center justify-between gap-2">
          {/* Left: Brand Mark + Month Selector Pill */}
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-[#0B1220] text-white flex items-center justify-center shadow-xs flex-shrink-0">
              <span className="text-xs font-black tracking-tighter">PN</span>
            </div>
            <div className="relative min-w-0">
              <button
                type="button"
                onClick={() => setDropdownOpen(!dropdownOpen)}
                className="flex items-center gap-1 text-left cursor-pointer group"
              >
                <span className="text-base font-extrabold text-[#0B1220] dark:text-white tracking-tight truncate">
                  PocketNook
                </span>
                {IS_QA && (
                  <span
                    data-testid="qa-env-badge"
                    className="px-1.5 py-0.5 rounded-full bg-[#0B1220]/10 dark:bg-amber-500/20 text-[#0B1220] dark:text-amber-300 text-[9px] font-bold uppercase tracking-wider"
                  >
                    QA
                  </span>
                )}
                {availableMonths && availableMonths.length > 0 && (
                  <ChevronDown size={14} className="text-slate-600 dark:text-slate-300 flex-shrink-0" />
                )}
              </button>
              <span className="text-[11px] font-medium text-slate-600 dark:text-slate-300 block leading-none">
                {isCurrentMonthSelected ? getTodayShortString() : formatMonthName(selectedMonth)}
              </span>

              {dropdownOpen && availableMonths && availableMonths.length > 0 && (
                <>
                  <div className="fixed inset-0 z-30" onClick={() => setDropdownOpen(false)} />
                  <div className="absolute left-0 top-full mt-2 w-44 bg-white dark:bg-[#111B2E] rounded-2xl shadow-xl border border-slate-200/90 dark:border-white/10 p-1.5 z-40 max-h-60 overflow-y-auto animate-dropdown">
                    {availableMonths.map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => {
                          if (onSelectMonth) onSelectMonth(m);
                          setDropdownOpen(false);
                        }}
                        className={`w-full text-left px-3 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                          selectedMonth === m
                            ? 'bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-300 font-bold'
                            : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/5'
                        }`}
                      >
                        {formatMonthName(m)}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Right: Circular Translucent Settings/Account & Notification Bell */}
          <div className="flex items-center gap-2 flex-shrink-0">
            <div className="relative">
              <button
                type="button"
                onClick={() => setProfileOpen(!profileOpen)}
                aria-label="Account & Quick Preferences"
                className="w-9 h-9 rounded-full bg-white/75 hover:bg-white dark:bg-white/10 dark:hover:bg-white/20 backdrop-blur-md border border-white/60 dark:border-white/10 flex items-center justify-center text-[#0B1220] dark:text-white shadow-xs transition-colors cursor-pointer"
              >
                <SettingsIcon size={17} strokeWidth={1.9} />
              </button>

              {profileOpen && (
                <>
                  <div className="fixed inset-0 z-30" onClick={() => setProfileOpen(false)} />
                  <div className="absolute right-0 mt-2 w-60 bg-white dark:bg-[#111B2E] rounded-2xl shadow-xl border border-slate-200/90 dark:border-white/10 p-2 z-40 space-y-1 animate-slide-up">
                    <div className="px-3 py-2.5 border-b border-slate-100 dark:border-white/10">
                      <span className="text-xs font-bold text-slate-900 dark:text-white block truncate">
                        {userName}
                      </span>
                      <span className="text-[11px] text-slate-400 block truncate">
                        {userEmail}
                      </span>
                      {authProvider === 'google.com' ? (
                        <span className="inline-flex items-center gap-1 mt-1.5 px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 text-[10px] font-semibold">
                          <CheckCircle2 size={11} />
                          <span>Google Account</span>
                        </span>
                      ) : emailVerified ? (
                        <span className="inline-flex items-center gap-1 mt-1.5 px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 text-[10px] font-semibold">
                          <CheckCircle2 size={11} />
                          <span>Email Verified</span>
                        </span>
                      ) : (
                        <div className="mt-1.5 flex items-center justify-between gap-1">
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 text-[10px] font-semibold">
                            <span>Pending Verification</span>
                          </span>
                          {onResendVerification && (
                            <button
                              type="button"
                              onClick={onResendVerification}
                              className="text-[10px] text-blue-600 dark:text-blue-400 font-bold hover:underline cursor-pointer"
                            >
                              Resend
                            </button>
                          )}
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => toggleTheme()}
                      className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-white/5 transition-colors text-left cursor-pointer"
                    >
                      <div className="flex items-center gap-2">
                        {isDark ? <Sun size={14} className="text-amber-400" /> : <Moon size={14} className="text-slate-500" />}
                        <span>{isDark ? 'Light Appearance' : 'Dark Appearance'}</span>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false);
                        if (onOpenProfile) onOpenProfile();
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-white/5 transition-colors text-left cursor-pointer"
                    >
                      <User size={14} className="text-slate-400" />
                      <span>{t('accountSettings', 'Account Settings')}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false);
                        if (onLogout) onLogout();
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors text-left cursor-pointer"
                    >
                      <LogOut size={14} />
                      <span>{t('logOut', 'Log Out')}</span>
                    </button>
                  </div>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={onOpenNotifications}
              aria-label="Notifications"
              className="relative w-9 h-9 rounded-full bg-white/75 hover:bg-white dark:bg-white/10 dark:hover:bg-white/20 backdrop-blur-md border border-white/60 dark:border-white/10 flex items-center justify-center text-[#0B1220] dark:text-white shadow-xs transition-colors cursor-pointer"
            >
              <Bell size={17} strokeWidth={1.9} />
              {hasUnreadNotifications && (
                <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-[#1D72B8] ring-2 ring-white dark:ring-[#111B2E]" />
              )}
            </button>
          </div>
        </div>
      ) : (
        /* NON-HOME TABS HEADER (Transactions, Reports, More) */
        <>
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0 flex-1">
              {activeTab === 'transactions' ? (
                <>
                  <h1 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight truncate">
                    {t('transactions', 'Transactions')}
                  </h1>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                    {t('expenseRecords', 'Expense records & history')}
                  </p>
                </>
              ) : activeTab === 'reports' ? (
                <>
                  <h1 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight truncate">
                    {t('reports', 'Analytics')}
                  </h1>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                    {t('spendingAnalytics', 'Spending & expense analytics')}
                  </p>
                </>
              ) : (
                <>
                  <h1 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight truncate">
                    {t('more', 'More')}
                  </h1>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                    {t('moreSubtitle', 'Settings, data management and preferences')}
                  </p>
                </>
              )}
            </div>

            <div className="flex items-center gap-2 flex-shrink-0">
              {IS_QA && (
                <span
                  data-testid="qa-env-badge"
                  className="px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-500/30 text-[10px] font-bold tracking-wider uppercase"
                >
                  QA
                </span>
              )}
              <button
                type="button"
                onClick={toggleTheme}
                aria-label="Toggle Theme"
                title={`Switch to ${isDark ? 'Light' : 'Dark'} mode`}
                className="w-9 h-9 rounded-full bg-white dark:bg-[#111B2E] border border-slate-200/80 dark:border-white/10 flex items-center justify-center text-slate-600 dark:text-amber-300 hover:bg-slate-50 transition-colors shadow-xs cursor-pointer"
              >
                {isDark ? <Sun size={16} /> : <Moon size={16} />}
              </button>
              <button
                type="button"
                onClick={onOpenNotifications}
                aria-label="Notifications"
                className="relative w-9 h-9 rounded-full bg-white dark:bg-[#111B2E] border border-slate-200/80 dark:border-white/10 flex items-center justify-center text-slate-600 dark:text-slate-200 hover:bg-slate-50 transition-colors shadow-xs cursor-pointer"
              >
                <Bell size={16} />
                {hasUnreadNotifications && (
                  <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-blue-600 ring-2 ring-white dark:ring-[#111B2E]" />
                )}
              </button>
            </div>
          </div>

          {activeTab === 'transactions' && (
            <div className="mt-3 flex items-center gap-2">
              {onOpenImport && (
                <button
                  type="button"
                  onClick={onOpenImport}
                  aria-label="Import Expenses"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#132242] hover:bg-[#1E3A8A] dark:bg-blue-600 dark:hover:bg-blue-500 text-white rounded-xl text-xs font-semibold shadow-xs transition-colors cursor-pointer"
                >
                  <Upload size={14} />
                  <span>{t('import', 'Import')}</span>
                </button>
              )}
              <button
                type="button"
                onClick={onExportExcel}
                aria-label="Export to Excel"
                title="Export to Excel"
                className="w-9 h-9 rounded-xl bg-white dark:bg-[#111B2E] border border-slate-200/80 dark:border-white/10 flex items-center justify-center text-emerald-600 dark:text-emerald-400 hover:border-emerald-300 transition-colors shadow-xs cursor-pointer"
              >
                <FileSpreadsheet size={16} />
              </button>
              <button
                type="button"
                onClick={onExportJson}
                aria-label="Download Backup"
                title="Download JSON Backup"
                className="w-9 h-9 rounded-xl bg-white dark:bg-[#111B2E] border border-slate-200/80 dark:border-white/10 flex items-center justify-center text-blue-600 dark:text-blue-400 hover:border-blue-300 transition-colors shadow-xs cursor-pointer"
              >
                <Download size={16} />
              </button>
            </div>
          )}

          {activeTab === 'reports' && (
            <div className="mt-3 w-full bg-white/85 dark:bg-[#111B2E] p-1 rounded-2xl border border-slate-200/80 dark:border-white/10 flex items-center justify-between gap-1 shadow-xs">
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
                    className={`flex-1 py-1.5 px-1 rounded-xl text-[11px] sm:text-xs tracking-tight transition-colors cursor-pointer whitespace-nowrap text-center ${
                      isActive
                        ? 'bg-blue-600 text-white font-semibold shadow-xs'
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
            <div className="mt-3 relative w-full">
              <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={settingsSearch || ''}
                onChange={(e) => onSettingsSearchChange && onSettingsSearchChange(e.target.value)}
                placeholder={t('searchSettingsPlaceholder', 'Search settings (e.g., Budget, Categories, Sync)')}
                className="w-full pl-9 pr-9 py-2.5 bg-white dark:bg-[#111B2E] border border-slate-200/80 dark:border-white/10 rounded-2xl text-xs font-medium text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/40 shadow-xs transition-all"
              />
              {settingsSearch && (
                <button
                  type="button"
                  onClick={() => onSettingsSearchChange && onSettingsSearchChange('')}
                  aria-label="Clear Search"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-white p-0.5 cursor-pointer"
                >
                  <X size={14} />
                </button>
              )}
            </div>
          )}
        </>
      )}
    </header>
  );
}
