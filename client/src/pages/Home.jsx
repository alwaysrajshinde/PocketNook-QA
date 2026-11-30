import React, { useState, useEffect, useMemo } from 'react';
import {
  Calendar, Plus, ChevronRight, Receipt, RotateCcw,
  FileText, Eye, EyeOff, Wallet, ArrowDownLeft, ArrowUpRight
} from 'lucide-react';
import CategoryIcon from '../components/CategoryIcon';
import CustomDropdown from '../components/CustomDropdown';
import SpeedChips from '../components/SpeedChips';
import { useToast } from '../context/ToastContext';
import { useLanguage } from '../context/LanguageContext';

export default function Home({
  dashboardData,
  categories = [],
  onQuickAddExpense,
  onEditTransaction,
  onViewAllCategories,
  onViewAllTransactions,
  onSetBudget,
  formatCurrency
}) {
  const { showToast } = useToast();
  const { t } = useLanguage();

  const [quickAmount, setQuickAmount] = useState('');
  const [quickCategory, setQuickCategory] = useState(categories[0]?.name || 'Food & Dining');
  const [quickDate, setQuickDate] = useState(dashboardData?.today_date || new Date().toISOString().slice(0, 10));
  const [quickDesc, setQuickDesc] = useState('');
  const [quickIsRefund, setQuickIsRefund] = useState(false);
  const [quickSaving, setQuickSaving] = useState(false);
  const [quickSuccess, setQuickSuccess] = useState(false);

  const [hideAmounts, setHideAmounts] = useState(() => {
    try {
      return localStorage.getItem('expense_tracker_hide_amounts') === 'true';
    } catch (e) {
      return false;
    }
  });

  const toggleHideAmounts = () => {
    const next = !hideAmounts;
    setHideAmounts(next);
    try {
      localStorage.setItem('expense_tracker_hide_amounts', String(next));
      window.dispatchEvent(new Event('expense_tracker_hide_amounts_changed'));
    } catch (e) {}
  };

  useEffect(() => {
    const handleSync = () => {
      try {
        setHideAmounts(localStorage.getItem('expense_tracker_hide_amounts') === 'true');
      } catch (e) {}
    };
    window.addEventListener('expense_tracker_hide_amounts_changed', handleSync);
    window.addEventListener('storage', handleSync);
    return () => {
      window.removeEventListener('expense_tracker_hide_amounts_changed', handleSync);
      window.removeEventListener('storage', handleSync);
    };
  }, []);

  const maskAmount = (val) => {
    if (hideAmounts) return '₹ ••••••';
    return formatCurrency(val);
  };

  const recentTxs = dashboardData?.recent_transactions || [];

  const weeklyBars = useMemo(() => {
    const dayLabels = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
    const totals = [0, 0, 0, 0, 0, 0, 0];
    const now = new Date();
    const todayMonIdx = (now.getDay() + 6) % 7;
    const weekStart = new Date(now);
    weekStart.setHours(0, 0, 0, 0);
    weekStart.setDate(now.getDate() - todayMonIdx);

    (recentTxs || []).forEach((tx) => {
      if (!tx.date || tx.is_refund || tx.amount < 0) return;
      const d = new Date(tx.date);
      if (Number.isNaN(d.getTime())) return;
      d.setHours(0, 0, 0, 0);
      const diffDays = Math.floor((d - weekStart) / (1000 * 60 * 60 * 24));
      if (diffDays >= 0 && diffDays < 7) {
        totals[diffDays] += Math.abs(parseFloat(tx.amount) || 0);
      }
    });

    const maxVal = Math.max(...totals, 1);
    return dayLabels.map((label, i) => ({
      label,
      total: totals[i],
      pct: totals[i] > 0 ? Math.max(18, Math.round((totals[i] / maxVal) * 100)) : 12,
      isToday: i === todayMonIdx
    }));
  }, [recentTxs]);

  if (!dashboardData) {
    return (
      <div className="flex items-center justify-center p-12 text-slate-400 text-sm">
        Loading overview...
      </div>
    );
  }

  const {
    budget = 0,
    total_spent = 0,
    remaining_budget = 0,
    percent_spent = 0,
    today_spent = 0,
    week_spent = 0,
    top_categories = [],
    recent_transactions = []
  } = dashboardData;

  const percentSpentVal = Math.round(percent_spent * 10) / 10;
  const isOverBudget = budget > 0 && remaining_budget < 0;

  const handleQuickSubmit = async (e) => {
    e.preventDefault();
    if (!quickAmount || isNaN(parseFloat(quickAmount)) || parseFloat(quickAmount) <= 0) {
      showToast('Please enter a valid amount', 'warning');
      return;
    }

    try {
      setQuickSaving(true);
      await onQuickAddExpense({
        amount: parseFloat(quickAmount),
        category: quickCategory,
        payment_mode: 'UPI',
        date: quickDate,
        description: quickDesc,
        is_refund: quickIsRefund
      });
      setQuickAmount('');
      setQuickDesc('');
      setQuickSuccess(true);
      showToast('Transaction added successfully', 'success');
      setTimeout(() => setQuickSuccess(false), 2000);
    } catch (err) {
      showToast(err.message || 'Failed to add transaction', 'error');
    } finally {
      setQuickSaving(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-5 pb-8">
      {/* Clean 2-Column Finora + Reference Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* LEFT COLUMN (7 cols): Dark Matte Hero + Weekly Spending + Recent Transactions */}
        <div className="lg:col-span-7 space-y-5">
          {/* 1. Dark Matte Hero Card */}
          <section className="dark-matte-card rounded-3xl p-6 text-white space-y-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-medium text-slate-300">
                <Wallet size={16} className="text-blue-400" />
                <span>{budget > 0 ? t('remainingBudget', 'Remaining Budget') : t('thisMonthSpend', 'This Month Spend')}</span>
              </div>
              <button
                type="button"
                onClick={onSetBudget}
                className="text-xs font-semibold text-blue-300 hover:text-white transition-colors cursor-pointer"
              >
                {budget > 0 ? 'Edit Budget' : '+ Set Budget'}
              </button>
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-3">
                <span className="text-4xl font-extrabold tracking-tight tabular-nums">
                  {budget > 0
                    ? (isOverBudget ? `-${maskAmount(Math.abs(remaining_budget))}` : maskAmount(remaining_budget))
                    : maskAmount(total_spent)}
                </span>
                <button
                  type="button"
                  onClick={toggleHideAmounts}
                  data-testid="toggle-hide-amounts"
                  aria-label={hideAmounts ? 'Show amounts' : 'Hide amounts'}
                  className="p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white transition-colors cursor-pointer"
                >
                  {hideAmounts ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>

              {budget > 0 && (
                <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                  isOverBudget ? 'bg-rose-500/20 text-rose-300' : 'bg-emerald-500/20 text-emerald-300'
                }`}>
                  {isOverBudget ? `Over budget (${percentSpentVal}%)` : `${percentSpentVal}% of budget used`}
                </span>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                onClick={onSetBudget}
                className="text-left rounded-2xl bg-white/[0.07] hover:bg-white/[0.11] border border-white/10 p-3.5 transition-colors cursor-pointer"
              >
                <div className="flex items-center justify-between text-xs text-slate-300 mb-1">
                  <span className="flex items-center gap-1.5">
                    <ArrowDownLeft size={13} className="text-emerald-400" />
                    {t('monthlyBudget', 'Budget')}
                  </span>
                  <ChevronRight size={14} className="text-slate-500" />
                </div>
                <span className="text-base font-bold text-white tabular-nums block truncate">
                  {budget > 0 ? maskAmount(budget) : 'Not set'}
                </span>
              </button>

              <button
                type="button"
                onClick={onViewAllTransactions}
                className="text-left rounded-2xl bg-white/[0.07] hover:bg-white/[0.11] border border-white/10 p-3.5 transition-colors cursor-pointer"
              >
                <div className="flex items-center justify-between text-xs text-slate-300 mb-1">
                  <span className="flex items-center gap-1.5">
                    <ArrowUpRight size={13} className="text-rose-400" />
                    {t('spent', 'Expenses')}
                  </span>
                  <ChevronRight size={14} className="text-slate-500" />
                </div>
                <span className="text-base font-bold text-white tabular-nums block truncate">
                  {maskAmount(total_spent)}
                </span>
              </button>
            </div>
          </section>

          {/* 2. Weekly Spending Mini-Bar Card */}
          <section className="bg-white dark:bg-[#111B2E] rounded-2xl p-5 border border-slate-200/80 dark:border-white/10 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                {t('spending', 'Spending')}
              </span>
              <span className="px-3 py-1 rounded-full bg-slate-100 dark:bg-white/10 text-xs font-semibold text-slate-700 dark:text-slate-200">
                {t('thisWeek', 'This Week')}
              </span>
            </div>

            <div className="flex items-end justify-between gap-6">
              <div className="space-y-1">
                <div className="text-3xl font-extrabold text-[#0B1220] dark:text-white tracking-tight tabular-nums">
                  {maskAmount(week_spent)}
                </div>
                <span className="text-xs font-semibold text-[#1D72B8] dark:text-blue-400 block">
                  {t('today', 'Today')}: {maskAmount(today_spent)}
                </span>
              </div>

              <div className="flex items-end gap-2.5 h-14 pb-0.5">
                {weeklyBars.map((bar, idx) => (
                  <div key={idx} className="flex flex-col items-center gap-1">
                    <div className="w-3 h-10 flex items-end">
                      <div
                        className={`w-full rounded-full transition-all ${
                          bar.isToday
                            ? 'bg-[#1D72B8] dark:bg-blue-400'
                            : bar.total > 0
                            ? 'bg-blue-200 dark:bg-blue-900/60'
                            : 'bg-slate-200/80 dark:bg-white/10'
                        }`}
                        style={{ height: `${bar.pct}%` }}
                      />
                    </div>
                    <span className={`text-[10px] font-semibold leading-none ${
                      bar.isToday ? 'text-[#1D72B8] dark:text-blue-400' : 'text-slate-400'
                    }`}>
                      {bar.label}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* 3. Recent Transactions Card List (Clean, Simple) */}
          <section className="space-y-2.5">
            <div className="flex items-center justify-between px-1">
              <h2 className="text-sm font-bold text-[#0B1220] dark:text-white">
                {t('recentTransactions', 'Recent Transactions')}
              </h2>
              <button
                type="button"
                onClick={onViewAllTransactions}
                className="text-xs font-semibold text-[#1D72B8] dark:text-blue-400 hover:underline flex items-center gap-0.5 cursor-pointer"
              >
                <span>{t('seeAll', 'See all')}</span>
                <ChevronRight size={14} />
              </button>
            </div>

            {recent_transactions && recent_transactions.length > 0 ? (
              <div className="bg-white dark:bg-[#111B2E] rounded-2xl border border-slate-200/80 dark:border-white/10 shadow-xs divide-y divide-slate-100 dark:divide-white/5 overflow-hidden">
                {recent_transactions.slice(0, 5).map((tx) => {
                  const isCredit = tx.is_refund || tx.amount < 0;
                  return (
                    <button
                      key={tx.id}
                      type="button"
                      onClick={() => onEditTransaction && onEditTransaction(tx)}
                      className="w-full text-left px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-slate-50/70 dark:hover:bg-white/5 transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
                          style={{ backgroundColor: `${tx.color || '#1D72B8'}15` }}
                        >
                          <CategoryIcon name={tx.category} icon={tx.icon} color={tx.color || '#1D72B8'} size={17} />
                        </div>
                        <div className="min-w-0">
                          <span className="text-sm font-semibold text-[#0B1220] dark:text-white block truncate">
                            {tx.description || tx.category}
                          </span>
                          <span className="text-[11px] text-slate-400 block truncate">
                            {tx.date ? new Date(tx.date).toLocaleDateString('default', { day: 'numeric', month: 'short' }) : 'Today'} · {tx.category} · {tx.payment_mode || 'UPI'}
                          </span>
                        </div>
                      </div>
                      <span className={`text-sm font-bold tabular-nums flex-shrink-0 ${
                        isCredit ? 'text-emerald-600 dark:text-emerald-400' : 'text-[#0B1220] dark:text-white'
                      }`}>
                        {isCredit ? `+${maskAmount(Math.abs(tx.amount))}` : maskAmount(tx.amount)}
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="bg-white dark:bg-[#111B2E] rounded-2xl p-8 border border-slate-200/80 dark:border-white/10 text-center text-xs text-slate-400">
                No transactions recorded for this month yet.
              </div>
            )}
          </section>
        </div>

        {/* RIGHT COLUMN (5 cols): Speed Chips + Quick Add + Top Categories */}
        <div className="lg:col-span-5 space-y-5">
          <SpeedChips
            onQuickAdd={onQuickAddExpense}
            categories={categories}
            formatCurrency={formatCurrency}
          />

          {/* Quick Add Transaction */}
          <div className="bg-white dark:bg-[#111B2E] rounded-2xl p-5 border border-slate-200/80 dark:border-white/10 shadow-xs space-y-3.5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#0B1220] dark:text-white">
                Quick Add
              </h3>
              <div className="flex bg-slate-100 dark:bg-white/10 p-0.5 rounded-full text-[11px] font-semibold">
                <button
                  type="button"
                  onClick={() => setQuickIsRefund(false)}
                  className={`flex items-center gap-1 px-3 py-1 rounded-full transition-all cursor-pointer ${
                    !quickIsRefund ? 'bg-[#1D72B8] text-white' : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <Receipt size={12} />
                  <span>Expense</span>
                </button>
                <button
                  type="button"
                  onClick={() => setQuickIsRefund(true)}
                  className={`flex items-center gap-1 px-3 py-1 rounded-full transition-all cursor-pointer ${
                    quickIsRefund ? 'bg-emerald-600 text-white' : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <RotateCcw size={12} />
                  <span>Income</span>
                </button>
              </div>
            </div>

            <form onSubmit={handleQuickSubmit} className="space-y-3">
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-bold text-slate-400">₹</span>
                <input
                  type="number"
                  step="any"
                  min="0.01"
                  required
                  placeholder="0"
                  value={quickAmount}
                  onChange={(e) => setQuickAmount(e.target.value)}
                  className="w-full pl-8 pr-4 py-2.5 bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl text-base font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#1D72B8]/40 tabular-nums"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <CustomDropdown
                  value={quickCategory}
                  onChange={(val) => setQuickCategory(val)}
                  options={categories.map((c) => ({
                    value: c.name,
                    label: c.name,
                    color: c.color
                  }))}
                  searchable={true}
                  placeholder="Category"
                  className="w-full"
                />
                <div className="relative">
                  <Calendar size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                  <input
                    type="date"
                    required
                    value={quickDate}
                    onChange={(e) => setQuickDate(e.target.value)}
                    className="w-full pl-8 pr-3 py-2.5 bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl text-xs font-semibold text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-[#1D72B8]/40"
                  />
                </div>
              </div>

              <div className="relative">
                <FileText size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Note (optional)"
                  value={quickDesc}
                  onChange={(e) => setQuickDesc(e.target.value)}
                  className="w-full pl-9 pr-4 py-2.5 bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl text-xs font-medium text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1D72B8]/40"
                />
              </div>

              <button
                type="submit"
                disabled={quickSaving}
                className="w-full py-2.5 px-6 rounded-full bg-[#1D72B8] hover:bg-[#19629E] text-white font-semibold text-xs shadow-xs active:scale-[0.99] transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <Plus size={15} strokeWidth={2.5} />
                <span>{quickSaving ? 'Saving...' : quickSuccess ? '✓ Saved' : 'Save Transaction'}</span>
              </button>
            </form>
          </div>

          {/* Top Categories */}
          {top_categories && top_categories.length > 0 && (
            <div className="bg-white dark:bg-[#111B2E] rounded-2xl p-5 border border-slate-200/80 dark:border-white/10 shadow-xs space-y-3.5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-[#0B1220] dark:text-white">
                  {t('topCategories', 'Top Categories')}
                </h3>
                <button
                  type="button"
                  onClick={onViewAllCategories}
                  className="text-xs font-semibold text-[#1D72B8] dark:text-blue-400 hover:underline flex items-center gap-0.5 cursor-pointer"
                >
                  <span>{t('viewAll', 'View All')}</span>
                  <ChevronRight size={13} />
                </button>
              </div>
              <div className="space-y-3">
                {top_categories.slice(0, 3).map((cat) => (
                  <div key={cat.name} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <CategoryIcon name={cat.name} icon={cat.icon} color={cat.color || '#1D72B8'} size={14} />
                        <span className="font-semibold text-slate-800 dark:text-slate-200">{cat.name}</span>
                      </div>
                      <span className="font-bold text-slate-900 dark:text-white tabular-nums">
                        {maskAmount(cat.amount)} · {cat.percentage}%
                      </span>
                    </div>
                    <div className="w-full bg-slate-100 dark:bg-white/10 h-1.5 rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#1D72B8]"
                        style={{ width: `${Math.min(cat.percentage, 100)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
