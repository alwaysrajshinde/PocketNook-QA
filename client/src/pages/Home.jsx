import React, { useState, useEffect } from 'react';
import {
  Calendar, Plus, ChevronRight, Receipt, RotateCcw,
  FileText, Eye, EyeOff, Wallet, Zap
} from 'lucide-react';
import CategoryIcon from '../components/CategoryIcon';
import CustomDropdown from '../components/CustomDropdown';
import { useToast } from '../context/ToastContext';
import { useLanguage } from '../context/LanguageContext';
import useCountUp from '../hooks/useCountUp';

const DEFAULT_CHIPS = [
  { id: 'sc_chai', label: 'Chai', icon: '☕', amount: 20, category: 'Food & Dining', paymentMode: 'UPI' },
  { id: 'sc_lunch', label: 'Lunch', icon: '🍱', amount: 120, category: 'Food & Dining', paymentMode: 'UPI' },
  { id: 'sc_auto', label: 'Auto', icon: '🛺', amount: 50, category: 'Transportation', paymentMode: 'Cash' },
  { id: 'sc_milk', label: 'Milk', icon: '🥛', amount: 35, category: 'Groceries', paymentMode: 'UPI' },
  { id: 'sc_snacks', label: 'Snacks', icon: '🥪', amount: 60, category: 'Food & Dining', paymentMode: 'UPI' }
];

export default function Home({
  dashboardData,
  categories = [],
  selectedMonth,
  onQuickAddExpense,
  onViewAllCategories,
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

  const animatedTotalSpent = useCountUp(dashboardData?.total_spent || 0, 520);
  const animatedRemainingBudget = useCountUp(Math.abs(dashboardData?.remaining_budget || 0), 560);
  const [loggingChipId, setLoggingChipId] = useState(null);

  const [hideAmounts, setHideAmounts] = useState(() => {
    try {
      return localStorage.getItem('expense_tracker_hide_amounts') === 'true';
    } catch (e) {
      return false;
    }
  });

  const speedChips = (() => {
    try {
      const stored = localStorage.getItem('expense_tracker_speed_chips');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {}
    return DEFAULT_CHIPS;
  })();

  const handleQuickChip = async (chip) => {
    if (loggingChipId || !onQuickAddExpense) return;
    try {
      setLoggingChipId(chip.id);
      await onQuickAddExpense({
        amount: chip.amount,
        description: chip.label,
        category: chip.category || 'Food & Dining',
        payment_mode: chip.paymentMode || 'UPI',
        date: new Date().toISOString().slice(0, 10),
        is_refund: false
      });
      showToast(`Logged ${chip.icon} ${chip.label} ${formatCurrency(chip.amount)}`, 'success');
    } catch (err) {
      showToast(err.message || 'Failed to log expense', 'error');
    } finally {
      setLoggingChipId(null);
    }
  };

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
    top_categories = []
  } = dashboardData;

  const percentSpentVal = Math.round(percent_spent * 10) / 10;
  const isOverBudget = budget > 0 && remaining_budget < 0;

  const now = new Date();
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const daysLeft = Math.max(1, daysInMonth - now.getDate() + 1);
  const dailySafePace = budget > 0 && remaining_budget > 0 ? Math.round(remaining_budget / daysLeft) : 0;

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
    <div className="space-y-5 pb-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* LEFT COLUMN (7 cols): Reference Clean Stack + PocketNook Touch */}
        <div className="lg:col-span-7 space-y-4">
          {/* 1. Open Atmospheric Hero + Daily Safe-Pace Pill */}
          <section className="soft-blue-atmosphere rounded-3xl p-6 border border-slate-200/70 dark:border-white/10 text-center space-y-2">
            <div className="inline-flex items-center justify-center gap-1.5">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                {t('thisMonthSpend', 'This Month Spend')}
              </span>
              <button
                type="button"
                onClick={toggleHideAmounts}
                data-testid="toggle-hide-amounts"
                aria-label={hideAmounts ? 'Show amounts' : 'Hide amounts'}
                className="p-0.5 text-slate-400 hover:text-slate-700 dark:hover:text-white transition-colors cursor-pointer"
              >
                {hideAmounts ? <EyeOff size={14} /> : <Eye size={14} />}
              </button>
            </div>

            <div className="text-4xl sm:text-5xl font-extrabold text-[#0B1220] dark:text-white tracking-tight tabular-nums">
              {maskAmount(animatedTotalSpent)}
            </div>

            <div>
              {budget > 0 ? (
                <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${
                  isOverBudget
                    ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                    : 'bg-white/80 dark:bg-white/10 text-slate-700 dark:text-slate-200'
                }`}>
                  {isOverBudget
                    ? `Over budget by ${maskAmount(Math.abs(remaining_budget))}`
                    : `${maskAmount(dailySafePace)}/day safe pace · ${daysLeft}d left`}
                </span>
              ) : (
                <button
                  type="button"
                  onClick={onSetBudget}
                  className="text-xs font-semibold text-[#1D72B8] dark:text-blue-400 hover:underline cursor-pointer"
                >
                  + Set monthly budget
                </button>
              )}
            </div>
          </section>

          {/* 2. Money-Card Style Remaining Budget Card */}
          <button
            type="button"
            onClick={(e) => onSetBudget && onSetBudget(e.currentTarget.getBoundingClientRect())}
            className="relative overflow-hidden w-full rounded-[24px] p-5 sm:p-6 bg-gradient-to-br from-[#0F1B33] via-[#13284A] to-[#1D5E9E] dark:from-[#F2F6FC] dark:via-[#E3ECF8] dark:to-[#CFE0F5] text-white dark:text-[#0B1220] border border-white/15 dark:border-white/80 shadow-[0_14px_30px_-10px_rgba(15,27,51,0.45)] dark:shadow-[0_12px_28px_-10px_rgba(0,0,0,0.45)] hover:scale-[1.005] active:scale-[0.98] transition-transform duration-150 cursor-pointer text-left space-y-4"
          >
            {/* Subtle metallic card sheen */}
            <div className="pointer-events-none absolute -top-12 -right-12 w-40 h-40 rounded-full bg-white/10 dark:bg-[#1D72B8]/15 blur-2xl" />

            {/* Card Top Row: EMV Chip + Brand + Status */}
            <div className="relative flex items-center justify-between gap-2">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-6 rounded-md bg-gradient-to-br from-amber-200 via-amber-300 to-amber-500/90 border border-white/30 shadow-inner flex items-center justify-center flex-shrink-0">
                  <div className="w-4 h-3 border border-amber-700/35 rounded-[2px]" />
                </div>
                <span className="text-[11px] font-bold tracking-[0.14em] uppercase text-white/75 dark:text-[#0B1220]/65 truncate">
                  {budget > 0 ? t('remainingBudget', 'Remaining Budget') : t('monthlyBudget', 'Monthly Budget')}
                </span>
              </div>

              <div className="flex items-center gap-1.5 flex-shrink-0">
                {budget > 0 && (
                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold backdrop-blur-xs ${
                    isOverBudget
                      ? 'bg-rose-500/25 text-rose-200 dark:bg-rose-500/15 dark:text-rose-700'
                      : percentSpentVal >= 80
                      ? 'bg-amber-400/25 text-amber-100 dark:bg-amber-500/15 dark:text-amber-700'
                      : 'bg-emerald-400/20 text-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-700'
                  }`}>
                    {isOverBudget ? 'Over Limit' : percentSpentVal >= 80 ? 'Near Limit' : 'On Track'}
                  </span>
                )}
                <ChevronRight size={15} className="text-white/60 dark:text-[#0B1220]/50" />
              </div>
            </div>

            {/* Card Middle Row: Balance */}
            <div className="relative flex items-baseline justify-between gap-2">
              <span className={`text-3xl sm:text-4xl font-extrabold tracking-tight tabular-nums ${
                isOverBudget ? 'text-rose-300 dark:text-rose-600' : 'text-white dark:text-[#0B1220]'
              }`}>
                {budget > 0
                  ? (isOverBudget ? `-${maskAmount(animatedRemainingBudget)}` : maskAmount(animatedRemainingBudget))
                  : 'Set Budget'}
              </span>
              {budget > 0 && (
                <span className="text-xs sm:text-sm font-semibold text-white/65 dark:text-[#0B1220]/60 tabular-nums">
                  / {maskAmount(budget)}
                </span>
              )}
            </div>

            {/* Card Bottom Row: Progress + Card Footer */}
            {budget > 0 ? (
              <div className="relative space-y-2 pt-0.5">
                <div className="w-full h-1.5 rounded-full bg-white/15 dark:bg-[#0B1220]/12 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      percentSpentVal >= 100
                        ? 'bg-rose-400 dark:bg-rose-500'
                        : percentSpentVal >= 80
                        ? 'bg-amber-300 dark:bg-amber-500'
                        : 'bg-sky-300 dark:bg-[#1D72B8]'
                    }`}
                    style={{ width: `${Math.min(percentSpentVal, 100)}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-[11px] font-semibold text-white/70 dark:text-[#0B1220]/60">
                  <span className="font-mono tracking-wider">•••• {selectedMonth || 'BUDGET'}</span>
                  <span className="tabular-nums">
                    {percentSpentVal}% used · {Math.max(0, Math.round((100 - percentSpentVal) * 10) / 10)}% left
                  </span>
                </div>
              </div>
            ) : (
              <div className="relative flex items-center justify-between text-xs font-semibold text-white/75 dark:text-[#0B1220]/65">
                <span className="font-mono tracking-wider">•••• POCKETNOOK</span>
                <span>Tap to configure limit</span>
              </div>
            )}
          </button>

          {/* 3. Today & This Week Compact Strip */}
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-white dark:bg-[#111B2E] rounded-2xl px-4 py-3 border border-slate-200/80 dark:border-white/10 shadow-xs flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">{t('today', 'Today')}</span>
              <span className="text-sm font-bold text-[#0B1220] dark:text-white tabular-nums">{maskAmount(today_spent)}</span>
            </div>
            <div className="bg-white dark:bg-[#111B2E] rounded-2xl px-4 py-3 border border-slate-200/80 dark:border-white/10 shadow-xs flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">{t('thisWeek', 'This Week')}</span>
              <span className="text-sm font-bold text-[#0B1220] dark:text-white tabular-nums">{maskAmount(week_spent)}</span>
            </div>
          </div>

          {/* 4. Where Your Money Went (Top Spending Categories Insight) */}
          <section className="space-y-2.5 pt-1">
            <div className="flex items-center justify-between px-0.5">
              <h2 className="text-sm font-bold text-[#0B1220] dark:text-white">
                {t('topCategories', 'Where Your Money Went')}
              </h2>
              <button
                type="button"
                onClick={onViewAllCategories}
                className="text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-[#1D72B8] dark:hover:text-blue-400 transition-colors cursor-pointer"
              >
                {t('manage', 'Manage')}
              </button>
            </div>

            {top_categories && top_categories.length > 0 ? (
              <div className="space-y-2">
                {top_categories.slice(0, 4).map((cat) => (
                  <div
                    key={cat.name}
                    className="bg-white dark:bg-[#111B2E] rounded-2xl p-3.5 border border-slate-200/80 dark:border-white/10 shadow-xs space-y-2"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0"
                          style={{ backgroundColor: `${cat.color || '#1D72B8'}15` }}
                        >
                          <CategoryIcon name={cat.name} icon={cat.icon} color={cat.color || '#1D72B8'} size={17} />
                        </div>
                        <div className="min-w-0">
                          <span className="text-sm font-semibold text-[#0B1220] dark:text-white block truncate">
                            {cat.name}
                          </span>
                          <span className="text-[11px] text-slate-400 block">
                            {cat.percentage}% of spending
                          </span>
                        </div>
                      </div>
                      <span className="text-sm font-bold text-[#0B1220] dark:text-white tabular-nums flex-shrink-0">
                        {maskAmount(cat.amount)}
                      </span>
                    </div>

                    <div className="w-full h-1.5 rounded-full bg-slate-100 dark:bg-white/10 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#1D72B8] transition-all duration-500"
                        style={{ width: `${Math.min(cat.percentage, 100)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="bg-white dark:bg-[#111B2E] rounded-2xl p-8 border border-slate-200/80 dark:border-white/10 text-center text-xs text-slate-400">
                No spending recorded for this month yet.
              </div>
            )}
          </section>
        </div>

        {/* RIGHT COLUMN (5 cols): Slim Speed Chips + Quick Add */}
        <div className="lg:col-span-5 space-y-4">
          {/* Slim 1-Tap Speed Chips Strip */}
          <div className="flex items-center gap-2 overflow-x-auto py-0.5 scrollbar-none" data-testid="speed-chips-strip">
            <div className="w-7 h-7 rounded-full bg-white dark:bg-[#111B2E] border border-slate-200/80 dark:border-white/10 flex items-center justify-center flex-shrink-0 text-[#1D72B8] dark:text-blue-400 shadow-xs" title="1-Tap Quick Log">
              <Zap size={12} strokeWidth={2.4} />
            </div>
            {speedChips.slice(0, 5).map((chip) => (
              <button
                key={chip.id}
                type="button"
                disabled={Boolean(loggingChipId)}
                onClick={() => handleQuickChip(chip)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white dark:bg-[#111B2E] border border-slate-200/80 dark:border-white/10 hover:border-[#1D72B8] text-xs font-semibold text-[#0B1220] dark:text-white shadow-xs flex-shrink-0 cursor-pointer active:scale-95 transition-all"
              >
                <span className="text-xs">{chip.icon}</span>
                <span>{chip.label}</span>
                <span className="text-[11px] font-bold text-[#1D72B8] dark:text-blue-400 tabular-nums">
                  {loggingChipId === chip.id ? '...' : formatCurrency(chip.amount)}
                </span>
              </button>
            ))}
          </div>

          {/* Quick Add */}
          <div className="bg-white dark:bg-[#111B2E] rounded-2xl p-5 border border-slate-200/80 dark:border-white/10 shadow-xs space-y-3.5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#0B1220] dark:text-white">Quick Add</h3>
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
        </div>
      </div>
    </div>
  );
}
