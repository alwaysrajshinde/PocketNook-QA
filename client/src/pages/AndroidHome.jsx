import React, { useState, useEffect } from 'react';
import {
  ChevronRight, Eye, EyeOff, CalendarClock, Wallet
} from 'lucide-react';
import CategoryIcon from '../components/CategoryIcon';
import SpeedChips from '../components/SpeedChips';
import {
  getRecurringSubscriptions,
  getUpcomingRenewals,
  recordBillPaymentAsExpense
} from '../services/recurringExpensesService';
import { useToast } from '../context/ToastContext';
import { useLanguage } from '../context/LanguageContext';

export default function AndroidHome({
  dashboardData,
  onOpenAddExpense,
  onQuickAddExpense,
  onViewAllTransactions,
  onSetBudget,
  onEditTransaction,
  formatCurrency,
  categories = []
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

  const [upcomingRenewals, setUpcomingRenewals] = useState([]);

  useEffect(() => {
    try {
      const subs = getRecurringSubscriptions();
      const renewals = getUpcomingRenewals(subs, 7);
      setUpcomingRenewals(renewals || []);
    } catch (e) {}
  }, []);

  const handleLogRecurringBill = async (sub) => {
    try {
      await recordBillPaymentAsExpense(sub);
      showToast(`Logged ₹${sub.amount} for ${sub.name}`, 'success');
      const subs = getRecurringSubscriptions();
      setUpcomingRenewals(getUpcomingRenewals(subs, 7));
      window.dispatchEvent(new Event('expense_tracker_updated'));
    } catch (e) {
      showToast('Failed to log recurring bill', 'error');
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
    recent_transactions = []
  } = dashboardData;

  const percentSpentVal = Math.round(percent_spent * 10) / 10;
  const isOverBudget = budget > 0 && remaining_budget < 0;

  return (
    <div className="space-y-4 px-4 pb-4 pt-1">
      {/* ========================================================
          1. COOL FLAGSHIP HERO CARD (Minimal, Glass-Metallic, 3-Metric Strip)
         ======================================================== */}
      <section className="cool-hero-card rounded-3xl p-5 text-white space-y-4">
        {/* Top Bar */}
        <div className="flex items-center justify-between relative z-10">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full hero-pill bg-white/10 text-[11px] font-semibold text-white">
            <Wallet size={12} className="text-sky-300" />
            <span>{budget > 0 ? t('remainingBudget', 'Remaining Budget') : t('thisMonthSpend', 'Spent This Month')}</span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={toggleHideAmounts}
              data-testid="toggle-hide-amounts"
              aria-label={hideAmounts ? 'Show amounts' : 'Hide amounts'}
              className="w-7 h-7 rounded-full hero-pill bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              {hideAmounts ? <EyeOff size={13} /> : <Eye size={13} />}
            </button>
            <button
              type="button"
              onClick={onSetBudget}
              className="px-2.5 py-1 rounded-full hero-pill bg-white/10 hover:bg-white/20 text-[11px] font-semibold text-white transition-colors cursor-pointer"
            >
              {budget > 0 ? 'Budget' : '+ Set'}
            </button>
          </div>
        </div>

        {/* Main Figure + Progress Bar */}
        <div className="space-y-2.5 relative z-10">
          <div className="flex items-baseline justify-between gap-2">
            <span className="hero-text-main text-3xl sm:text-4xl font-extrabold tracking-tight tabular-nums text-white">
              {budget > 0
                ? (isOverBudget ? `-${maskAmount(Math.abs(remaining_budget))}` : maskAmount(remaining_budget))
                : maskAmount(total_spent)}
            </span>
            {budget > 0 && (
              <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                isOverBudget
                  ? 'bg-rose-500/25 text-rose-200'
                  : 'bg-emerald-500/20 text-emerald-300'
              }`}>
                {percentSpentVal}%
              </span>
            )}
          </div>

          {budget > 0 && (
            <div className="w-full h-1.5 rounded-full hero-track bg-white/15 overflow-hidden">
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

        {/* Clean 3-Column Hairline-Divided Metric Strip */}
        <div className="grid grid-cols-3 divide-x divide-white/15 hero-divider pt-3 border-t border-white/15 relative z-10">
          <button type="button" onClick={onSetBudget} className="text-left pr-2 cursor-pointer">
            <span className="hero-text-muted text-[10px] text-slate-300 block">
              {t('monthlyBudget', 'Budget')}
            </span>
            <span className="hero-text-main text-xs sm:text-sm font-bold text-white tabular-nums truncate block mt-0.5">
              {budget > 0 ? maskAmount(budget) : 'Not set'}
            </span>
          </button>

          <button type="button" onClick={onViewAllTransactions} className="text-left px-3 cursor-pointer">
            <span className="hero-text-muted text-[10px] text-slate-300 block">
              {t('spent', 'Spent')}
            </span>
            <span className="hero-text-main text-xs sm:text-sm font-bold text-white tabular-nums truncate block mt-0.5">
              {maskAmount(total_spent)}
            </span>
          </button>

          <div className="text-left pl-3">
            <span className="hero-text-muted text-[10px] text-slate-300 block">
              {t('today', 'Today')}
            </span>
            <span className="hero-text-main text-xs sm:text-sm font-bold text-white tabular-nums truncate block mt-0.5">
              {maskAmount(today_spent)}
            </span>
          </div>
        </div>
      </section>

      {/* ========================================================
          2. SPEED CHIPS (1-Tap Frequent Expenses)
         ======================================================== */}
      <SpeedChips
        onQuickAdd={onQuickAddExpense}
        categories={categories}
        formatCurrency={formatCurrency}
      />

      {/* Upcoming Recurring Bills Alert (Only when due) */}
      {upcomingRenewals.length > 0 && (
        <div
          data-testid="android-upcoming-bills-banner"
          className="rounded-2xl bg-white dark:bg-[#111B2E] border border-amber-200 dark:border-amber-500/30 p-3.5 flex items-center justify-between gap-2 text-xs shadow-xs"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-amber-50 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400 flex items-center justify-center flex-shrink-0">
              <CalendarClock size={15} />
            </div>
            <div className="min-w-0">
              <span className="font-semibold text-slate-900 dark:text-white truncate block">
                {upcomingRenewals[0].name} ({formatCurrency(upcomingRenewals[0].amount)})
              </span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400 block truncate">
                Due in {upcomingRenewals[0].daysRemaining}d · {upcomingRenewals[0].nextDueDate}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => handleLogRecurringBill(upcomingRenewals[0])}
            data-testid="android-log-recurring-bill-btn"
            className="px-3 py-1.5 rounded-full bg-[#1D72B8] text-white font-semibold text-[11px] flex-shrink-0 cursor-pointer active:scale-95"
          >
            Log
          </button>
        </div>
      )}

      {/* ========================================================
          3. RECENT TRANSACTIONS (Minimal White Card List)
         ======================================================== */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between px-0.5">
          <h2 className="text-sm font-bold text-[#0B1220] dark:text-white">
            {t('recentTransactions', 'Recent Transactions')}
          </h2>
          <button
            type="button"
            onClick={onViewAllTransactions}
            className="text-xs font-semibold text-[#1D72B8] dark:text-blue-400 hover:underline flex items-center gap-0.5 cursor-pointer"
          >
            <span>{t('seeAll', 'See all')}</span>
            <ChevronRight size={13} />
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
                  className="w-full text-left px-3.5 py-3 flex items-center justify-between gap-3 hover:bg-slate-50/70 dark:hover:bg-white/5 transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0"
                      style={{ backgroundColor: `${tx.color || '#1D72B8'}15` }}
                    >
                      <CategoryIcon name={tx.category} icon={tx.icon} color={tx.color || '#1D72B8'} size={17} />
                    </div>
                    <div className="min-w-0">
                      <span className="text-sm font-semibold text-[#0B1220] dark:text-white block truncate">
                        {tx.description || tx.category}
                      </span>
                      <span className="text-[11px] text-slate-400 block truncate">
                        {tx.date ? new Date(tx.date).toLocaleDateString('default', { day: 'numeric', month: 'short' }) : 'Today'} · {tx.payment_mode || 'UPI'}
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
