import React, { useState, useEffect } from 'react';
import {
  Calendar, BarChart2, ChevronRight, Eye, EyeOff,
  CalendarClock, Wallet, TrendingDown, TrendingUp, Camera, MessageSquareText, Repeat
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
  selectedMonth,
  onOpenAddExpense,
  onQuickAddExpense,
  onViewAllCategories,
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

  return (
    <div className="space-y-4 px-4 pb-28 pt-1">
      {/* ========================================================
          1. HERO SPENDING FOCUS (Reference Screen 1 Atmospheric Hero)
         ======================================================== */}
      <section className="pt-2 pb-2 text-center space-y-1.5">
        <div className="inline-flex items-center justify-center gap-1.5">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {t('thisMonthSpend', 'This Month Spend')}
          </span>
          <button
            type="button"
            onClick={toggleHideAmounts}
            data-testid="toggle-hide-amounts"
            aria-label={hideAmounts ? 'Show amounts' : 'Hide amounts'}
            className="p-1 rounded-full text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-white/60 dark:hover:bg-white/10 transition-colors cursor-pointer"
          >
            {hideAmounts ? <EyeOff size={14} /> : <Eye size={14} />}
          </button>
        </div>

        <div
          className="text-4xl font-extrabold text-[#0F172A] dark:text-white tracking-tight tabular-nums"
          title={hideAmounts ? '••••••' : formatCurrency(total_spent)}
        >
          {maskAmount(total_spent)}
        </div>

        <div className="flex items-center justify-center gap-1.5 text-xs font-medium">
          {budget > 0 ? (
            <span className={`inline-flex items-center gap-1 ${isOverBudget ? 'text-rose-600 dark:text-rose-400' : 'text-slate-600 dark:text-slate-300'}`}>
              {isOverBudget ? <TrendingUp size={13} /> : <TrendingDown size={13} className="text-blue-600 dark:text-blue-400" />}
              <span>
                {percentSpentVal}% of {maskAmount(budget)} budget
              </span>
            </span>
          ) : (
            <button
              type="button"
              onClick={onSetBudget}
              className="text-blue-600 dark:text-blue-400 font-semibold hover:underline cursor-pointer"
            >
              + Set monthly budget target
            </button>
          )}
        </div>
      </section>

      {/* ========================================================
          2. REMAINING BUDGET CARD (Clean White Wallet-Style Card)
         ======================================================== */}
      <button
        type="button"
        onClick={onSetBudget}
        className="w-full text-left bg-white dark:bg-[#111B2E] rounded-2xl p-4 border border-slate-200/80 dark:border-white/10 shadow-xs hover:border-blue-300 dark:hover:border-blue-500/40 transition-all cursor-pointer space-y-2.5"
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 flex items-center justify-center flex-shrink-0">
              <Wallet size={18} strokeWidth={1.9} />
            </div>
            <div className="min-w-0">
              <span className="text-sm font-semibold text-slate-900 dark:text-white block truncate">
                {budget > 0 ? t('remainingBudget', 'Remaining Budget') : t('monthlyBudget', 'Monthly Budget')}
              </span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400 block truncate">
                {budget > 0
                  ? `${isOverBudget ? 'Over budget' : 'Available'} from ${maskAmount(budget)}`
                  : 'Tap to configure monthly limit'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 flex-shrink-0">
            <span className={`text-sm font-bold tabular-nums ${
              isOverBudget
                ? 'text-rose-600 dark:text-rose-400'
                : 'text-slate-900 dark:text-white'
            }`}>
              {budget > 0 ? (isOverBudget ? `-${maskAmount(Math.abs(remaining_budget))}` : maskAmount(remaining_budget)) : 'Set'}
            </span>
            <ChevronRight size={16} className="text-slate-400" />
          </div>
        </div>

        {budget > 0 && (
          <div className="w-full bg-slate-100 dark:bg-white/10 h-1.5 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                percentSpentVal >= 100
                  ? 'bg-rose-500'
                  : percentSpentVal >= 80
                  ? 'bg-amber-500'
                  : 'bg-blue-600 dark:bg-blue-500'
              }`}
              style={{ width: `${Math.min(percentSpentVal, 100)}%` }}
            />
          </div>
        )}
      </button>

      {/* ========================================================
          3. TODAY & THIS WEEK COMPACT STATS + QUICK ACTIONS
         ======================================================== */}
      <div className="grid grid-cols-2 gap-3">
        <div className="bg-white dark:bg-[#111B2E] rounded-2xl p-3.5 border border-slate-200/80 dark:border-white/10 shadow-xs flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 flex items-center justify-center flex-shrink-0">
            <Calendar size={16} strokeWidth={1.9} />
          </div>
          <div className="min-w-0">
            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 block">
              {t('today', 'Today')}
            </span>
            <span className="text-sm font-bold text-slate-900 dark:text-white tabular-nums truncate block">
              {maskAmount(today_spent)}
            </span>
          </div>
        </div>

        <div className="bg-white dark:bg-[#111B2E] rounded-2xl p-3.5 border border-slate-200/80 dark:border-white/10 shadow-xs flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 flex items-center justify-center flex-shrink-0">
            <BarChart2 size={16} strokeWidth={1.9} />
          </div>
          <div className="min-w-0">
            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 block">
              {t('thisWeek', 'This Week')}
            </span>
            <span className="text-sm font-bold text-slate-900 dark:text-white tabular-nums truncate block">
              {maskAmount(week_spent)}
            </span>
          </div>
        </div>
      </div>

      {/* Quick Actions Strip */}
      {(onOpenReceiptScanner || onOpenSmsParser || onOpenRecurringModal) && (
        <div className="grid grid-cols-3 gap-2">
          {onOpenReceiptScanner && (
            <button
              type="button"
              onClick={onOpenReceiptScanner}
              className="bg-white dark:bg-[#111B2E] rounded-xl py-2.5 px-2 border border-slate-200/80 dark:border-white/10 shadow-xs flex items-center justify-center gap-1.5 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:border-blue-300 transition-colors cursor-pointer"
            >
              <Camera size={14} className="text-blue-600 dark:text-blue-400" />
              <span>Scan Bill</span>
            </button>
          )}
          {onOpenSmsParser && (
            <button
              type="button"
              onClick={onOpenSmsParser}
              className="bg-white dark:bg-[#111B2E] rounded-xl py-2.5 px-2 border border-slate-200/80 dark:border-white/10 shadow-xs flex items-center justify-center gap-1.5 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:border-blue-300 transition-colors cursor-pointer"
            >
              <MessageSquareText size={14} className="text-blue-600 dark:text-blue-400" />
              <span>SMS Parse</span>
            </button>
          )}
          {onOpenRecurringModal && (
            <button
              type="button"
              onClick={onOpenRecurringModal}
              className="bg-white dark:bg-[#111B2E] rounded-xl py-2.5 px-2 border border-slate-200/80 dark:border-white/10 shadow-xs flex items-center justify-center gap-1.5 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:border-blue-300 transition-colors cursor-pointer"
            >
              <Repeat size={14} className="text-blue-600 dark:text-blue-400" />
              <span>Bills</span>
            </button>
          )}
        </div>
      )}

      {/* ========================================================
          4. SPEED CHIPS (1-Tap Frequent Expenses)
         ======================================================== */}
      <SpeedChips
        onQuickAdd={onQuickAddExpense}
        categories={categories}
        formatCurrency={formatCurrency}
      />

      {/* ========================================================
          5. UPCOMING RECURRING BILLS ALERT
         ======================================================== */}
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
            className="px-3 py-1.5 rounded-xl bg-[#132242] dark:bg-blue-600 text-white font-semibold text-[11px] flex-shrink-0 cursor-pointer active:scale-95"
          >
            Log 1-Tap
          </button>
        </div>
      )}

      {/* ========================================================
          6. RECENT TRANSACTIONS (Reference Screen 1 List Style)
         ======================================================== */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between px-0.5">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">
            {t('recentTransactions', 'Recent Transactions')}
          </h2>
          <button
            type="button"
            onClick={onViewAllTransactions}
            className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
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
                      style={{ backgroundColor: `${tx.color || '#2563EB'}15` }}
                    >
                      <CategoryIcon name={tx.category} icon={tx.icon} color={tx.color || '#2563EB'} size={18} />
                    </div>
                    <div className="min-w-0">
                      <span className="text-sm font-semibold text-slate-900 dark:text-white block truncate">
                        {tx.description || tx.category}
                      </span>
                      <span className="text-[11px] text-slate-400 block truncate">
                        {tx.date ? new Date(tx.date).toLocaleDateString('default', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Today'} · {tx.payment_mode || 'UPI'}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 flex-shrink-0">
                    <span className={`text-sm font-bold tabular-nums ${
                      isCredit ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
                    }`}>
                      {isCredit ? '+' : '-'}{maskAmount(Math.abs(tx.amount))}
                    </span>
                    <ChevronRight size={15} className="text-slate-300 dark:text-slate-600" />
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
              className="px-4 py-2 rounded-xl bg-[#132242] dark:bg-blue-600 text-white text-xs font-semibold cursor-pointer"
            >
              + Add First Expense
            </button>
          </div>
        )}
      </section>

      {/* ========================================================
          7. TOP SPENDING CATEGORIES INSIGHT
         ======================================================== */}
      {top_categories && top_categories.length > 0 && (
        <section className="bg-white dark:bg-[#111B2E] rounded-2xl p-4 border border-slate-200/80 dark:border-white/10 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              {t('topCategories', 'Top Categories')}
            </h2>
            <button
              type="button"
              onClick={onViewAllCategories}
              className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
            >
              {t('manage', 'Manage')}
            </button>
          </div>

          <div className="space-y-3">
            {top_categories.slice(0, 3).map((cat) => (
              <div key={cat.name} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <div
                      className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0"
                      style={{ backgroundColor: `${cat.color || '#2563EB'}15` }}
                    >
                      <CategoryIcon name={cat.name} icon={cat.icon} color={cat.color || '#2563EB'} size={14} />
                    </div>
                    <span className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                      {cat.name}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <span className="font-bold text-slate-900 dark:text-white tabular-nums">
                      {maskAmount(cat.amount)}
                    </span>
                    <span className="text-[11px] text-slate-400 w-9 text-right">
                      {cat.percentage}%
                    </span>
                  </div>
                </div>
                <div className="w-full bg-slate-100 dark:bg-white/10 h-1.5 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full bg-blue-600 dark:bg-blue-500 transition-all duration-500"
                    style={{ width: `${Math.min(cat.percentage, 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
