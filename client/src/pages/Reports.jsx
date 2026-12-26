import React, { useState, useEffect, useMemo } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  CreditCard,
  ArrowUpRight,
  Flame,
  Calendar,
  ArrowDownUp,
  Layers
} from 'lucide-react';
import CategoryIcon from '../components/CategoryIcon';
import CustomDropdown from '../components/CustomDropdown';
import { getYearlyReports } from '../services/api';
import { useLanguage } from '../context/LanguageContext';
import { getLocalMonthKey } from '../utils/localDate';

const CHANNEL_COLORS = ['#0EA5E9', '#10B981', '#6366F1', '#F59E0B', '#EC4899'];

export default function Reports({
  reportsData,
  selectedMonth,
  availableMonths = [],
  onSelectMonth,
  formatCurrency,
  activeTab: externalActiveTab,
  onTabChange: externalOnTabChange,
  onSelectCategory
}) {
  const { t } = useLanguage();
  const [internalActiveTab, setInternalActiveTab] = useState('overview'); // 'overview' | 'category' | 'payment' | 'yearly'
  const activeTab = externalActiveTab !== undefined ? externalActiveTab : internalActiveTab;
  const setActiveTab = externalOnTabChange || setInternalActiveTab;
  const [selectedYear, setSelectedYear] = useState(() => (selectedMonth ? selectedMonth.slice(0, 4) : new Date().getFullYear().toString()));
  const [yearlyData, setYearlyData] = useState(null);
  const [loadingYearly, setLoadingYearly] = useState(false);
  const [catSortBy, setCatSortBy] = useState('amount'); // 'amount' | 'count'

  useEffect(() => {
    if (selectedMonth) {
      setSelectedYear(selectedMonth.slice(0, 4));
    }
  }, [selectedMonth]);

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
    const list = [...(reportsData?.category_breakdown || [])];
    if (catSortBy === 'count') {
      return list.sort((a, b) => (b.count || b.tx_count || 0) - (a.count || a.tx_count || 0));
    }
    return list.sort((a, b) => parseFloat(b.total || b.amount || 0) - parseFloat(a.total || a.amount || 0));
  }, [reportsData?.category_breakdown, catSortBy]);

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

  // Daily average spend for the selected month
  const daysElapsed = (() => {
    if (!selectedMonth) return 1;
    const [y, m] = selectedMonth.split('-').map(Number);
    const now = new Date();
    if (selectedMonth === currentCalendarMonth) {
      return Math.max(1, now.getDate());
    }
    return new Date(y, m, 0).getDate() || 30;
  })();
  const dailyAverage = total_spent / daysElapsed;
  const budgetPct = budget > 0 ? Math.min(100, Math.round((total_spent / budget) * 100)) : 0;

  const topCategory = category_breakdown[0] || null;
  const topChannel = payment_breakdown[0] || null;

  // Build continuous 6-month pace data
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const [selY, selM] = (selectedMonth || currentCalendarMonth).split('-').map(Number);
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

  return (
    <div className="space-y-4 pb-8" data-testid="reports-page">
      {/* Desktop Segmented Navigation (Mobile uses Header.jsx tabs) */}
      <div className="hidden lg:flex items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-[#0B1220] dark:text-white tracking-tight">
            Financial Insights
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {activeTab === 'yearly'
              ? `Annual breakdown for ${selectedYear}`
              : `Live cashflow & spending pace for ${formatMonthName(selectedMonth)}`}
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
                  ? 'bg-[#0F172A] dark:bg-[#1D72B8] text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Month Switcher Pill (when not in Annual tab) */}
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

          <div className="flex items-center gap-2 flex-1 justify-center max-w-[200px]">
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
          1. SUMMARY VIEW (Brand-new Dark Matte Hero + Allocation + Pace)
         ======================================================== */}
      {activeTab === 'overview' && (
        <div className="space-y-4 animate-tab-content">
          {/* Dark Matte Hero Card */}
          <div className="dark-matte-card rounded-3xl p-5 text-white space-y-4 shadow-lg">
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-sky-300/90">
                  {formatMonthName(selectedMonth)} Spend
                </span>
                <div className="text-3xl font-black tracking-tight tabular-nums mt-0.5">
                  {formatCurrency(total_spent)}
                </div>
              </div>
              <div className="text-right">
                <span className="px-2.5 py-1 rounded-full bg-white/10 text-[11px] font-bold text-slate-200">
                  {tx_count} {tx_count === 1 ? 'entry' : 'entries'}
                </span>
                <div className="text-[11px] text-slate-300 mt-1.5 tabular-nums">
                  {formatCurrency(dailyAverage)} / day
                </div>
              </div>
            </div>

            {budget > 0 && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-slate-300">
                    Budget: <strong className="text-white">{budgetPct}%</strong> used
                  </span>
                  <span className={`font-bold tabular-nums ${remaining_budget < 0 ? 'text-rose-300' : 'text-emerald-300'}`}>
                    {remaining_budget < 0
                      ? `Over by ${formatCurrency(Math.abs(remaining_budget))}`
                      : `${formatCurrency(remaining_budget)} left`}
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-white/15 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      budgetPct >= 100 ? 'bg-rose-400' : budgetPct >= 80 ? 'bg-amber-400' : 'bg-sky-400'
                    }`}
                    style={{ width: `${budgetPct}%` }}
                  />
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-white/10">
              <div className="rounded-2xl bg-white/[0.06] px-3 py-2">
                <span className="text-[10px] text-slate-400 block">Income Recorded</span>
                <span className="text-xs sm:text-sm font-extrabold text-emerald-300 tabular-nums">
                  +{formatCurrency(total_income)}
                </span>
              </div>
              <div className="rounded-2xl bg-white/[0.06] px-3 py-2">
                <span className="text-[10px] text-slate-400 block">Net Cashflow</span>
                <span className={`text-xs sm:text-sm font-extrabold tabular-nums ${total_income - total_spent >= 0 ? 'text-sky-300' : 'text-rose-300'}`}>
                  {total_income - total_spent >= 0 ? '+' : '-'}{formatCurrency(Math.abs(total_income - total_spent))}
                </span>
              </div>
            </div>
          </div>

          {/* 2 Smart Highlight Tiles */}
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              disabled={!topCategory || !onSelectCategory}
              onClick={() => topCategory && onSelectCategory && onSelectCategory(topCategory.name || topCategory.category)}
              className="bg-white dark:bg-[#111B2E] rounded-2xl p-3.5 border border-slate-200/80 dark:border-white/10 shadow-xs text-left space-y-1.5 cursor-pointer disabled:cursor-default hover:border-[#1D72B8]/50 transition-colors"
            >
              <div className="flex items-center justify-between text-[10.5px] font-bold text-slate-400 uppercase tracking-wider">
                <span>Top Category</span>
                <Flame size={13} className="text-amber-500" />
              </div>
              <div className="text-xs sm:text-sm font-extrabold text-[#0B1220] dark:text-white truncate">
                {topCategory ? (topCategory.name || topCategory.category) : 'None yet'}
              </div>
              <div className="text-[11px] font-bold text-[#1D72B8] dark:text-[#60A5FA] tabular-nums">
                {topCategory ? `${formatCurrency(topCategory.total || topCategory.amount)} · ${topCategory.percentage}%` : '—'}
              </div>
            </button>

            <div className="bg-white dark:bg-[#111B2E] rounded-2xl p-3.5 border border-slate-200/80 dark:border-white/10 shadow-xs text-left space-y-1.5">
              <div className="flex items-center justify-between text-[10.5px] font-bold text-slate-400 uppercase tracking-wider">
                <span>Top Channel</span>
                <CreditCard size={13} className="text-[#1D72B8]" />
              </div>
              <div className="text-xs sm:text-sm font-extrabold text-[#0B1220] dark:text-white truncate">
                {topChannel ? (topChannel.payment_mode || topChannel.mode) : 'None yet'}
              </div>
              <div className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                {topChannel ? `${formatCurrency(topChannel.total || topChannel.amount)} · ${topChannel.percentage}%` : '—'}
              </div>
            </div>
          </div>

          {/* Stacked Allocation Bar + Tappable Category Rows */}
          <div className="bg-white dark:bg-[#111B2E] rounded-2xl p-4 border border-slate-200/80 dark:border-white/10 shadow-xs space-y-3.5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-[#0B1220] dark:text-white">
                Where Your Money Went
              </h3>
              {onSelectCategory && category_breakdown.length > 0 && (
                <span className="text-[10.5px] font-semibold text-slate-400">Tap row to view</span>
              )}
            </div>

            {category_breakdown.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-6">
                No expenses recorded for {formatMonthName(selectedMonth)}.
              </p>
            ) : (
              <>
                <div className="w-full h-3 rounded-full overflow-hidden flex bg-slate-100 dark:bg-white/5 gap-0.5">
                  {category_breakdown.slice(0, 6).map((cat, idx) => (
                    <div
                      key={(cat.name || cat.category) + idx}
                      className="h-full first:rounded-l-full last:rounded-r-full"
                      style={{
                        width: `${Math.max(4, parseFloat(cat.percentage) || 0)}%`,
                        backgroundColor: cat.color || CHANNEL_COLORS[idx % CHANNEL_COLORS.length]
                      }}
                    />
                  ))}
                </div>

                <div className="divide-y divide-slate-100 dark:divide-white/5">
                  {category_breakdown.slice(0, 6).map((cat, idx) => {
                    const catName = cat.name || cat.category || 'Other';
                    const catTotal = parseFloat(cat.total || cat.amount || 0);
                    return (
                      <button
                        key={catName + idx}
                        type="button"
                        onClick={() => onSelectCategory && onSelectCategory(catName)}
                        className="w-full py-2.5 flex items-center justify-between gap-2.5 text-left hover:bg-slate-50/70 dark:hover:bg-white/[0.02] rounded-xl px-1 transition-colors cursor-pointer"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div
                            className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0"
                            style={{ backgroundColor: `${cat.color || '#1D72B8'}18` }}
                          >
                            <CategoryIcon name={catName} icon={cat.icon} color={cat.color} size={15} />
                          </div>
                          <div className="min-w-0">
                            <span className="text-xs font-bold text-[#0B1220] dark:text-white block truncate">
                              {catName}
                            </span>
                            <span className="text-[10.5px] text-slate-400">
                              {cat.count || cat.tx_count || 0} {(cat.count || cat.tx_count || 0) === 1 ? 'entry' : 'entries'}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <div className="text-right">
                            <span className="text-xs font-extrabold text-[#0B1220] dark:text-white tabular-nums block">
                              {formatCurrency(catTotal)}
                            </span>
                            <span className="text-[10.5px] font-bold text-[#1D72B8] dark:text-[#60A5FA]">
                              {cat.percentage}%
                            </span>
                          </div>
                          {onSelectCategory && <ArrowUpRight size={13} className="text-slate-400" />}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </div>

          {/* 6-Month Pace Vertical Pill Bars */}
          <div className="bg-white dark:bg-[#111B2E] rounded-2xl p-4 border border-slate-200/80 dark:border-white/10 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-[#0B1220] dark:text-white">
                6-Month Spending Pace
              </h3>
              <span className="text-[10.5px] font-semibold text-slate-400">Tap bar to switch</span>
            </div>

            <div className="grid grid-cols-6 gap-2 items-end h-32 pt-2">
              {sixMonthsPace.map((m) => {
                const heightPct = m.total > 0 ? Math.max(12, Math.round((m.total / maxPace) * 100)) : 6;
                const clickable = availableMonths.includes(m.month_key);
                return (
                  <button
                    key={m.month_key}
                    type="button"
                    disabled={!clickable}
                    onClick={() => clickable && onSelectMonth(m.month_key)}
                    className={`flex flex-col items-center justify-end h-full gap-1.5 group ${clickable ? 'cursor-pointer' : 'cursor-default opacity-60'}`}
                  >
                    <span className={`text-[9.5px] tabular-nums truncate w-full text-center ${m.is_current ? 'font-extrabold text-[#1D72B8] dark:text-[#60A5FA]' : 'text-slate-400'}`}>
                      {m.total > 0 ? formatCurrency(m.total) : '—'}
                    </span>
                    <div className="w-full max-w-[28px] h-16 flex items-end justify-center">
                      <div
                        className={`w-full rounded-t-xl transition-all duration-500 ${
                          m.is_current
                            ? 'bg-[#1D72B8] shadow-sm'
                            : 'bg-slate-200 dark:bg-white/15 group-hover:bg-sky-300'
                        }`}
                        style={{ height: `${heightPct}%` }}
                      />
                    </div>
                    <span className={`text-[10px] font-bold ${m.is_current ? 'text-[#1D72B8] dark:text-[#60A5FA]' : 'text-slate-500 dark:text-slate-400'}`}>
                      {m.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================
          2. CATEGORIES VIEW
         ======================================================== */}
      {activeTab === 'category' && (
        <div className="space-y-3 animate-tab-content">
          <div className="flex items-center justify-between gap-2 bg-white dark:bg-[#111B2E] px-3.5 py-2.5 rounded-2xl border border-slate-200/80 dark:border-white/10 shadow-xs">
            <span className="text-xs font-bold text-[#0B1220] dark:text-white">
              {sortedCategories.length} Active Categories
            </span>
            <button
              type="button"
              onClick={() => setCatSortBy((s) => (s === 'amount' ? 'count' : 'amount'))}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-100 dark:bg-white/10 text-[11px] font-bold text-[#1D72B8] dark:text-[#60A5FA] cursor-pointer"
            >
              <ArrowDownUp size={12} />
              <span>{catSortBy === 'amount' ? 'By Amount' : 'By Count'}</span>
            </button>
          </div>

          {sortedCategories.length === 0 ? (
            <div className="bg-white dark:bg-[#111B2E] rounded-2xl p-8 text-center text-xs text-slate-400 border border-slate-200/80 dark:border-white/10">
              No category spending for {formatMonthName(selectedMonth)}.
            </div>
          ) : (
            <div className="space-y-2">
              {sortedCategories.map((cat, idx) => {
                const catName = cat.name || cat.category || 'Other';
                const catTotal = parseFloat(cat.total || cat.amount || 0);
                const txs = cat.count || cat.tx_count || 0;
                return (
                  <button
                    key={catName + idx}
                    type="button"
                    onClick={() => onSelectCategory && onSelectCategory(catName)}
                    className="w-full text-left bg-white dark:bg-[#111B2E] p-3.5 rounded-2xl border border-slate-200/80 dark:border-white/10 hover:border-[#1D72B8]/50 shadow-xs space-y-2 transition-all cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                          style={{ backgroundColor: `${cat.color || '#1D72B8'}18` }}
                        >
                          <CategoryIcon name={catName} icon={cat.icon} color={cat.color} size={17} />
                        </div>
                        <div className="min-w-0">
                          <span className="text-xs sm:text-sm font-bold text-[#0B1220] dark:text-white block truncate">
                            {catName}
                          </span>
                          <span className="text-[10.5px] text-slate-400">
                            {txs} {txs === 1 ? 'transaction' : 'transactions'}
                          </span>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="text-xs sm:text-sm font-extrabold text-[#0B1220] dark:text-white tabular-nums block">
                          {formatCurrency(catTotal)}
                        </span>
                        <span className="text-[10.5px] font-bold text-[#1D72B8] dark:text-[#60A5FA]">
                          {cat.percentage}%
                        </span>
                      </div>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-slate-100 dark:bg-white/10 overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${Math.min(100, parseFloat(cat.percentage) || 0)}%`,
                          backgroundColor: cat.color || '#1D72B8'
                        }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ========================================================
          3. PAYMENT CHANNELS VIEW
         ======================================================== */}
      {activeTab === 'payment' && (
        <div className="space-y-4 animate-tab-content">
          {payment_breakdown.length === 0 ? (
            <div className="bg-white dark:bg-[#111B2E] rounded-2xl p-8 text-center text-xs text-slate-400 border border-slate-200/80 dark:border-white/10">
              No payment channel data for {formatMonthName(selectedMonth)}.
            </div>
          ) : (
            <>
              <div className="bg-white dark:bg-[#111B2E] rounded-2xl p-4 border border-slate-200/80 dark:border-white/10 shadow-xs space-y-2.5">
                <div className="flex items-center justify-between text-xs font-bold text-[#0B1220] dark:text-white">
                  <span>Channel Distribution</span>
                  <span className="text-slate-400 font-semibold">{payment_breakdown.length} channels</span>
                </div>
                <div className="w-full h-3.5 rounded-full overflow-hidden flex bg-slate-100 dark:bg-white/5 gap-0.5">
                  {payment_breakdown.map((pm, idx) => (
                    <div
                      key={(pm.payment_mode || pm.mode) + idx}
                      className="h-full first:rounded-l-full last:rounded-r-full"
                      style={{
                        width: `${Math.max(4, parseFloat(pm.percentage) || 0)}%`,
                        backgroundColor: CHANNEL_COLORS[idx % CHANNEL_COLORS.length]
                      }}
                    />
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {payment_breakdown.map((pm, idx) => {
                  const pmMode = pm.payment_mode || pm.mode || 'UPI';
                  const pmTotal = parseFloat(pm.total || pm.amount || 0);
                  const txs = pm.count || pm.tx_count || 0;
                  const avgTicket = txs > 0 ? pmTotal / txs : 0;
                  const color = CHANNEL_COLORS[idx % CHANNEL_COLORS.length];
                  return (
                    <div
                      key={pmMode + idx}
                      className="bg-white dark:bg-[#111B2E] p-4 rounded-2xl border border-slate-200/80 dark:border-white/10 shadow-xs space-y-2"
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
                        <span>{txs} {txs === 1 ? 'txn' : 'txns'}</span>
                        <span className="tabular-nums">Avg {formatCurrency(avgTicket)}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      )}

      {/* ========================================================
          4. ANNUAL VIEW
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

          <div className="dark-matte-card rounded-3xl p-5 text-white space-y-3 shadow-lg">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-sky-300/90">
                {selectedYear} Annual Total
              </span>
              <div className="text-3xl font-black tabular-nums mt-0.5">
                {loadingYearly ? '...' : formatCurrency(yearlyData?.total_spent || 0)}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-white/10">
              <div className="rounded-2xl bg-white/[0.06] px-3 py-2">
                <span className="text-[10px] text-slate-400 block">Monthly Average</span>
                <span className="text-xs sm:text-sm font-extrabold text-sky-300 tabular-nums">
                  {loadingYearly ? '...' : formatCurrency(yearlyData?.monthly_average || 0)}
                </span>
              </div>
              <div className="rounded-2xl bg-white/[0.06] px-3 py-2">
                <span className="text-[10px] text-slate-400 block">Peak Month</span>
                <span className="text-xs sm:text-sm font-extrabold text-rose-300">
                  {yearlyData?.highest_month?.label || '—'}
                </span>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-[#111B2E] rounded-2xl p-4 border border-slate-200/80 dark:border-white/10 shadow-xs space-y-3">
            <h3 className="text-sm font-extrabold text-[#0B1220] dark:text-white">
              Month-by-Month ({selectedYear})
            </h3>
            <div className="grid grid-cols-12 gap-1 items-end h-32 pt-2">
              {(yearlyData?.months_data || []).map((m) => (
                <div key={m.label} className="flex flex-col items-center justify-end h-full gap-1.5">
                  <div className="w-full max-w-[20px] h-24 flex items-end">
                    <div
                      title={`${m.label}: ${formatCurrency(m.total)}`}
                      className="w-full rounded-t-md bg-gradient-to-t from-[#0F172A] to-[#0EA5E9]"
                      style={{ height: `${Math.max(m.height_percent, 5)}%` }}
                    />
                  </div>
                  <span className="text-[9px] font-bold text-slate-500 dark:text-slate-400">
                    {m.label}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white dark:bg-[#111B2E] rounded-2xl p-4 border border-slate-200/80 dark:border-white/10 shadow-xs space-y-2.5">
            <h3 className="text-sm font-extrabold text-[#0B1220] dark:text-white">
              Annual Categories ({selectedYear})
            </h3>
            <div className="divide-y divide-slate-100 dark:divide-white/5">
              {(yearlyData?.category_breakdown || []).map((cat, idx) => (
                <button
                  key={cat.category + idx}
                  type="button"
                  onClick={() => onSelectCategory && onSelectCategory(cat.category)}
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
