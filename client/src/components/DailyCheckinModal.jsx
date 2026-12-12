import React, { useState, useEffect, useMemo } from 'react';
import {
  X,
  CheckCircle2,
  Plus,
  ChevronLeft,
  ChevronRight,
  Flame,
  ReceiptText,
  ShieldCheck
} from 'lucide-react';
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
  const dt = new Date(y, m - 1, d + deltaDays);
  return toLocalISODate(dt);
}

function formatReadableDate(iso, todayIso) {
  if (iso === todayIso) return 'Today';
  if (iso === shiftISODate(todayIso, -1)) return 'Yesterday';
  const [y, m, d] = iso.split('-').map((n) => parseInt(n, 10));
  return new Date(y, m - 1, d).toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short'
  });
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

  // Last 7 days ending today for quick 1-tap switching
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

  // Consecutive reviewed-day streak ending today or yesterday
  const reviewStreak = useMemo(() => {
    let streak = 0;
    let cursor = reviewedMap[todayIso] ? todayIso : shiftISODate(todayIso, -1);
    while (reviewedMap[cursor]) {
      streak += 1;
      cursor = shiftISODate(cursor, -1);
    }
    return streak;
  }, [todayIso, reviewedMap]);

  if (!isOpen) return null;

  const summary = getDayCheckinSummary(transactions, selectedDate);
  const isToday = selectedDate === todayIso;
  const canGoNext = selectedDate < todayIso;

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
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-slate-950/60 backdrop-blur-xs animate-fade-in"
      data-testid="daily-checkin-modal"
    >
      <div className="fixed inset-0" onClick={onClose} />
      <div className="relative w-full sm:max-w-md max-h-[90vh] overflow-y-auto bg-[#F8FAFC] dark:bg-[#0B1220] rounded-t-3xl sm:rounded-3xl shadow-2xl p-5 z-10 space-y-4 border border-slate-200/80 dark:border-white/10">
        {/* Header */}
        <div className="flex items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-extrabold text-[#0B1220] dark:text-white tracking-tight">
                Daily Check-in
              </h3>
              {reviewStreak > 0 && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 text-[10.5px] font-bold">
                  <Flame size={11} />
                  <span>{reviewStreak}d streak</span>
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Verify your daily expenses before wrapping up
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close daily check-in"
            className="w-8 h-8 rounded-full bg-white dark:bg-[#111B2E] border border-slate-200/80 dark:border-white/10 flex items-center justify-center text-slate-600 dark:text-slate-300 cursor-pointer shrink-0"
          >
            <X size={16} />
          </button>
        </div>

        {/* 7-Day Quick Strip */}
        <div className="grid grid-cols-7 gap-1.5 bg-white dark:bg-[#111B2E] p-2 rounded-2xl border border-slate-200/80 dark:border-white/10">
          {recent7Days.map((d) => {
            const isSelected = d.iso === selectedDate;
            return (
              <button
                key={d.iso}
                type="button"
                onClick={() => setSelectedDate(d.iso)}
                className={`py-1.5 rounded-xl flex flex-col items-center gap-0.5 transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-[#1D72B8] text-white shadow-xs'
                    : 'hover:bg-slate-100 dark:hover:bg-white/5 text-slate-600 dark:text-slate-300'
                }`}
              >
                <span className={`text-[10px] font-semibold ${isSelected ? 'text-blue-100' : 'text-slate-400'}`}>
                  {d.shortDay}
                </span>
                <span className="text-xs font-extrabold tabular-nums">{d.dayNum}</span>
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    d.isReviewed
                      ? isSelected ? 'bg-emerald-300' : 'bg-emerald-500'
                      : 'bg-transparent'
                  }`}
                />
              </button>
            );
          })}
        </div>

        {/* Selected Day Summary Card */}
        <div className="p-4 rounded-2xl bg-white dark:bg-[#111B2E] border border-slate-200/80 dark:border-white/10 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setSelectedDate((d) => shiftISODate(d, -1))}
                aria-label="Previous day"
                className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-white/10 text-slate-500 cursor-pointer"
              >
                <ChevronLeft size={15} />
              </button>
              <span className="text-xs font-bold text-[#0B1220] dark:text-white px-1">
                {formatReadableDate(selectedDate, todayIso)}
                {!isToday && (
                  <span className="ml-1.5 text-[11px] font-normal text-slate-400">({selectedDate})</span>
                )}
              </span>
              <button
                type="button"
                disabled={!canGoNext}
                onClick={() => canGoNext && setSelectedDate((d) => shiftISODate(d, 1))}
                aria-label="Next day"
                className={`p-1 rounded-lg text-slate-500 ${
                  canGoNext ? 'hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer' : 'opacity-30 cursor-default'
                }`}
              >
                <ChevronRight size={15} />
              </button>
            </div>

            {summary.isReviewed ? (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 size={12} />
                <span>Reviewed</span>
              </span>
            ) : (
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 dark:bg-white/10 text-slate-500 dark:text-slate-300">
                Pending
              </span>
            )}
          </div>

          <div className="flex items-baseline justify-between pt-1">
            <div>
              <div className="text-2xl font-extrabold text-[#0B1220] dark:text-white tabular-nums">
                {summary.expenseCount > 0 ? formatCurrency(summary.totalSpent) : formatCurrency(0)}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                {summary.expenseCount} {summary.expenseCount === 1 ? 'expense' : 'expenses'} logged
              </div>
            </div>
          </div>
        </div>

        {/* Day Transactions */}
        <div className="space-y-2 max-h-52 overflow-y-auto">
          {summary.transactions.length === 0 ? (
            <div className="p-5 rounded-2xl bg-white dark:bg-[#111B2E] border border-dashed border-slate-200 dark:border-white/10 text-center space-y-1.5">
              <ReceiptText size={22} className="mx-auto text-slate-400" />
              <p className="text-xs font-bold text-slate-700 dark:text-slate-200">
                No expenses logged for {formatReadableDate(selectedDate, todayIso).toLowerCase()}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Add any missed spend or confirm a zero-spend day below.
              </p>
            </div>
          ) : (
            summary.transactions.map((tx) => (
              <div
                key={tx.id}
                className="px-3.5 py-2.5 rounded-2xl bg-white dark:bg-[#111B2E] border border-slate-200/80 dark:border-white/10 flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="text-xs font-bold text-[#0B1220] dark:text-white truncate">
                    {tx.description || tx.category}
                  </div>
                  <div className="text-[10.5px] text-slate-400">
                    {tx.category} · {tx.payment_mode || 'UPI'}
                  </div>
                </div>
                <div className="text-xs font-extrabold text-[#0B1220] dark:text-white tabular-nums shrink-0">
                  {formatCurrency(Math.abs(parseFloat(tx.amount) || 0))}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2.5 pt-1">
          <button
            type="button"
            onClick={() => {
              onClose();
              if (onAddExpenseForDate) onAddExpenseForDate(selectedDate);
            }}
            className="flex-1 py-3 rounded-2xl bg-white dark:bg-[#111B2E] border border-slate-200/80 dark:border-white/10 text-xs font-bold text-[#1D72B8] dark:text-[#60A5FA] flex items-center justify-center gap-1.5 hover:border-[#1D72B8]/50 cursor-pointer"
          >
            <Plus size={14} />
            <span>Add Expense</span>
          </button>
          <button
            type="button"
            data-testid="daily-checkin-mark-reviewed-btn"
            onClick={handleToggleReviewed}
            className={`flex-1 py-3 rounded-2xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer shadow-sm transition-colors ${
              summary.isReviewed
                ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                : 'bg-[#1D72B8] hover:bg-[#165c96] text-white'
            }`}
          >
            <ShieldCheck size={14} />
            <span>
              {summary.isReviewed
                ? 'Reviewed ✓'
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
