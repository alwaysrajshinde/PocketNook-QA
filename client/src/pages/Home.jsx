import React, { useState, useEffect } from 'react';
import {
  Calendar, Plus, ChevronRight, Receipt, RotateCcw,
  FileText, Eye, EyeOff, Wallet
} from 'lucide-react';
import CategoryIcon from '../components/CategoryIcon';
import CustomDropdown from '../components/CustomDropdown';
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
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* LEFT COLUMN (7 cols): Reference Screen 1 Clean Stack */}
        <div className="lg:col-span-7 space-y-4">
          {/* 1. Open Atmospheric Spend Hero */}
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
              {maskAmount(total_spent)}
            </div>

            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {budget > 0
                ? `${percentSpentVal}% of ${maskAmount(budget)} budget`
                : 'No monthly budget set'}
            </p>
          </section>

          {/* 2. Clean White Remaining Budget Card */}
          <button
            type="button"
            onClick={onSetBudget}
            className="w-full bg-white dark:bg-[#111B2E] rounded-2xl px-5 py-4 border border-slate-200/80 dark:border-white/10 shadow-xs flex items-center justify-between gap-3 hover:border-blue-300/80 transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-3 min-w-0">
              <Wallet size={19} strokeWidth={1.8} className="text-slate-600 dark:text-blue-400 flex-shrink-0" />
              <span className="text-sm font-semibold text-[#0B1220] dark:text-white truncate">
                {budget > 0 ? t('remainingBudget', 'Remaining Budget') : t('monthlyBudget', 'Set Budget')}
              </span>
            </div>

            <div className="flex items-center gap-1.5 flex-shrink-0">
              <span className={`text-base font-bold tabular-nums ${
                isOverBudget ? 'text-rose-600 dark:text-rose-400' : 'text-[#0B1220] dark:text-white'
              }`}>
                {budget > 0 ? (isOverBudget ? `-${maskAmount(Math.abs(remaining_budget))}` : maskAmount(remaining_budget)) : 'Set'}
              </span>
              <ChevronRight size={16} className="text-slate-400" />
            </div>
          </button>

          {/* 3. Recent Transactions */}
          <section className="space-y-2.5 pt-1">
            <div className="flex items-center justify-between px-0.5">
              <h2 className="text-sm font-bold text-[#0B1220] dark:text-white">
                {t('recentTransactions', 'Recent Transactions')}
              </h2>
              <button
                type="button"
                onClick={onViewAllTransactions}
                className="text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-[#1D72B8] dark:hover:text-blue-400 transition-colors cursor-pointer"
              >
                {t('seeAll', 'See All')}
              </button>
            </div>

            {recent_transactions && recent_transactions.length > 0 ? (
              <div className="space-y-2">
                {recent_transactions.slice(0, 5).map((tx) => {
                  const isCredit = tx.is_refund || tx.amount < 0;
                  return (
                    <button
                      key={tx.id}
                      type="button"
                      onClick={() => onEditTransaction && onEditTransaction(tx)}
                      className="w-full text-left bg-white dark:bg-[#111B2E] rounded-2xl p-3.5 border border-slate-200/80 dark:border-white/10 shadow-xs flex items-center justify-between gap-3 hover:border-blue-300/80 transition-all cursor-pointer"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
                          style={{ backgroundColor: `${tx.color || '#1D72B8'}15` }}
                        >
                          <CategoryIcon name={tx.category} icon={tx.icon} color={tx.color || '#1D72B8'} size={18} />
                        </div>
                        <div className="min-w-0">
                          <span className="text-sm font-semibold text-[#0B1220] dark:text-white block truncate">
                            {tx.description || tx.category}
                          </span>
                          <span className="text-[11px] text-slate-400 block truncate">
                            {tx.date ? new Date(tx.date).toLocaleDateString('default', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Today'}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 flex-shrink-0">
                        <span className={`text-sm font-bold tabular-nums ${
                          isCredit ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
                        }`}>
                          {isCredit ? `+${maskAmount(Math.abs(tx.amount))}` : `-${maskAmount(tx.amount)}`}
                        </span>
                        <ChevronRight size={14} className="text-slate-300 dark:text-slate-600" />
                      </div>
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

        {/* RIGHT COLUMN (5 cols): Minimal Quick Add */}
        <div className="lg:col-span-5">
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
