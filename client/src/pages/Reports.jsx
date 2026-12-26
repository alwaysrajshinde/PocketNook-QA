import React, { useState, useEffect, useMemo } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  CreditCard,
  ArrowLeft,
  Calendar,
  ArrowDownUp,
  Search,
  TrendingUp,
  TrendingDown,
  Wallet,
  Sparkles,
  Receipt,
  Layers
} from 'lucide-react';
import CategoryIcon from '../components/CategoryIcon';
import CustomDropdown from '../components/CustomDropdown';
import { getYearlyReports, getLocalTransactions } from '../services/api';
import { useLanguage } from '../context/LanguageContext';
import { getLocalMonthKey } from '../utils/localDate';
import { compareTransactionsNewestFirst } from '../utils/txSort';

const PALETTE = ['#1D72B8', '#10B981', '#6366F1', '#F59E0B', '#EC4899', '#0EA5E9', '#8B5CF6'];

function buildDonutSegments(items, total) {
  if (!items || items.length === 0 || total <= 0) return [];
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;
  return items.slice(0, 6).map((item, idx) => {
    const val = Math.max(0, parseFloat(item.total || item.amount || 0));
    const pct = total > 0 ? val / total : 0;
    const dash = Math.max(0, pct * circumference - 2);
    const seg = {
      key: (item.name || item.category || item.payment_mode || item.mode || 'Other') + idx,
      color: item.color || PALETTE[idx % PALETTE.length],
      dashArray: `${dash} ${circumference}`,
      dashOffset: -offset
    };
    offset += pct * circumference;
    return seg;
  });
}

export default function Reports({
  reportsData,
  selectedMonth,
  availableMonths = [],
  onSelectMonth,
  formatCurrency,
  activeTab: externalActiveTab,
  onTabChange: externalOnTabChange
}) {
  const { t } = useLanguage();
  const [internalActiveTab, setInternalActiveTab] = useState('overview'); // 'overview' | 'category' | 'payment' | 'yearly'
  const activeTab = externalActiveTab !== undefined ? externalActiveTab : internalActiveTab;
  const setActiveTab = externalOnTabChange || setInternalActiveTab;

  const [selectedYear, setSelectedYear] = useState(() =>
    selectedMonth ? selectedMonth.slice(0, 4) : new Date().getFullYear().toString()
  );
  const [yearlyData, setYearlyData] = useState(null);
  const [loadingYearly, setLoadingYearly] = useState(false);

  const [catSortBy, setCatSortBy] = useState('amount'); // 'amount' | 'count'
  const [catSearch, setCatSearch] = useState('');

  // In-page preview state (never navigates away to Transactions page)
  const [previewFilter, setPreviewFilter] = useState(null); // { type: 'category' | 'payment', name, color, icon }
  const [previewScope, setPreviewScope] = useState('month'); // 'month' | 'all'

  useEffect(() => {
    if (selectedMonth) {
      setSelectedYear(selectedMonth.slice(0, 4));
    }
  }, [selectedMonth]);

  // Clear in-page preview if user switches main report tab
  useEffect(() => {
    setPreviewFilter(null);
  }, [activeTab]);

  useEffect(() => {
    if (activeTab === 'yearly') {
      const loadYearly = async () => {
        try {
          setLoadingYearly(true);
          const data = await getYearlyReports(selectedYear);
          setYearlyData(data);
        } catch (e) {
          console.error('Error loading yearly reports:', e);
        } finally {
          setLoadingYearly(false);
        }
      };
      loadYearly();
    }
  }, [activeTab, selectedYear]);

  const sortedCategories = useMemo(() => {
    const query = catSearch.trim().toLowerCase();
    const list = [...(reportsData?.category_breakdown || [])].filter((c) => {
      if (!query) return true;
      return String(c.name || c.category || '').toLowerCase().includes(query);
    });
    if (catSortBy === 'count') {
      return list.sort((a, b) => (b.count || b.tx_count || 0) - (a.count || a.tx_count || 0));
    }
    return list.sort((a, b) => parseFloat(b.total || b.amount || 0) - parseFloat(a.total || a.amount || 0));
  }, [reportsData?.category_breakdown, catSortBy, catSearch]);

  // Top 3 largest expenses in selectedMonth from local ledger
  const topMonthExpenses = useMemo(() => {
    const all = getLocalTransactions();
    if (!Array.isArray(all) || !selectedMonth) return [];
    return all
      .filter((tx) => {
        if (!tx || tx.is_deleted) return false;
        const type = String(tx.transaction_type || 'expense').toLowerCase();
        if (type !== 'expense') return false;
        return String(tx.date || '').slice(0, 7) === selectedMonth;
      })
      .sort((a, b) => (parseFloat(b.amount) || 0) - (parseFloat(a.amount) || 0))
      .slice(0, 3);
  }, [selectedMonth, reportsData]);

  // In-page preview transactions (Category or Payment Channel)
  const previewTransactions = useMemo(() => {
    if (!previewFilter) return [];
    const all = getLocalTransactions();
    if (!Array.isArray(all)) return [];
    const target = String(previewFilter.name || '').trim().toLowerCase();
    return all
      .filter((tx) => {
        if (!tx || tx.is_deleted) return false;
        const type = String(tx.transaction_type || 'expense').toLowerCase();
        if (type !== 'expense') return false;
        if (previewScope === 'month' && selectedMonth) {
          if (String(tx.date || '').slice(0, 7) !== selectedMonth) return false;
        }
        if (previewFilter.type === 'payment') {
          return String(tx.payment_mode || 'UPI').trim().toLowerCase() === target;
        }
        return String(tx.category || 'Other').trim().toLowerCase() === target;
      })
      .sort(compareTransactionsNewestFirst);
  }, [previewFilter, previewScope, selectedMonth]);

  const previewTotal = useMemo(
    () => previewTransactions.reduce((sum, tx) => sum + (parseFloat(tx.amount) || 0), 0),
    [previewTransactions]
  );

  if (!reportsData) {
    return (
      <div className="flex items-center justify-center p-12 text-slate-400 text-sm">
        Loading insights...
      </div>
    );
  }

  const {
    total_spent = 0,
    total_income = 0,
    tx_count = 0,
    budget = 12000,
    remaining_budget = 0,
    category_breakdown = [],
    payment_breakdown = [],
    monthly_trend = []
  } = reportsData;

  const currentCalendarMonth = getLocalMonthKey();
  const currentIdx = availableMonths.indexOf(selectedMonth);
  const canGoNext = Boolean(currentIdx > 0 && availableMonths[currentIdx - 1] <= currentCalendarMonth);
  const canGoPrev = Boolean(currentIdx !== -1 && currentIdx < availableMonths.length - 1);

  const handlePrevMonth = () => {
    if (canGoPrev) onSelectMonth(availableMonths[currentIdx + 1]);
  };

  const handleNextMonth = () => {
    if (canGoNext) onSelectMonth(availableMonths[currentIdx - 1]);
  };

  const formatMonthName = (monthKey) => {
    if (!monthKey) return '';
    const [year, month] = monthKey.split('-');
    const date = new Date(parseInt(year, 10), parseInt(month, 10) - 1, 1);
    return date.toLocaleString('default', { month: 'short', year: 'numeric' });
  };

  // Daily burn vs safe daily limit
  const [selY, selM] = (selectedMonth || currentCalendarMonth).split('-').map(Number);
  const daysInMonth = new Date(selY, selM, 0).getDate() || 30;
  const now = new Date();
  const daysElapsed = selectedMonth === currentCalendarMonth ? Math.max(1, now.getDate()) : daysInMonth;
  const daysRemaining = selectedMonth === currentCalendarMonth ? Math.max(1, daysInMonth - now.getDate() + 1) : 1;
  const dailyAverage = total_spent / daysElapsed;
  const safeDailyLimit = remaining_budget > 0 ? remaining_budget / daysRemaining : 0;
  const budgetPct = budget > 0 ? Math.min(100, Math.round((total_spent / budget) * 100)) : 0;
  const savingsRate = total_income > 0 ? Math.round(((total_income - total_spent) / total_income) * 100) : null;

  // Build continuous 6-month trend points for SVG area chart
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const trendMap = {};
  (monthly_trend || []).forEach((m) => {
    if (m.month_key) trendMap[m.month_key] = parseFloat(m.total) || 0;
  });
  const sixMonthsPace = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(selY, selM - 1 - i, 1);
    const mk = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    sixMonthsPace.push({
      month_key: mk,
      label: monthNames[d.getMonth()],
      total: trendMap[mk] !== undefined ? trendMap[mk] : 0,
      is_current: mk === selectedMonth
    });
  }
  const maxPace = Math.max(...sixMonthsPace.map((p) => p.total), 1);
  const donutSegments = buildDonutSegments(category_breakdown, total_spent);
  const channelSegments = buildDonutSegments(payment_breakdown, total_spent);

  const openCategoryPreview = (cat) => {
    const name = cat.name || cat.category || 'Other';
    setPreviewScope(activeTab === 'yearly' ? 'all' : 'month');
    setPreviewFilter({
      type: 'category',
      name,
      color: cat.color || '#1D72B8',
      icon: cat.icon || 'Tag'
    });
  };

  const openPaymentPreview = (pm, idx) => {
    const name = pm.payment_mode || pm.mode || 'UPI';
    setPreviewScope('month');
    setPreviewFilter({
      type: 'payment',
      name,
      color: PALETTE[idx % PALETTE.length],
      icon: 'CreditCard'
    });
  };

  // ========================================================
  // IN-PAGE PREVIEW VIEW (Stays inside Reports page, never navigates away)
  // ========================================================
  if (previewFilter) {
    const avgTx = previewTransactions.length > 0 ? previewTotal / previewTransactions.length : 0;
    const sharePct =
      previewScope === 'month' && total_spent > 0
        ? Math.min(100, Math.round((previewTotal / total_spent) * 100))
        : null;

    return (
      <div className="space-y-4 pb-8 animate-tab-content" data-testid="reports-inpage-preview">
        {/* Top In-Page Back Bar */}
        <div className="flex items-center justify-between gap-2 bg-white dark:bg-[#111B2E] px-3 py-2.5 rounded-2xl border border-slate-200/80 dark:border-white/10 shadow-xs">
          <button
            type="button"
            onClick={() => setPreviewFilter(null)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-white/10 text-xs font-bold text-[#0B1220] dark:text-white cursor-pointer"
          >
            <ArrowLeft size={14} />
            <span>Back to Reports</span>
          </button>

          <div className="flex items-center gap-1 p-0.5 rounded-xl bg-slate-100 dark:bg-white/5">
            <button
              type="button"
              onClick={() => setPreviewScope('month')}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                previewScope === 'month'
                  ? 'bg-white dark:bg-[#1D72B8] text-[#1D72B8] dark:text-white shadow-xs'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              {formatMonthName(selectedMonth)}
            </button>
            <button
              type="button"
              onClick={() => setPreviewScope('all')}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                previewScope === 'all'
                  ? 'bg-white dark:bg-[#1D72B8] text-[#1D72B8] dark:text-white shadow-xs'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              All Time
            </button>
          </div>
        </div>

        {/* Summary Card for Selected Category / Channel */}
        <div className="bg-white dark:bg-[#111B2E] rounded-3xl p-4 sm:p-5 border border-slate-200/80 dark:border-white/10 shadow-xs space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div
                className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0"
                style={{ backgroundColor: `${previewFilter.color}18` }}
              >
                {previewFilter.type === 'payment' ? (
                  <CreditCard size={20} style={{ color: previewFilter.color }} />
                ) : (
                  <CategoryIcon
                    name={previewFilter.name}
                    icon={previewFilter.icon}
                    color={previewFilter.color}
                    size={20}
                  />
                )}
              </div>
              <div className="min-w-0">
                <span className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400 block">
                  {previewFilter.type === 'payment' ? 'Payment Channel' : 'Category Preview'}
                </span>
                <h3 className="text-base font-extrabold text-[#0B1220] dark:text-white truncate">
                  {previewFilter.name}
                </h3>
              </div>
            </div>

            <div className="text-right shrink-0">
              <div className="text-xl font-black text-[#0B1220] dark:text-white tabular-nums">
                {formatCurrency(previewTotal)}
              </div>
              <div className="text-[11px] font-semibold text-slate-400">
                {previewTransactions.length} {previewTransactions.length === 1 ? 'entry' : 'entries'}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100 dark:border-white/10">
            <div className="rounded-2xl bg-slate-50 dark:bg-white/[0.03] px-3 py-2">
              <span className="text-[10px] text-slate-400 block">Average Entry</span>
              <span className="text-xs font-extrabold text-[#0B1220] dark:text-white tabular-nums">
                {formatCurrency(avgTx)}
              </span>
            </div>
            <div className="rounded-2xl bg-slate-50 dark:bg-white/[0.03] px-3 py-2">
              <span className="text-[10px] text-slate-400 block">
                {sharePct !== null ? 'Share of Month' : 'Scope'}
              </span>
              <span className="text-xs font-extrabold text-[#1D72B8] dark:text-[#60A5FA] tabular-nums">
                {sharePct !== null ? `${sharePct}% of spend` : 'All recorded'}
              </span>
            </div>
          </div>
        </div>

        {/* In-Page Transaction List */}
        <div className="bg-white dark:bg-[#111B2E] rounded-3xl border border-slate-200/80 dark:border-white/10 shadow-xs overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100 dark:border-white/10 flex items-center justify-between">
            <span className="text-xs font-extrabold text-[#0B1220] dark:text-white">
              Transactions ({previewTransactions.length})
            </span>
            <span className="text-[10.5px] font-semibold text-slate-400">Newest first</span>
          </div>

          {previewTransactions.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-400">
              No transactions found for {previewFilter.name} in{' '}
              {previewScope === 'month' ? formatMonthName(selectedMonth) : 'your ledger'}.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-white/5">
              {previewTransactions.map((tx, idx) => (
                <div
                  key={tx.id || idx}
                  className="px-4 py-3 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-bold text-[#0B1220] dark:text-white truncate">
                      {tx.description || tx.merchant || tx.category || 'Expense'}
                    </div>
                    <div className="text-[10.5px] text-slate-400 mt-0.5 flex items-center gap-1.5">
                      <span>{tx.date}</span>
                      <span>·</span>
                      <span>{tx.payment_mode || 'UPI'}</span>
                    </div>
                  </div>
                  <div className="text-xs sm:text-sm font-extrabold text-[#0B1220] dark:text-white tabular-nums shrink-0">
                    {formatCurrency(parseFloat(tx.amount) || 0)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4 pb-8" data-testid="reports-page">
      {/* Desktop Header + Segmented Pill Switcher */}
      <div className="hidden lg:flex items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-[#0B1220] dark:text-white tracking-tight">
            Financial Pulse
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {activeTab === 'yearly'
              ? `Annual breakdown for ${selectedYear}`
              : `Cashflow, pace & category insights for ${formatMonthName(selectedMonth)}`}
          </p>
        </div>

        <div className="inline-flex bg-white dark:bg-[#111B2E] p-1 rounded-2xl border border-slate-200/80 dark:border-white/10 shadow-xs gap-1">
          {[
            { id: 'overview', label: t('overview', 'Summary') },
            { id: 'category', label: `${t('categories', 'Categories')} (${category_breakdown.length})` },
            { id: 'payment', label: t('paymentModes', 'Channels') },
            { id: 'yearly', label: t('yearly', 'Annual') }
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-[#1D72B8] text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Month Navigator Strip (when not in Annual tab) */}
      {activeTab !== 'yearly' && (
        <div className="flex items-center justify-between gap-2 bg-white dark:bg-[#111B2E] px-2.5 py-2 rounded-2xl border border-slate-200/80 dark:border-white/10 shadow-xs">
          <button
            type="button"
            onClick={handlePrevMonth}
            disabled={!canGoPrev}
            aria-label="Previous month"
            className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-white/5 flex items-center justify-center text-slate-600 dark:text-slate-300 disabled:opacity-30 cursor-pointer"
          >
            <ChevronLeft size={16} />
          </button>

          <div className="flex items-center gap-2 flex-1 justify-center max-w-[210px]">
            <Calendar size={14} className="text-[#1D72B8] dark:text-[#60A5FA] shrink-0" />
            <CustomDropdown
              value={selectedMonth}
              onChange={(val) => onSelectMonth(val)}
              options={availableMonths.map((m) => ({ value: m, label: formatMonthName(m) }))}
              ariaLabel="Select report month"
              className="w-full"
              buttonClassName="rounded-xl py-1 text-xs font-extrabold justify-center border-0 bg-transparent"
            />
          </div>

          <button
            type="button"
            onClick={handleNextMonth}
            disabled={!canGoNext}
            aria-label="Next month"
            className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-white/5 flex items-center justify-center text-slate-600 dark:text-slate-300 disabled:opacity-30 cursor-pointer"
          >
            <ChevronRight size={16} />
          </button>
        </div>
      )}

      {/* ========================================================
          1. SUMMARY VIEW (SVG Spend Ring + Cashflow Strip + Area Pace + Top Expenses)
         ======================================================== */}
      {activeTab === 'overview' && (
        <div className="space-y-4 animate-tab-content">
          {/* Editorial Financial Pulse Card (Clean Light/Dark Surface + SVG Donut Ring) */}
          <div className="bg-white dark:bg-[#111B2E] rounded-3xl p-4 sm:p-5 border border-slate-200/80 dark:border-white/10 shadow-xs space-y-4">
            <div className="flex items-center gap-4">
              {/* SVG Spend Ring */}
              <div className="relative w-28 h-28 shrink-0 flex items-center justify-center">
                <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
                  <circle
                    cx="50"
                    cy="50"
                    r="42"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="10"
                    className="text-slate-100 dark:text-white/10"
                  />
                  {donutSegments.map((seg) => (
                    <circle
                      key={seg.key}
                      cx="50"
                      cy="50"
                      r="42"
                      fill="none"
                      stroke={seg.color}
                      strokeWidth="10"
                      strokeLinecap="round"
                      strokeDasharray={seg.dashArray}
                      strokeDashoffset={seg.dashOffset}
                    />
                  ))}
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-2">
                  <span className="text-[9.5px] font-bold uppercase tracking-wider text-slate-400">
                    {budget > 0 ? 'Budget' : 'Entries'}
                  </span>
                  <span className="text-sm font-black text-[#0B1220] dark:text-white tabular-nums">
                    {budget > 0 ? `${budgetPct}%` : tx_count}
                  </span>
                </div>
              </div>

              {/* Right Metrics */}
              <div className="flex-1 min-w-0 space-y-2">
                <div>
                  <span className="text-[10.5px] font-bold uppercase tracking-wider text-[#1D72B8] dark:text-[#60A5FA]">
                    {formatMonthName(selectedMonth)} Spend
                  </span>
                  <div className="text-2xl sm:text-3xl font-black text-[#0B1220] dark:text-white tracking-tight tabular-nums truncate">
                    {formatCurrency(total_spent)}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-white/10 text-[10.5px] font-bold text-slate-600 dark:text-slate-300 tabular-nums">
                    {tx_count} {tx_count === 1 ? 'entry' : 'entries'}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-blue-50 dark:bg-blue-950/50 text-[10.5px] font-bold text-[#1D72B8] dark:text-[#60A5FA] tabular-nums">
                    {formatCurrency(dailyAverage)}/day
                  </span>
                </div>
              </div>
            </div>

            {/* Budget Progress & Safe Daily Allowance */}
            {budget > 0 && (
              <div className="p-3 rounded-2xl bg-[#F4F7FB] dark:bg-white/[0.03] space-y-2">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-semibold text-slate-500 dark:text-slate-400">
                    Monthly Limit ({formatCurrency(budget)})
                  </span>
                  <span className={`font-extrabold tabular-nums ${remaining_budget < 0 ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'}`}>
                    {remaining_budget < 0
                      ? `Over by ${formatCurrency(Math.abs(remaining_budget))}`
                      : `${formatCurrency(remaining_budget)} left`}
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-slate-200/80 dark:bg-white/10 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      budgetPct >= 100 ? 'bg-rose-500' : budgetPct >= 80 ? 'bg-amber-500' : 'bg-[#1D72B8]'
                    }`}
                    style={{ width: `${budgetPct}%` }}
                  />
                </div>
                {remaining_budget > 0 && selectedMonth === currentCalendarMonth && (
                  <div className="text-[10.5px] text-slate-500 dark:text-slate-400 flex items-center justify-between">
                    <span>Safe daily pace for remaining {daysRemaining}d</span>
                    <strong className="text-[#0B1220] dark:text-white tabular-nums">
                      {formatCurrency(safeDailyLimit)}/day
                    </strong>
                  </div>
                )}
              </div>
            )}

            {/* 3-Column Cashflow Pill Strip */}
            <div className="grid grid-cols-3 gap-2">
              <div className="rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/50 dark:border-emerald-800/30 px-2.5 py-2">
                <span className="text-[9.5px] font-bold text-emerald-700 dark:text-emerald-300 flex items-center gap-1">
                  <TrendingUp size={11} /> Income
                </span>
                <span className="text-xs font-extrabold text-emerald-800 dark:text-emerald-200 tabular-nums block mt-0.5 truncate">
                  {formatCurrency(total_income)}
                </span>
              </div>
              <div className="rounded-2xl bg-rose-50/70 dark:bg-rose-950/30 border border-rose-200/50 dark:border-rose-800/30 px-2.5 py-2">
                <span className="text-[9.5px] font-bold text-rose-700 dark:text-rose-300 flex items-center gap-1">
                  <TrendingDown size={11} /> Spent
                </span>
                <span className="text-xs font-extrabold text-rose-800 dark:text-rose-200 tabular-nums block mt-0.5 truncate">
                  {formatCurrency(total_spent)}
                </span>
              </div>
              <div className="rounded-2xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200/50 dark:border-blue-800/30 px-2.5 py-2">
                <span className="text-[9.5px] font-bold text-[#1D72B8] dark:text-[#93C5FD] flex items-center gap-1">
                  <Wallet size={11} /> Saved
                </span>
                <span className="text-xs font-extrabold text-[#0B1220] dark:text-white tabular-nums block mt-0.5 truncate">
                  {savingsRate !== null ? `${savingsRate}%` : '—'}
                </span>
              </div>
            </div>
          </div>

          {/* 6-Month Spending Trajectory (SVG Smooth Polyline + Interactive Month Dots) */}
          <div className="bg-white dark:bg-[#111B2E] rounded-3xl p-4 border border-slate-200/80 dark:border-white/10 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-extrabold text-[#0B1220] dark:text-white">
                  6-Month Trajectory
                </h3>
                <p className="text-[10.5px] text-slate-400">Tap any month point to inspect</p>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-slate-100 dark:bg-white/10 text-[10.5px] font-bold text-[#1D72B8] dark:text-[#60A5FA] tabular-nums">
                Peak {formatCurrency(maxPace)}
              </span>
            </div>

            {(() => {
              const pts = sixMonthsPace.map((m, idx) => {
                const x = 14 + idx * 54.4; // 6 points across 300px viewBox
                const y = 70 - (m.total / maxPace) * 52;
                return { ...m, x, y };
              });
              const linePath = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
              const areaPath = `${linePath} L ${pts[pts.length - 1].x.toFixed(1)} 78 L ${pts[0].x.toFixed(1)} 78 Z`;
              return (
                <div className="space-y-1.5">
                  <svg viewBox="0 0 300 84" className="w-full h-24 overflow-visible">
                    <defs>
                      <linearGradient id="pnPulseGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#1D72B8" stopOpacity="0.28" />
                        <stop offset="100%" stopColor="#1D72B8" stopOpacity="0.0" />
                      </linearGradient>
                    </defs>
                    <path d={areaPath} fill="url(#pnPulseGrad)" />
                    <path
                      d={linePath}
                      fill="none"
                      stroke="#1D72B8"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    {pts.map((p) => {
                      const clickable = availableMonths.includes(p.month_key);
                      return (
                        <g
                          key={p.month_key}
                          onClick={() => clickable && onSelectMonth(p.month_key)}
                          className={clickable ? 'cursor-pointer' : 'opacity-60'}
                        >
                          <circle
                            cx={p.x}
                            cy={p.y}
                            r={p.is_current ? 5.5 : 3.5}
                            fill={p.is_current ? '#1D72B8' : '#FFFFFF'}
                            stroke="#1D72B8"
                            strokeWidth="2.5"
                          />
                        </g>
                      );
                    })}
                  </svg>
                  <div className="grid grid-cols-6 gap-1">
                    {pts.map((p) => {
                      const clickable = availableMonths.includes(p.month_key);
                      return (
                        <button
                          key={p.month_key}
                          type="button"
                          disabled={!clickable}
                          onClick={() => clickable && onSelectMonth(p.month_key)}
                          className={`text-center py-1 rounded-xl transition-colors ${
                            p.is_current
                              ? 'bg-[#1D72B8]/10 text-[#1D72B8] dark:text-[#60A5FA]'
                              : 'text-slate-400 hover:text-slate-600'
                          } ${clickable ? 'cursor-pointer' : 'cursor-default opacity-60'}`}
                        >
                          <span className="text-[10px] font-extrabold block">{p.label}</span>
                          <span className="text-[9px] tabular-nums block truncate">
                            {p.total > 0 ? formatCurrency(p.total) : '—'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })()}
          </div>

          {/* Top Categories (Tappable In-Page Preview) */}
          <div className="bg-white dark:bg-[#111B2E] rounded-3xl p-4 border border-slate-200/80 dark:border-white/10 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-[#0B1220] dark:text-white">
                Top Categories
              </h3>
              {category_breakdown.length > 0 && (
                <button
                  type="button"
                  onClick={() => setActiveTab('category')}
                  className="text-[11px] font-bold text-[#1D72B8] dark:text-[#60A5FA] cursor-pointer"
                >
                  See all ({category_breakdown.length})
                </button>
              )}
            </div>

            {category_breakdown.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-6">
                No expenses recorded for {formatMonthName(selectedMonth)}.
              </p>
            ) : (
              <div className="space-y-2.5">
                {category_breakdown.slice(0, 5).map((cat, idx) => {
                  const catName = cat.name || cat.category || 'Other';
                  const catTotal = parseFloat(cat.total || cat.amount || 0);
                  const pct = Math.min(100, parseFloat(cat.percentage) || 0);
                  const color = cat.color || PALETTE[idx % PALETTE.length];
                  return (
                    <button
                      key={catName + idx}
                      type="button"
                      onClick={() => openCategoryPreview(cat)}
                      className="w-full text-left p-2.5 rounded-2xl bg-[#F4F7FB]/80 dark:bg-white/[0.03] hover:bg-blue-50/50 dark:hover:bg-white/[0.06] transition-colors cursor-pointer space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div
                            className="w-7 h-7 rounded-xl flex items-center justify-center shrink-0"
                            style={{ backgroundColor: `${color}20` }}
                          >
                            <CategoryIcon name={catName} icon={cat.icon} color={color} size={14} />
                          </div>
                          <span className="text-xs font-bold text-[#0B1220] dark:text-white truncate">
                            {catName}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="text-xs font-extrabold text-[#0B1220] dark:text-white tabular-nums">
                            {formatCurrency(catTotal)}
                          </span>
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-white dark:bg-white/10 text-[#1D72B8] dark:text-[#60A5FA] tabular-nums">
                            {cat.percentage}%
                          </span>
                        </div>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-slate-200/80 dark:bg-white/10 overflow-hidden">
                        <div
                          className="h-full rounded-full"
                          style={{ width: `${Math.max(4, pct)}%`, backgroundColor: color }}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Biggest Expenses This Month */}
          {topMonthExpenses.length > 0 && (
            <div className="bg-white dark:bg-[#111B2E] rounded-3xl p-4 border border-slate-200/80 dark:border-white/10 shadow-xs space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-[#0B1220] dark:text-white flex items-center gap-1.5">
                  <Receipt size={15} className="text-[#1D72B8]" />
                  <span>Largest Expenses</span>
                </h3>
                <span className="text-[10.5px] font-semibold text-slate-400">
                  Top {topMonthExpenses.length}
                </span>
              </div>
              <div className="divide-y divide-slate-100 dark:divide-white/5">
                {topMonthExpenses.map((tx, i) => (
                  <div key={tx.id || i} className="py-2.5 flex items-center justify-between gap-2.5">
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[#0B1220] dark:text-white truncate">
                        {tx.description || tx.merchant || tx.category || 'Expense'}
                      </div>
                      <div className="text-[10.5px] text-slate-400">
                        {tx.category} · {tx.date}
                      </div>
                    </div>
                    <span className="text-xs font-extrabold text-[#0B1220] dark:text-white tabular-nums shrink-0">
                      {formatCurrency(parseFloat(tx.amount) || 0)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ========================================================
          2. CATEGORIES VIEW (Search + Sort + 2-Col Bento Grid + In-Page Preview)
         ======================================================== */}
      {activeTab === 'category' && (
        <div className="space-y-3 animate-tab-content">
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={catSearch}
                onChange={(e) => setCatSearch(e.target.value)}
                placeholder="Filter categories..."
                className="w-full pl-8 pr-3 py-2 rounded-2xl bg-white dark:bg-[#111B2E] border border-slate-200/80 dark:border-white/10 text-xs text-[#0B1220] dark:text-white focus:outline-none focus:border-[#1D72B8]"
              />
            </div>
            <button
              type="button"
              onClick={() => setCatSortBy((s) => (s === 'amount' ? 'count' : 'amount'))}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-2xl bg-white dark:bg-[#111B2E] border border-slate-200/80 dark:border-white/10 text-xs font-bold text-[#1D72B8] dark:text-[#60A5FA] cursor-pointer shrink-0"
            >
              <ArrowDownUp size={13} />
              <span>{catSortBy === 'amount' ? 'Amount' : 'Count'}</span>
            </button>
          </div>

          {sortedCategories.length === 0 ? (
            <div className="bg-white dark:bg-[#111B2E] rounded-3xl p-8 text-center text-xs text-slate-400 border border-slate-200/80 dark:border-white/10">
              No matching categories for {formatMonthName(selectedMonth)}.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {sortedCategories.map((cat, idx) => {
                const catName = cat.name || cat.category || 'Other';
                const catTotal = parseFloat(cat.total || cat.amount || 0);
                const txs = cat.count || cat.tx_count || 0;
                const color = cat.color || PALETTE[idx % PALETTE.length];
                return (
                  <button
                    key={catName + idx}
                    type="button"
                    onClick={() => openCategoryPreview(cat)}
                    className="w-full text-left bg-white dark:bg-[#111B2E] p-3.5 rounded-2xl border border-slate-200/80 dark:border-white/10 hover:border-[#1D72B8]/50 shadow-xs space-y-2.5 transition-all cursor-pointer"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                          style={{ backgroundColor: `${color}18` }}
                        >
                          <CategoryIcon name={catName} icon={cat.icon} color={color} size={17} />
                        </div>
                        <div className="min-w-0">
                          <span className="text-xs sm:text-sm font-extrabold text-[#0B1220] dark:text-white block truncate">
                            {catName}
                          </span>
                          <span className="text-[10.5px] text-slate-400">
                            {txs} {txs === 1 ? 'entry' : 'entries'} · Tap to preview
                          </span>
                        </div>
                      </div>
                      <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-white/10 text-[10.5px] font-extrabold text-[#1D72B8] dark:text-[#60A5FA] shrink-0">
                        {cat.percentage}%
                      </span>
                    </div>

                    <div className="flex items-end justify-between gap-2">
                      <div className="flex-1 h-1.5 rounded-full bg-slate-100 dark:bg-white/10 overflow-hidden mb-1">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${Math.max(4, Math.min(100, parseFloat(cat.percentage) || 0))}%`,
                            backgroundColor: color
                          }}
                        />
                      </div>
                      <span className="text-sm font-black text-[#0B1220] dark:text-white tabular-nums shrink-0">
                        {formatCurrency(catTotal)}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ========================================================
          3. PAYMENT CHANNELS VIEW (SVG Donut + Interactive Cards)
         ======================================================== */}
      {activeTab === 'payment' && (
        <div className="space-y-4 animate-tab-content">
          {payment_breakdown.length === 0 ? (
            <div className="bg-white dark:bg-[#111B2E] rounded-3xl p-8 text-center text-xs text-slate-400 border border-slate-200/80 dark:border-white/10">
              No payment channel data for {formatMonthName(selectedMonth)}.
            </div>
          ) : (
            <>
              <div className="bg-white dark:bg-[#111B2E] rounded-3xl p-4 border border-slate-200/80 dark:border-white/10 shadow-xs flex items-center gap-4">
                <div className="relative w-24 h-24 shrink-0 flex items-center justify-center">
                  <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
                    <circle
                      cx="50"
                      cy="50"
                      r="42"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="10"
                      className="text-slate-100 dark:text-white/10"
                    />
                    {channelSegments.map((seg) => (
                      <circle
                        key={seg.key}
                        cx="50"
                        cy="50"
                        r="42"
                        fill="none"
                        stroke={seg.color}
                        strokeWidth="10"
                        strokeLinecap="round"
                        strokeDasharray={seg.dashArray}
                        strokeDashoffset={seg.dashOffset}
                      />
                    ))}
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <CreditCard size={15} className="text-[#1D72B8]" />
                    <span className="text-[10px] font-extrabold text-[#0B1220] dark:text-white mt-0.5">
                      {payment_breakdown.length} modes
                    </span>
                  </div>
                </div>

                <div className="flex-1 min-w-0 space-y-1.5">
                  <h3 className="text-xs font-extrabold text-[#0B1220] dark:text-white">
                    Payment Split
                  </h3>
                  <div className="space-y-1">
                    {payment_breakdown.slice(0, 4).map((pm, idx) => (
                      <div key={(pm.payment_mode || pm.mode) + idx} className="flex items-center justify-between text-[11px]">
                        <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300 truncate">
                          <span
                            className="w-2 h-2 rounded-full shrink-0"
                            style={{ backgroundColor: PALETTE[idx % PALETTE.length] }}
                          />
                          <span className="truncate">{pm.payment_mode || pm.mode}</span>
                        </span>
                        <span className="font-bold text-[#0B1220] dark:text-white tabular-nums shrink-0">
                          {pm.percentage}%
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {payment_breakdown.map((pm, idx) => {
                  const pmMode = pm.payment_mode || pm.mode || 'UPI';
                  const pmTotal = parseFloat(pm.total || pm.amount || 0);
                  const txs = pm.count || pm.tx_count || 0;
                  const avgTicket = txs > 0 ? pmTotal / txs : 0;
                  const color = PALETTE[idx % PALETTE.length];
                  return (
                    <button
                      key={pmMode + idx}
                      type="button"
                      onClick={() => openPaymentPreview(pm, idx)}
                      className="w-full text-left bg-white dark:bg-[#111B2E] p-4 rounded-2xl border border-slate-200/80 dark:border-white/10 hover:border-[#1D72B8]/50 shadow-xs space-y-2 transition-all cursor-pointer"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: color }} />
                          <span className="text-xs font-extrabold text-[#0B1220] dark:text-white">{pmMode}</span>
                        </div>
                        <span className="text-[10.5px] font-bold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-white/10 text-[#1D72B8] dark:text-[#60A5FA]">
                          {pm.percentage}%
                        </span>
                      </div>
                      <div className="text-xl font-black text-[#0B1220] dark:text-white tabular-nums">
                        {formatCurrency(pmTotal)}
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-slate-400">
                        <span>{txs} {txs === 1 ? 'txn' : 'txns'} · Tap to preview</span>
                        <span className="tabular-nums">Avg {formatCurrency(avgTicket)}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </div>
      )}

      {/* ========================================================
          4. ANNUAL VIEW (Clean Pulse Card + 12-Month Grid + In-Page Category Preview)
         ======================================================== */}
      {activeTab === 'yearly' && (
        <div className="space-y-4 animate-tab-content">
          <div className="flex items-center justify-between gap-2 bg-white dark:bg-[#111B2E] px-3.5 py-2.5 rounded-2xl border border-slate-200/80 dark:border-white/10 shadow-xs">
            <span className="text-xs font-bold text-[#0B1220] dark:text-white flex items-center gap-1.5">
              <Layers size={14} className="text-[#1D72B8]" />
              <span>Accounting Year</span>
            </span>
            <div className="flex items-center gap-1.5">
              {(yearlyData?.available_years || [selectedYear]).map((y) => (
                <button
                  key={y}
                  type="button"
                  onClick={() => setSelectedYear(y)}
                  className={`px-3 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    selectedYear === y
                      ? 'bg-[#1D72B8] text-white shadow-xs'
                      : 'bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {y}
                </button>
              ))}
            </div>
          </div>

          <div className="bg-white dark:bg-[#111B2E] rounded-3xl p-4 sm:p-5 border border-slate-200/80 dark:border-white/10 shadow-xs space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="text-[10.5px] font-bold uppercase tracking-wider text-[#1D72B8] dark:text-[#60A5FA]">
                  {selectedYear} Annual Spend
                </span>
                <div className="text-3xl font-black text-[#0B1220] dark:text-white tabular-nums mt-0.5">
                  {loadingYearly ? '...' : formatCurrency(yearlyData?.total_spent || 0)}
                </div>
              </div>
              <Sparkles size={18} className="text-[#1D72B8] dark:text-[#60A5FA] shrink-0" />
            </div>

            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100 dark:border-white/10">
              <div className="rounded-2xl bg-[#F4F7FB] dark:bg-white/[0.03] px-3 py-2">
                <span className="text-[10px] text-slate-400 block">Monthly Average</span>
                <span className="text-xs sm:text-sm font-extrabold text-[#0B1220] dark:text-white tabular-nums">
                  {loadingYearly ? '...' : formatCurrency(yearlyData?.monthly_average || 0)}
                </span>
              </div>
              <div className="rounded-2xl bg-[#F4F7FB] dark:bg-white/[0.03] px-3 py-2">
                <span className="text-[10px] text-slate-400 block">Peak Month</span>
                <span className="text-xs sm:text-sm font-extrabold text-[#1D72B8] dark:text-[#60A5FA]">
                  {yearlyData?.highest_month?.label || '—'}
                </span>
              </div>
            </div>
          </div>

          {/* 12-Month Grid Cards */}
          <div className="bg-white dark:bg-[#111B2E] rounded-3xl p-4 border border-slate-200/80 dark:border-white/10 shadow-xs space-y-3">
            <h3 className="text-sm font-extrabold text-[#0B1220] dark:text-white">
              Month-by-Month ({selectedYear})
            </h3>
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
              {(yearlyData?.months_data || []).map((m) => (
                <div
                  key={m.label}
                  className="p-2.5 rounded-2xl bg-[#F4F7FB] dark:bg-white/[0.03] border border-slate-200/50 dark:border-white/5 space-y-1.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[10.5px] font-extrabold text-slate-500 dark:text-slate-400">
                      {m.label}
                    </span>
                    <span className="text-[9.5px] font-bold text-[#1D72B8] dark:text-[#60A5FA] tabular-nums">
                      {m.height_percent ? `${Math.round(m.height_percent)}%` : ''}
                    </span>
                  </div>
                  <div className="text-xs font-extrabold text-[#0B1220] dark:text-white tabular-nums truncate">
                    {m.total > 0 ? formatCurrency(m.total) : '—'}
                  </div>
                  <div className="w-full h-1 rounded-full bg-slate-200/80 dark:bg-white/10 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#1D72B8]"
                      style={{ width: `${Math.max(m.total > 0 ? 8 : 0, m.height_percent || 0)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white dark:bg-[#111B2E] rounded-3xl p-4 border border-slate-200/80 dark:border-white/10 shadow-xs space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-[#0B1220] dark:text-white">
                Annual Categories ({selectedYear})
              </h3>
              <span className="text-[10.5px] text-slate-400">Tap to preview</span>
            </div>
            <div className="divide-y divide-slate-100 dark:divide-white/5">
              {(yearlyData?.category_breakdown || []).map((cat, idx) => (
                <button
                  key={cat.category + idx}
                  type="button"
                  onClick={() => openCategoryPreview({ ...cat, name: cat.category })}
                  className="w-full py-2.5 flex items-center justify-between gap-2 text-left cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0"
                      style={{ backgroundColor: `${cat.color || '#1D72B8'}18` }}
                    >
                      <CategoryIcon name={cat.category} icon={cat.icon} color={cat.color} size={15} />
                    </div>
                    <span className="text-xs font-bold text-[#0B1220] dark:text-white truncate">
                      {cat.category}
                    </span>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="text-xs font-extrabold text-[#0B1220] dark:text-white tabular-nums block">
                      {formatCurrency(cat.total)}
                    </span>
                    <span className="text-[10.5px] font-bold text-[#1D72B8] dark:text-[#60A5FA]">
                      {cat.percentage}%
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
