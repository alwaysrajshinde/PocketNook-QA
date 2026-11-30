import React, { useState, useEffect, useMemo } from 'react';
import {
  ChevronRight, Eye, EyeOff, CalendarClock, Wallet,
  ArrowDownLeft, ArrowUpRight, Camera, MessageSquareText, Repeat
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
  categories = [],
  onOpenSmsParser,
  onOpenReceiptScanner,
  onOpenRecurringModal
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

  // Build 7-day weekly mini-bar series (M T W T F S S) matching Finora Spending card
  const weeklyBars = useMemo(() => {
    const dayLabels = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
    const totals = [0, 0, 0, 0, 0, 0, 0];
    const now = new Date();
    const todayMonIdx = (now.getDay() + 6) % 7; // Mon=0..Sun=6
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
    recent_transactions = []
  } = dashboardData;

  const percentSpentVal = Math.round(percent_spent * 10) / 10;
  const isOverBudget = budget > 0 && remaining_budget < 0;

  return (
    <div className="space-y-4 px-4 pb-28 pt-1">
      {/* ========================================================
          1. DARK MATTE HERO CARD (Finora Video Signature Card)
         ======================================================== */}
      <section className="dark-matte-card rounded-3xl p-5 text-white space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-300">
            <Wallet size={15} className="text-blue-400" />
            <span>{budget > 0 ? t('remainingBudget', 'Remaining Budget') : t('thisMonthSpend', 'This Month Spend')}</span>
          </div>
          <button
            type="button"
            onClick={onSetBudget}
            className="text-[11px] font-semibold text-blue-300 hover:text-white transition-colors cursor-pointer"
          >
            {budget > 0 ? 'Edit Budget' : '+ Set Budget'}
          </button>
        </div>

        {/* Main Figure + Eye Toggle */}
        <div className="space-y-1.5">
          <div className="flex items-center gap-2.5">
            <span className="text-3xl sm:text-4xl font-extrabold tracking-tight tabular-nums">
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
              {hideAmounts ? <EyeOff size={15} /> : <Eye size={15} />}
            </button>
          </div>

          {budget > 0 && (
            <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[11px] font-semibold ${
              isOverBudget
                ? 'bg-rose-500/20 text-rose-300'
                : 'bg-emerald-500/20 text-emerald-300'
            }`}>
              {isOverBudget
                ? `Over budget (${percentSpentVal}%)`
                : `${percentSpentVal}% of budget used`}
            </span>
          )}
        </div>

        {/* Two Dark Glass Sub-Cards: Budget & Expenses */}
        <div className="grid grid-cols-2 gap-2.5 pt-1">
          <button
            type="button"
            onClick={onSetBudget}
            className="text-left rounded-2xl bg-white/[0.07] hover:bg-white/[0.11] border border-white/10 p-3 transition-colors cursor-pointer"
          >
            <div className="flex items-center justify-between text-[11px] text-slate-300 mb-1">
              <span className="flex items-center gap-1">
                <ArrowDownLeft size={12} className="text-emerald-400" />
                {t('monthlyBudget', 'Budget')}
              </span>
              <ChevronRight size={13} className="text-slate-500" />
            </div>
            <span className="text-sm font-bold text-white tabular-nums block truncate">
              {budget > 0 ? maskAmount(budget) : 'Not set'}
            </span>
          </button>

          <button
            type="button"
            onClick={onViewAllTransactions}
            className="text-left rounded-2xl bg-white/[0.07] hover:bg-white/[0.11] border border-white/10 p-3 transition-colors cursor-pointer"
          >
            <div className="flex items-center justify-between text-[11px] text-slate-300 mb-1">
              <span className="flex items-center gap-1">
                <ArrowUpRight size={12} className="text-rose-400" />
                {t('spent', 'Expenses')}
              </span>
              <ChevronRight size={13} className="text-slate-500" />
            </div>
            <span className="text-sm font-bold text-white tabular-nums block truncate">
              {maskAmount(total_spent)}
            </span>
          </button>
        </div>
      </section>

      {/* ========================================================
          2. SPENDING WEEKLY MINI-BAR CARD (Finora Video Card)
         ======================================================== */}
      <section className="bg-white dark:bg-[#111B2E] rounded-2xl p-4 border border-slate-200/80 dark:border-white/10 shadow-xs space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            {t('spending', 'Spending')}
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-white/10 text-[11px] font-semibold text-slate-700 dark:text-slate-200">
            {t('thisWeek', 'This Week')}
          </span>
        </div>

        <div className="flex items-end justify-between gap-4">
          <div className="space-y-1">
            <div className="text-2xl font-extrabold text-[#0B1220] dark:text-white tracking-tight tabular-nums">
              {maskAmount(week_spent)}
            </div>
            <span className="text-[11px] font-semibold text-[#1D72B8] dark:text-blue-400 block">
              {t('today', 'Today')}: {maskAmount(today_spent)}
            </span>
          </div>

          {/* 7-Day Mini Bar Chart */}
          <div className="flex items-end gap-1.5 h-12 pb-0.5">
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
        </div>
      </section>

      {/* ========================================================
          3. QUICK TOOLS + SPEED CHIPS
         ======================================================== */}
      {(onOpenReceiptScanner || onOpenSmsParser || onOpenRecurringModal) && (
        <div className="grid grid-cols-3 gap-2">
          {onOpenReceiptScanner && (
            <button
              type="button"
              onClick={onOpenReceiptScanner}
              className="bg-white dark:bg-[#111B2E] rounded-xl py-2.5 px-2 border border-slate-200/80 dark:border-white/10 shadow-xs flex items-center justify-center gap-1.5 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:border-blue-300 transition-colors cursor-pointer"
            >
              <Camera size={14} className="text-[#1D72B8] dark:text-blue-400" />
              <span>Scan Bill</span>
            </button>
          )}
          {onOpenSmsParser && (
            <button
              type="button"
              onClick={onOpenSmsParser}
              className="bg-white dark:bg-[#111B2E] rounded-xl py-2.5 px-2 border border-slate-200/80 dark:border-white/10 shadow-xs flex items-center justify-center gap-1.5 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:border-blue-300 transition-colors cursor-pointer"
            >
              <MessageSquareText size={14} className="text-[#1D72B8] dark:text-blue-400" />
              <span>SMS Parse</span>
            </button>
          )}
          {onOpenRecurringModal && (
            <button
              type="button"
              onClick={onOpenRecurringModal}
              className="bg-white dark:bg-[#111B2E] rounded-xl py-2.5 px-2 border border-slate-200/80 dark:border-white/10 shadow-xs flex items-center justify-center gap-1.5 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:border-blue-300 transition-colors cursor-pointer"
            >
              <Repeat size={14} className="text-[#1D72B8] dark:text-blue-400" />
              <span>Bills</span>
            </button>
          )}
        </div>
      )}

      <SpeedChips
        onQuickAdd={onQuickAddExpense}
        categories={categories}
        formatCurrency={formatCurrency}
      />

      {/* Upcoming Recurring Bills Banner */}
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
            className="px-3 py-1.5 rounded-xl bg-[#0B1220] dark:bg-blue-600 text-white font-semibold text-[11px] flex-shrink-0 cursor-pointer active:scale-95"
          >
            Log 1-Tap
          </button>
        </div>
      )}

      {/* ========================================================
          4. TRANSACTIONS LIST (Finora Video Clean Row Style)
         ======================================================== */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between px-0.5">
          <h2 className="text-sm font-bold text-[#0B1220] dark:text-white">
            {t('transactions', 'Transactions')}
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
