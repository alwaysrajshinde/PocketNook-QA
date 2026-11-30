import React, { useState, useEffect } from 'react';
import {
  Calendar, Plus, ChevronRight, Receipt, RotateCcw,
  FileText, Eye, EyeOff, Wallet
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
    <div className="space-y-5 pb-6">
      {/* Minimal 2-Column Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* LEFT COLUMN (7 cols): Cool Flagship Main Card + Recent Transactions */}
        <div className="lg:col-span-7 space-y-5">
          <section className="cool-hero-card rounded-3xl p-6 text-white space-y-5">
            <div className="flex items-center justify-between relative z-10">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full hero-pill bg-white/10 text-xs font-semibold text-white">
                <Wallet size={14} className="text-sky-300" />
                <span>{budget > 0 ? t('remainingBudget', 'Remaining Budget') : t('thisMonthSpend', 'Spent This Month')}</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={toggleHideAmounts}
                  data-testid="toggle-hide-amounts"
                  aria-label={hideAmounts ? 'Show amounts' : 'Hide amounts'}
                  className="w-8 h-8 rounded-full hero-pill bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
                >
                  {hideAmounts ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
                <button
                  type="button"
                  onClick={onSetBudget}
                  className="px-3 py-1 rounded-full hero-pill bg-white/10 hover:bg-white/20 text-xs font-semibold text-white transition-colors cursor-pointer"
                >
                  {budget > 0 ? 'Edit Budget' : '+ Set Budget'}
                </button>
              </div>
            </div>

            <div className="space-y-3 relative z-10">
              <div className="flex items-baseline justify-between gap-3">
                <span className="hero-text-main text-4xl font-extrabold tracking-tight tabular-nums text-white">
                  {budget > 0
                    ? (isOverBudget ? `-${maskAmount(Math.abs(remaining_budget))}` : maskAmount(remaining_budget))
                    : maskAmount(total_spent)}
                </span>
                {budget > 0 && (
                  <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${
                    isOverBudget ? 'bg-rose-500/25 text-rose-200' : 'bg-emerald-500/20 text-emerald-300'
                  }`}>
                    {percentSpentVal}% used
                  </span>
                )}
              </div>

              {budget > 0 && (
                <div className="w-full h-2 rounded-full hero-track bg-white/15 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      percentSpentVal >= 100
                        ? 'bg-rose-400'
                        : percentSpentVal >= 80
                        ? 'bg-amber-400'
                        : 'bg-sky-400'
                    }`}
                    style={{ width: `${Math.min(percentSpentVal, 100)}%` }}
                  />
                </div>
              )}
            </div>

            {/* Clean 4-Metric Hairline Strip */}
            <div className="grid grid-cols-4 divide-x divide-white/15 hero-divider pt-3.5 border-t border-white/15 relative z-10">
              <button type="button" onClick={onSetBudget} className="text-left pr-2 cursor-pointer">
                <span className="hero-text-muted text-[11px] text-slate-300 block">{t('monthlyBudget', 'Budget')}</span>
                <span className="hero-text-main text-sm font-bold text-white tabular-nums truncate block mt-0.5">
                  {budget > 0 ? maskAmount(budget) : 'Not set'}
                </span>
              </button>
              <button type="button" onClick={onViewAllTransactions} className="text-left px-3 cursor-pointer">
                <span className="hero-text-muted text-[11px] text-slate-300 block">{t('spent', 'Spent')}</span>
                <span className="hero-text-main text-sm font-bold text-white tabular-nums truncate block mt-0.5">
                  {maskAmount(total_spent)}
                </span>
              </button>
              <div className="text-left px-3">
                <span className="hero-text-muted text-[11px] text-slate-300 block">{t('today', 'Today')}</span>
                <span className="hero-text-main text-sm font-bold text-white tabular-nums truncate block mt-0.5">
                  {maskAmount(today_spent)}
                </span>
              </div>
              <div className="text-left pl-3">
                <span className="hero-text-muted text-[11px] text-slate-300 block">{t('thisWeek', 'This Week')}</span>
                <span className="hero-text-main text-sm font-bold text-white tabular-nums truncate block mt-0.5">
                  {maskAmount(week_spent)}
                </span>
              </div>
            </div>
          </section>

          {/* Recent Transactions */}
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
                {recent_transactions.slice(0, 4).map((tx) => {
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

        {/* RIGHT COLUMN (5 cols): Speed Chips + Quick Add */}
        <div className="lg:col-span-5 space-y-5">
          <SpeedChips
            onQuickAdd={onQuickAddExpense}
            categories={categories}
            formatCurrency={formatCurrency}
          />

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
        </div>
      </div>
    </div>
  );
}
