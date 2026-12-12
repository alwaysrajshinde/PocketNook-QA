import React, { useState, useEffect, useMemo } from 'react';
import { ArrowLeft, Check, Plus, Flame, CheckCircle2, ReceiptText } from 'lucide-react';
import CategoryIcon from './CategoryIcon';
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
    weekday: 'long',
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
        shortDay: dt.toLocaleDateString('en-US', { weekday: 'short' }).slice(0, 2),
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

  // Group top categories for the selected day
  const categoryTotals = [];
  const catMap = new Map();
  for (const tx of summary.transactions) {
    if (tx.is_refund || tx.type === 'refund' || tx.type === 'income') continue;
    const key = tx.category || 'Other';
    catMap.set(key, (catMap.get(key) || 0) + Math.abs(parseFloat(tx.amount) || 0));
  }
  for (const [name, total] of catMap.entries()) {
    categoryTotals.push({ name, total });
  }
  categoryTotals.sort((a, b) => b.total - a.total);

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
      className="fixed inset-0 z-50 bg-slate-950/60 sm:backdrop-blur-xs flex justify-center animate-fade-in"
      data-testid="daily-checkin-modal"
    >
      <div className="w-full sm:max-w-lg sm:my-6 sm:rounded-3xl bg-[#F4F7FB] dark:bg-[#070B14] sm:border sm:border-slate-200/80 dark:sm:border-white/10 flex flex-col h-full sm:h-auto sm:max-h-[90vh] overflow-hidden shadow-2xl">
        {/* Top Bar */}
        <div className="px-4 pt-4 pb-3 flex items-center justify-between">
          <button
            type="button"
            onClick={onClose}
            aria-label="Back"
            className="w-9 h-9 rounded-full bg-white dark:bg-[#111B2E] border border-slate-200/80 dark:border-white/10 flex items-center justify-center text-[#0B1220] dark:text-white shadow-xs cursor-pointer"
          >
            <ArrowLeft size={17} />
          </button>
          <span className="text-sm font-extrabold text-[#0B1220] dark:text-white tracking-tight">
            Daily Check-in
          </span>
          <div className="min-w-9 flex justify-end">
            {reviewStreak > 0 && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 text-xs font-bold">
                <Flame size={12} />
                <span>{reviewStreak}d</span>
              </span>
            )}
          </div>
        </div>

        {/* 7-Day Selector Card */}
        <div className="px-4 pb-3">
          <div className="grid grid-cols-7 gap-1 p-1.5 rounded-2xl bg-white dark:bg-[#111B2E] border border-slate-200/80 dark:border-white/10 shadow-xs">
            {recent7Days.map((d) => {
              const isSelected = d.iso === selectedDate;
              return (
                <button
                  key={d.iso}
                  type="button"
                  onClick={() => setSelectedDate(d.iso)}
                  className={`py-2 rounded-xl flex flex-col items-center gap-1 transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-[#1D72B8] text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5'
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
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-4 pb-6 space-y-4">
          {/* Day Hero Card */}
          <div className="rounded-2xl p-5 bg-gradient-to-br from-[#0F1B33] via-[#13284A] to-[#1D4E89] text-white shadow-md space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-blue-100/85">
                {formatDayHeading(selectedDate, todayIso)}
              </span>
              {summary.isReviewed ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-400/20 text-emerald-200 text-[11px] font-bold">
                  <CheckCircle2 size={12} />
                  <span>Reviewed</span>
                </span>
              ) : (
                <span className="px-2.5 py-0.5 rounded-full bg-white/15 text-blue-100 text-[11px] font-semibold">
                  Pending
                </span>
              )}
            </div>

            <div>
              <div className="text-3xl font-extrabold tracking-tight tabular-nums">
                {formatCurrency(summary.totalSpent)}
              </div>
              <div className="text-xs text-blue-100/75 mt-1">
                {summary.expenseCount === 0
                  ? 'No expenses recorded for this day'
                  : recentDailyAvg > 0
                    ? `${summary.expenseCount} ${summary.expenseCount === 1 ? 'entry' : 'entries'} · ${
                        diffFromAvg <= 0
                          ? `${formatCurrency(Math.abs(diffFromAvg))} below your daily avg`
                          : `${formatCurrency(diffFromAvg)} above your daily avg`
                      }`
                    : `${summary.expenseCount} ${summary.expenseCount === 1 ? 'entry' : 'entries'} logged`}
              </div>
            </div>

            {categoryTotals.length > 0 && (
              <div className="flex items-center gap-1.5 flex-wrap pt-1">
                {categoryTotals.slice(0, 3).map((cat) => (
                  <span
                    key={cat.name}
                    className="px-2.5 py-1 rounded-full bg-white/10 text-[11px] font-semibold text-white tabular-nums"
                  >
                    {cat.name} · {formatCurrency(cat.total)}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Day Entries */}
          <div className="space-y-2">
            <div className="px-1 text-xs font-bold text-slate-500 dark:text-slate-400">
              Transactions ({summary.transactions.length})
            </div>

            {summary.transactions.length === 0 ? (
              <div className="rounded-2xl bg-white dark:bg-[#111B2E] border border-slate-200/80 dark:border-white/10 p-6 text-center space-y-1.5">
                <ReceiptText size={22} className="mx-auto text-slate-400" />
                <p className="text-sm font-bold text-[#0B1220] dark:text-white">No expenses logged</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Add any missed spend or confirm a ₹0 spend day below.
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {summary.transactions.map((tx) => (
                  <div
                    key={tx.id}
                    className="p-3.5 rounded-2xl bg-white dark:bg-[#111B2E] border border-slate-200/80 dark:border-white/10 shadow-xs flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-xl bg-[#1D72B8]/10 flex items-center justify-center shrink-0">
                        <CategoryIcon name={tx.category} color="#1D72B8" size={16} />
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-[#0B1220] dark:text-white truncate">
                          {tx.description || tx.category}
                        </div>
                        <div className="text-xs text-slate-400 truncate">
                          {tx.category} · {tx.payment_mode || 'UPI'}
                        </div>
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
        </div>

        {/* Sticky Footer */}
        <div className="px-4 py-3.5 pb-safe bg-white dark:bg-[#0B1220] border-t border-slate-200/80 dark:border-white/10 flex items-center gap-2.5">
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
