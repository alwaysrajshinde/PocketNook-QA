import React, { useState, useEffect, useMemo } from 'react';
import { ArrowLeft, Check, Plus, Flame } from 'lucide-react';
import {
  getDayCheckinSummary,
  getReviewedDates,
  markDayReviewed,
  unmarkDayReviewed
} from '../services/habitAnalyticsService';

function toLocalISODate(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function shiftISODate(iso, deltaDays) {
  const [y, m, d] = iso.split('-').map((n) => parseInt(n, 10));
  return toLocalISODate(new Date(y, m - 1, d + deltaDays));
}

function formatDayHeading(iso, todayIso) {
  const [y, m, d] = iso.split('-').map((n) => parseInt(n, 10));
  const formatted = new Date(y, m - 1, d).toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short'
  });
  if (iso === todayIso) return `Today · ${formatted}`;
  if (iso === shiftISODate(todayIso, -1)) return `Yesterday · ${formatted}`;
  return formatted;
}

export default function DailyCheckinModal({
  isOpen,
  onClose,
  dateStr,
  transactions = [],
  formatCurrency = (v) => `₹${Math.round(v)}`,
  onAddExpenseForDate
}) {
  const todayIso = toLocalISODate(new Date());
  const [selectedDate, setSelectedDate] = useState(dateStr || todayIso);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (isOpen) {
      setSelectedDate(dateStr || toLocalISODate(new Date()));
    }
  }, [isOpen, dateStr]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  const reviewedMap = useMemo(() => getReviewedDates(), [tick, isOpen]);

  const recent7Days = useMemo(() => {
    return Array.from({ length: 7 }, (_, idx) => {
      const iso = shiftISODate(todayIso, idx - 6);
      const [y, m, d] = iso.split('-').map((n) => parseInt(n, 10));
      const dt = new Date(y, m - 1, d);
      return {
        iso,
        shortDay: dt.toLocaleDateString('en-US', { weekday: 'narrow' }),
        dayNum: d,
        isReviewed: Boolean(reviewedMap[iso])
      };
    });
  }, [todayIso, reviewedMap]);

  const reviewStreak = useMemo(() => {
    let streak = 0;
    let cursor = reviewedMap[todayIso] ? todayIso : shiftISODate(todayIso, -1);
    while (reviewedMap[cursor]) {
      streak += 1;
      cursor = shiftISODate(cursor, -1);
    }
    return streak;
  }, [todayIso, reviewedMap]);

  // Compute user's recent daily average spend for meaningful comparison
  const recentDailyAvg = useMemo(() => {
    const cutoff = shiftISODate(todayIso, -30);
    const dayTotals = new Map();
    for (const tx of transactions || []) {
      if (!tx || tx.is_refund || tx.type === 'refund' || tx.type === 'income') continue;
      const d = String(tx.date || '').slice(0, 10);
      if (!d || d < cutoff || d >= todayIso) continue;
      const amt = Math.abs(parseFloat(tx.amount) || 0);
      if (amt > 0) dayTotals.set(d, (dayTotals.get(d) || 0) + amt);
    }
    if (dayTotals.size === 0) return 0;
    let sum = 0;
    for (const v of dayTotals.values()) sum += v;
    return sum / dayTotals.size;
  }, [transactions, todayIso]);

  if (!isOpen) return null;

  const summary = getDayCheckinSummary(transactions, selectedDate);
  const diffFromAvg = recentDailyAvg > 0 ? summary.totalSpent - recentDailyAvg : 0;

  const handleToggleReviewed = () => {
    if (summary.isReviewed) {
      unmarkDayReviewed(selectedDate);
    } else {
      markDayReviewed(selectedDate, { zeroSpendConfirmed: summary.expenseCount === 0 });
    }
    setTick((t) => t + 1);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/50 sm:backdrop-blur-xs flex justify-center animate-fade-in"
      data-testid="daily-checkin-modal"
    >
      <div className="w-full sm:max-w-lg sm:my-6 sm:rounded-3xl bg-[#F4F7FB] dark:bg-[#070B14] sm:border sm:border-slate-200/80 dark:sm:border-white/10 flex flex-col h-full sm:h-auto sm:max-h-[88vh] overflow-hidden shadow-2xl">
        {/* Native Top Bar */}
        <div className="px-4 pt-4 pb-3 flex items-center justify-between">
          <button
            type="button"
            onClick={onClose}
            aria-label="Back"
            className="w-9 h-9 rounded-full bg-white dark:bg-[#111B2E] border border-slate-200/80 dark:border-white/10 flex items-center justify-center text-[#0B1220] dark:text-white cursor-pointer"
          >
            <ArrowLeft size={17} />
          </button>
          <span className="text-sm font-bold text-[#0B1220] dark:text-white">Daily Check-in</span>
          <div className="w-9 flex items-center justify-end">
            {reviewStreak > 0 && (
              <span className="inline-flex items-center gap-0.5 text-xs font-bold text-amber-600 dark:text-amber-400">
                <Flame size={14} />
                <span>{reviewStreak}</span>
              </span>
            )}
          </div>
        </div>

        {/* 7-Day Selector */}
        <div className="px-4 pb-3 grid grid-cols-7 gap-1">
          {recent7Days.map((d) => {
            const isSelected = d.iso === selectedDate;
            return (
              <button
                key={d.iso}
                type="button"
                onClick={() => setSelectedDate(d.iso)}
                className="flex flex-col items-center gap-1 py-1 cursor-pointer"
              >
                <span className="text-[10px] font-semibold text-slate-400">{d.shortDay}</span>
                <span
                  className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold tabular-nums transition-all ${
                    isSelected
                      ? 'bg-[#0B1220] dark:bg-white text-white dark:text-[#0B1220]'
                      : 'text-[#0B1220] dark:text-slate-200 hover:bg-white dark:hover:bg-[#111B2E]'
                  }`}
                >
                  {d.dayNum}
                </span>
                <span
                  className={`w-1 h-1 rounded-full ${
                    d.isReviewed ? 'bg-emerald-500' : 'bg-transparent'
                  }`}
                />
              </button>
            );
          })}
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-4 pb-6 space-y-5">
          {/* Open Hero Summary */}
          <div className="pt-2 pb-1 text-center space-y-1">
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {formatDayHeading(selectedDate, todayIso)}
            </div>
            <div className="text-4xl font-extrabold text-[#0B1220] dark:text-white tabular-nums tracking-tight">
              {formatCurrency(summary.totalSpent)}
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              {summary.expenseCount === 0
                ? 'No expenses logged'
                : recentDailyAvg > 0
                  ? `${summary.expenseCount} ${summary.expenseCount === 1 ? 'entry' : 'entries'} · ${
                      diffFromAvg <= 0
                        ? `${formatCurrency(Math.abs(diffFromAvg))} below your daily avg`
                        : `${formatCurrency(diffFromAvg)} above your daily avg`
                    }`
                  : `${summary.expenseCount} ${summary.expenseCount === 1 ? 'entry' : 'entries'} logged`}
            </div>
          </div>

          {/* Grouped Transaction List */}
          {summary.transactions.length === 0 ? (
            <div className="rounded-2xl bg-white dark:bg-[#111B2E] border border-slate-200/70 dark:border-white/10 p-6 text-center space-y-1">
              <p className="text-sm font-semibold text-[#0B1220] dark:text-white">Nothing logged for this day</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Add any missed spend, or confirm a ₹0 spend day below.
              </p>
            </div>
          ) : (
            <div className="rounded-2xl bg-white dark:bg-[#111B2E] border border-slate-200/70 dark:border-white/10 divide-y divide-slate-100 dark:divide-white/5 overflow-hidden">
              {summary.transactions.map((tx) => (
                <div key={tx.id} className="px-4 py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-[#0B1220] dark:text-white truncate">
                      {tx.description || tx.category}
                    </div>
                    <div className="text-xs text-slate-400">
                      {tx.category} · {tx.payment_mode || 'UPI'}
                    </div>
                  </div>
                  <div className="text-sm font-bold text-[#0B1220] dark:text-white tabular-nums shrink-0">
                    {formatCurrency(Math.abs(parseFloat(tx.amount) || 0))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Sticky Bottom Bar */}
        <div className="px-4 py-3.5 pb-safe bg-white/90 dark:bg-[#0B1220]/95 border-t border-slate-200/70 dark:border-white/10 flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              onClose();
              if (onAddExpenseForDate) onAddExpenseForDate(selectedDate);
            }}
            className="flex-1 py-3 rounded-2xl bg-slate-100 dark:bg-white/10 text-xs font-bold text-[#0B1220] dark:text-white flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Plus size={15} />
            <span>Add Expense</span>
          </button>
          <button
            type="button"
            data-testid="daily-checkin-mark-reviewed-btn"
            onClick={handleToggleReviewed}
            className={`flex-1 py-3 rounded-2xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
              summary.isReviewed
                ? 'bg-emerald-600 text-white'
                : 'bg-[#1D72B8] text-white'
            }`}
          >
            <Check size={15} />
            <span>
              {summary.isReviewed
                ? 'Reviewed'
                : summary.expenseCount === 0
                  ? 'Confirm ₹0 Spend'
                  : 'Mark Reviewed'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
