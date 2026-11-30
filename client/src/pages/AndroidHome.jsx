import React, { useState, useEffect } from 'react';
import { ChevronRight, Eye, EyeOff, Wallet } from 'lucide-react';
import CategoryIcon from '../components/CategoryIcon';
import { useLanguage } from '../context/LanguageContext';

export default function AndroidHome({
  dashboardData,
  onOpenAddExpense,
  onViewAllTransactions,
  onSetBudget,
  onEditTransaction,
  formatCurrency
}) {
  const { t } = useLanguage();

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

  return (
    <div className="space-y-5 px-4 pb-4 pt-2">
      {/* 1. OPEN HERO (Exact Reference Screen 1) */}
      <section className="pt-2 pb-1 text-center space-y-1.5">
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

        <div className="text-[40px] font-extrabold text-[#0B1220] dark:text-white tracking-tight tabular-nums leading-tight">
          {maskAmount(total_spent)}
        </div>

        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
          {budget > 0
            ? `${percentSpentVal}% of ${maskAmount(budget)} budget`
            : 'No monthly budget set'}
        </p>
      </section>

      {/* 2. CLEAN WHITE REMAINING BUDGET CARD (Exact Reference Screen 1 Wallet Card) */}
      <button
        type="button"
        onClick={onSetBudget}
        className="w-full bg-white dark:bg-[#111B2E] rounded-2xl px-4 py-3.5 border border-slate-200/80 dark:border-white/10 shadow-xs flex items-center justify-between gap-3 hover:border-blue-300/80 transition-colors cursor-pointer"
      >
        <div className="flex items-center gap-3 min-w-0">
          <Wallet size={18} strokeWidth={1.8} className="text-slate-600 dark:text-blue-400 flex-shrink-0" />
          <span className="text-sm font-semibold text-[#0B1220] dark:text-white truncate">
            {budget > 0 ? t('remainingBudget', 'Remaining Budget') : t('monthlyBudget', 'Set Budget')}
          </span>
        </div>

        <div className="flex items-center gap-1.5 flex-shrink-0">
          <span className={`text-sm font-bold tabular-nums ${
            isOverBudget ? 'text-rose-600 dark:text-rose-400' : 'text-[#0B1220] dark:text-white'
          }`}>
            {budget > 0 ? (isOverBudget ? `-${maskAmount(Math.abs(remaining_budget))}` : maskAmount(remaining_budget)) : 'Set'}
          </span>
          <ChevronRight size={15} className="text-slate-400" />
        </div>
      </button>

      {/* 3. RECENT TRANSACTIONS (Exact Reference Screen 1 Individual White Cards) */}
      <section className="space-y-2.5">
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
