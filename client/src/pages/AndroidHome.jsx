import React, { useState, useEffect, useMemo } from 'react';
import {
  ChevronRight, Eye, EyeOff, CalendarClock, Wallet
} from 'lucide-react';
import CategoryIcon from '../components/CategoryIcon';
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
      pct: totals[i] > 0 ? Math.max(18, Math.round((totals[i] / maxVal) * 100)) : 14,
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
    recent_transactions = []
  } = dashboardData;

  const percentSpentVal = Math.round(percent_spent * 10) / 10;
  const isOverBudget = budget > 0 && remaining_budget < 0;

  return (
    <div className="space-y-4 px-4 pb-4 pt-1">
      {/* ========================================================
          1. OPEN ATMOSPHERIC HERO (Reference Image Screen 1)
         ======================================================== */}
      <section className="pt-3 pb-2 text-center space-y-1.5">
        <div className="inline-flex items-center justify-center gap-1.5">
          <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
            {t('thisMonthSpend', 'This Month Spend')}
          </span>
          <button
            type="button"
            onClick={toggleHideAmounts}
            data-testid="toggle-hide-amounts"
            aria-label={hideAmounts ? 'Show amounts' : 'Hide amounts'}
            className="p-1 rounded-full text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white transition-colors cursor-pointer"
          >
            {hideAmounts ? <EyeOff size={14} /> : <Eye size={14} />}
          </button>
        </div>

        <div className="text-4xl sm:text-[42px] font-extrabold text-[#0B1220] dark:text-white tracking-tight tabular-nums leading-none">
          {maskAmount(total_spent)}
        </div>

        <div className="pt-0.5">
          {budget > 0 ? (
            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
              isOverBudget
                ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                : 'bg-white/75 dark:bg-white/10 text-slate-700 dark:text-slate-200'
            }`}>
              {percentSpentVal}% of {maskAmount(budget)} budget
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

      {/* ========================================================
          2. DARK MATTE WALLET / REMAINING BUDGET CARD (Finora + Ref 1)
         ======================================================== */}
      <button
        type="button"
        onClick={onSetBudget}
        className="w-full text-left dark-matte-card rounded-2xl p-4 text-white space-y-3 cursor-pointer hover:opacity-95 transition-opacity"
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center flex-shrink-0">
              <Wallet size={18} className="text-sky-300" />
            </div>
            <div className="min-w-0">
              <span className="text-xs font-semibold text-white block truncate">
                {budget > 0 ? t('remainingBudget', 'Remaining Budget') : t('monthlyBudget', 'Monthly Budget')}
              </span>
              <span className="text-[11px] text-slate-300 block truncate">
                {budget > 0 ? `Target: ${maskAmount(budget)}` : 'Tap to set limit'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 flex-shrink-0">
            <span className={`text-base font-extrabold tabular-nums ${
              isOverBudget ? 'text-rose-300' : 'text-white'
            }`}>
              {budget > 0 ? (isOverBudget ? `-${maskAmount(Math.abs(remaining_budget))}` : maskAmount(remaining_budget)) : 'Set'}
            </span>
            <ChevronRight size={16} className="text-slate-300" />
          </div>
        </div>

        {budget > 0 && (
          <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden">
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
      </button>

      {/* ========================================================
          3. SPENDING WEEKLY MINI-BAR CARD (Finora Video 00:13)
         ======================================================== */}
      <section className="bg-white dark:bg-[#111B2E] rounded-2xl p-4 border border-slate-200/80 dark:border-white/10 shadow-xs flex items-end justify-between gap-4">
        <div className="space-y-1 min-w-0">
          <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block">
            {t('thisWeek', 'This Week')}
          </span>
          <div className="text-2xl font-extrabold text-[#0B1220] dark:text-white tracking-tight tabular-nums">
            {maskAmount(week_spent)}
          </div>
          <span className="text-[11px] font-semibold text-[#1D72B8] dark:text-blue-400 block">
            {t('today', 'Today')}: {maskAmount(today_spent)}
          </span>
        </div>

        <div className="flex items-end gap-1.5 h-12 pb-0.5 flex-shrink-0">
          {weeklyBars.map((bar, idx) => (
            <div key={idx} className="flex flex-col items-center gap-1">
              <div className="w-2.5 h-9 flex items-end">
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
              <span className={`text-[9px] font-semibold leading-none ${
                bar.isToday ? 'text-[#1D72B8] dark:text-blue-400' : 'text-slate-400'
              }`}>
                {bar.label}
              </span>
            </div>
          ))}
        </div>
      </section>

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
          4. RECENT TRANSACTIONS (Reference Screen 1 Individual Cards)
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
            <span>{t('seeAll', 'See All')}</span>
            <ChevronRight size={13} />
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
