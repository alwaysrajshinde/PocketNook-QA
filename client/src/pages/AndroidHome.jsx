import React, { useState, useEffect } from 'react';
import { ChevronRight, Eye, EyeOff, Wallet, Zap } from 'lucide-react';
import CategoryIcon from '../components/CategoryIcon';
import { useToast } from '../context/ToastContext';
import { useLanguage } from '../context/LanguageContext';

const DEFAULT_CHIPS = [
  { id: 'sc_chai', label: 'Chai', icon: '☕', amount: 20, category: 'Food & Dining', paymentMode: 'UPI' },
  { id: 'sc_lunch', label: 'Lunch', icon: '🍱', amount: 120, category: 'Food & Dining', paymentMode: 'UPI' },
  { id: 'sc_auto', label: 'Auto', icon: '🛺', amount: 50, category: 'Transportation', paymentMode: 'Cash' },
  { id: 'sc_milk', label: 'Milk', icon: '🥛', amount: 35, category: 'Groceries', paymentMode: 'UPI' },
  { id: 'sc_snacks', label: 'Snacks', icon: '🥪', amount: 60, category: 'Food & Dining', paymentMode: 'UPI' }
];

export default function AndroidHome({
  dashboardData,
  onOpenAddExpense,
  onQuickAddExpense,
  onViewAllTransactions,
  onSetBudget,
  onEditTransaction,
  formatCurrency
}) {
  const { t } = useLanguage();
  const { showToast } = useToast();

  const [hideAmounts, setHideAmounts] = useState(() => {
    try {
      return localStorage.getItem('expense_tracker_hide_amounts') === 'true';
    } catch (e) {
      return false;
    }
  });

  const [loggingChipId, setLoggingChipId] = useState(null);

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
    recent_transactions = []
  } = dashboardData;

  const percentSpentVal = Math.round(percent_spent * 10) / 10;
  const isOverBudget = budget > 0 && remaining_budget < 0;

  // PocketNook Daily Safe-Pace calculation
  const now = new Date();
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const daysLeft = Math.max(1, daysInMonth - now.getDate() + 1);
  const dailySafePace = budget > 0 && remaining_budget > 0 ? Math.round(remaining_budget / daysLeft) : 0;

  return (
    <div className="space-y-4 px-4 pb-4 pt-2">
      {/* 1. OPEN ATMOSPHERIC HERO + POCKETNOOK SAFE-PACE PILL */}
      <section className="pt-2 pb-1 text-center space-y-2">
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
            {hideAmounts ? <EyeOff size={13} /> : <Eye size={13} />}
          </button>
        </div>

        <div className="text-[40px] font-extrabold text-[#0B1220] dark:text-white tracking-tight tabular-nums leading-none">
          {maskAmount(total_spent)}
        </div>

        <div>
          {budget > 0 ? (
            <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold ${
              isOverBudget
                ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                : 'bg-white/75 dark:bg-white/10 text-slate-700 dark:text-slate-200'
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

      {/* 2. CLEAN WHITE BUDGET CARD WITH HAIRLINE PROGRESS */}
      <button
        type="button"
        onClick={onSetBudget}
        className="w-full bg-white dark:bg-[#111B2E] rounded-2xl overflow-hidden border border-slate-200/80 dark:border-white/10 shadow-xs hover:border-blue-300/80 transition-colors cursor-pointer text-left"
      >
        <div className="px-4 py-3.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-blue-50 dark:bg-blue-900/30 text-[#1D72B8] dark:text-blue-400 flex items-center justify-center flex-shrink-0">
              <Wallet size={16} strokeWidth={1.9} />
            </div>
            <div className="min-w-0">
              <span className="text-sm font-semibold text-[#0B1220] dark:text-white block truncate">
                {budget > 0 ? t('remainingBudget', 'Remaining Budget') : t('monthlyBudget', 'Set Budget')}
              </span>
              {budget > 0 && (
                <span className="text-[11px] text-slate-400 block">
                  {percentSpentVal}% of {maskAmount(budget)} used
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5 flex-shrink-0">
            <span className={`text-sm font-bold tabular-nums ${
              isOverBudget ? 'text-rose-600 dark:text-rose-400' : 'text-[#0B1220] dark:text-white'
            }`}>
              {budget > 0 ? (isOverBudget ? `-${maskAmount(Math.abs(remaining_budget))}` : maskAmount(remaining_budget)) : 'Set'}
            </span>
            <ChevronRight size={15} className="text-slate-400" />
          </div>
        </div>

        {budget > 0 && (
          <div className="w-full h-[3px] bg-slate-100 dark:bg-white/10">
            <div
              className={`h-full transition-all duration-500 ${
                percentSpentVal >= 100
                  ? 'bg-rose-500'
                  : percentSpentVal >= 80
                  ? 'bg-amber-500'
                  : 'bg-[#1D72B8]'
              }`}
              style={{ width: `${Math.min(percentSpentVal, 100)}%` }}
            />
          </div>
        )}
      </button>

      {/* 3. TODAY & THIS WEEK COMPACT PILL STRIP */}
      <div className="grid grid-cols-2 gap-2.5">
        <div className="bg-white dark:bg-[#111B2E] rounded-2xl px-4 py-2.5 border border-slate-200/80 dark:border-white/10 shadow-xs flex items-center justify-between">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">{t('today', 'Today')}</span>
          <span className="text-xs font-bold text-[#0B1220] dark:text-white tabular-nums">{maskAmount(today_spent)}</span>
        </div>
        <div className="bg-white dark:bg-[#111B2E] rounded-2xl px-4 py-2.5 border border-slate-200/80 dark:border-white/10 shadow-xs flex items-center justify-between">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">{t('thisWeek', 'This Week')}</span>
          <span className="text-xs font-bold text-[#0B1220] dark:text-white tabular-nums">{maskAmount(week_spent)}</span>
        </div>
      </div>

      {/* 4. SLIM 1-TAP SPEED CHIPS STRIP (PocketNook Signature Touch) */}
      <div className="flex items-center gap-2 overflow-x-auto py-0.5 scrollbar-none" data-testid="speed-chips-strip">
        <div className="w-7 h-7 rounded-full bg-white dark:bg-[#111B2E] border border-slate-200/80 dark:border-white/10 flex items-center justify-center flex-shrink-0 text-[#1D72B8] dark:text-blue-400 shadow-xs" title="1-Tap Quick Log">
          <Zap size={12} strokeWidth={2.4} />
        </div>
        {speedChips.slice(0, 6).map((chip) => (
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

      {/* 5. RECENT TRANSACTIONS */}
      <section className="space-y-2.5 pt-0.5">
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
            {recent_transactions.slice(0, 4).map((tx) => {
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
          <div className="bg-white dark:bg-[#111B2E] rounded-2xl p-6 border border-slate-200/80 dark:border-white/10 text-center space-y-2">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              No transactions recorded for this month yet.
            </p>
            <button
              type="button"
              onClick={onOpenAddExpense}
              className="px-4 py-2 rounded-full bg-[#1D72B8] text-white text-xs font-semibold cursor-pointer"
            >
              + Add First Transaction
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
