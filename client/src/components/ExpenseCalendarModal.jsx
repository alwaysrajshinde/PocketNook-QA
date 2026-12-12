import React, { useState, useEffect, useMemo } from 'react';
import { X, ChevronLeft, ChevronRight, CheckCircle2, ArrowUpRight } from 'lucide-react';
import { buildMonthCalendarData, getDayCheckinSummary } from '../services/habitAnalyticsService';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function formatCompactAmount(val) {
  const n = Math.round(Number(val) || 0);
  if (n >= 100000) return `₹${(n / 100000).toFixed(1).replace(/\.0$/, '')}L`;
  if (n >= 1000) return `₹${(n / 1000).toFixed(1).replace(/\.0$/, '')}k`;
  return `₹${n}`;
}

export default function ExpenseCalendarModal({
  isOpen,
  onClose,
  initialMonth,
  transactions = [],
  formatCurrency = (v) => `₹${Math.round(v)}`,
  onSelectDate
}) {
  const todayIso = new Date().toISOString().slice(0, 10);
  const [monthStr, setMonthStr] = useState(initialMonth || todayIso.slice(0, 7));
  const [selectedDate, setSelectedDate] = useState(todayIso);

  useEffect(() => {
    if (isOpen && initialMonth) {
      setMonthStr(initialMonth);
    }
  }, [isOpen, initialMonth]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  const cal = useMemo(() => buildMonthCalendarData(transactions, monthStr), [transactions, monthStr]);

  // Keep selectedDate inside the active month when switching months
  useEffect(() => {
    if (!isOpen) return;
    if (!selectedDate.startsWith(monthStr)) {
      if (todayIso.startsWith(monthStr)) {
        setSelectedDate(todayIso);
      } else {
        const lastLogged = [...cal.days].reverse().find((d) => d.status === 'logged');
        setSelectedDate(lastLogged ? lastLogged.dateStr : `${monthStr}-01`);
      }
    }
  }, [isOpen, monthStr, todayIso, cal.days, selectedDate]);

  if (!isOpen) return null;

  const monthTotal = cal.days.reduce((sum, d) => sum + (d.totalSpent || 0), 0);
  const maxDaySpend = cal.days.reduce((m, d) => Math.max(m, d.totalSpent || 0), 0);
  const dailyAvg = cal.loggedDaysCount > 0 ? monthTotal / cal.loggedDaysCount : 0;

  const selectedDaySummary = getDayCheckinSummary(transactions, selectedDate);
  const selectedDayLabel = new Date(`${selectedDate}T00:00:00`).toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short'
  });

  const shiftMonth = (delta) => {
    const [yr, mo] = monthStr.split('-').map((v) => parseInt(v, 10));
    const d = new Date(yr, mo - 1 + delta, 1);
    setMonthStr(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
  };

  const monthLabel = new Date(`${monthStr}-01T00:00:00`).toLocaleDateString('en-IN', {
    month: 'long',
    year: 'numeric'
  });

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-slate-950/60 backdrop-blur-xs animate-fade-in"
      data-testid="expense-calendar-modal"
    >
      <div className="fixed inset-0" onClick={onClose} />
      <div className="relative w-full sm:max-w-md max-h-[92vh] overflow-y-auto bg-[#F8FAFC] dark:bg-[#0B1220] rounded-t-3xl sm:rounded-3xl shadow-2xl p-5 z-10 space-y-4 border border-slate-200/80 dark:border-white/10">
        {/* Header */}
        <div className="flex items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-extrabold text-[#0B1220] dark:text-white tracking-tight">
              Activity Calendar
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Tap any day to inspect expenses
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close activity calendar"
            className="w-8 h-8 rounded-full bg-white dark:bg-[#111B2E] border border-slate-200/80 dark:border-white/10 flex items-center justify-center text-slate-600 dark:text-slate-300 cursor-pointer shrink-0"
          >
            <X size={16} />
          </button>
        </div>

        {/* Monthly Stats Strip */}
        <div className="grid grid-cols-3 gap-2">
          <div className="p-2.5 rounded-2xl bg-white dark:bg-[#111B2E] border border-slate-200/80 dark:border-white/10">
            <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Month</div>
            <div className="text-sm font-extrabold text-[#0B1220] dark:text-white tabular-nums mt-0.5 truncate">
              {formatCurrency(monthTotal)}
            </div>
          </div>
          <div className="p-2.5 rounded-2xl bg-white dark:bg-[#111B2E] border border-slate-200/80 dark:border-white/10">
            <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Active Days</div>
            <div className="text-sm font-extrabold text-[#0B1220] dark:text-white tabular-nums mt-0.5">
              {cal.loggedDaysCount} <span className="text-[10px] font-medium text-slate-400">days</span>
            </div>
          </div>
          <div className="p-2.5 rounded-2xl bg-white dark:bg-[#111B2E] border border-slate-200/80 dark:border-white/10">
            <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Daily Avg</div>
            <div className="text-sm font-extrabold text-[#1D72B8] dark:text-[#60A5FA] tabular-nums mt-0.5 truncate">
              {formatCurrency(dailyAvg)}
            </div>
          </div>
        </div>

        {/* Month Switcher + Calendar Grid */}
        <div className="p-3.5 rounded-2xl bg-white dark:bg-[#111B2E] border border-slate-200/80 dark:border-white/10 space-y-3">
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => shiftMonth(-1)}
              aria-label="Previous month"
              className="w-8 h-8 rounded-xl hover:bg-slate-100 dark:hover:bg-white/10 flex items-center justify-center text-slate-600 dark:text-slate-300 cursor-pointer"
            >
              <ChevronLeft size={16} />
            </button>
            <span className="text-xs font-extrabold text-[#0B1220] dark:text-white">{monthLabel}</span>
            <button
              type="button"
              onClick={() => shiftMonth(1)}
              aria-label="Next month"
              className="w-8 h-8 rounded-xl hover:bg-slate-100 dark:hover:bg-white/10 flex items-center justify-center text-slate-600 dark:text-slate-300 cursor-pointer"
            >
              <ChevronRight size={16} />
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center">
            {WEEKDAYS.map((wd) => (
              <div key={wd} className="text-[10px] font-bold text-slate-400 py-0.5">{wd}</div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1">
            {Array.from({ length: cal.firstWeekday }).map((_, i) => (
              <div key={`pad-${i}`} className="h-11" />
            ))}
            {cal.days.map((day) => {
              const isLogged = day.status === 'logged';
              const isReviewed = day.status === 'reviewed';
              const isFuture = day.status === 'future';
              const isSelected = day.dateStr === selectedDate;
              const isToday = day.dateStr === todayIso;
              const heatHigh = isLogged && maxDaySpend > 0 && day.totalSpent / maxDaySpend >= 0.6;

              return (
                <button
                  key={day.dateStr}
                  type="button"
                  disabled={isFuture}
                  onClick={() => setSelectedDate(day.dateStr)}
                  className={`h-11 rounded-xl flex flex-col items-center justify-center text-xs font-bold transition-all border ${
                    isFuture
                      ? 'opacity-30 border-transparent text-slate-400 cursor-default'
                      : isSelected
                      ? 'bg-[#1D72B8] border-[#1D72B8] text-white shadow-xs cursor-pointer'
                      : isLogged
                      ? heatHigh
                        ? 'bg-[#1D72B8]/20 border-[#1D72B8]/40 text-[#0B1220] dark:text-white cursor-pointer'
                        : 'bg-[#1D72B8]/10 border-[#1D72B8]/25 text-[#1D72B8] dark:text-[#93C5FD] cursor-pointer'
                      : isReviewed
                      ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-700 dark:text-emerald-300 cursor-pointer'
                      : `bg-slate-50/80 dark:bg-white/[0.03] border-slate-200/60 dark:border-white/8 text-slate-700 dark:text-slate-300 cursor-pointer ${
                          isToday ? 'ring-1 ring-[#1D72B8]' : ''
                        }`
                  }`}
                >
                  <span className="leading-none">{day.dayNum}</span>
                  {isLogged && (
                    <span className={`text-[9px] font-bold leading-none tabular-nums mt-0.5 ${
                      isSelected ? 'text-blue-100' : ''
                    }`}>
                      {formatCompactAmount(day.totalSpent)}
                    </span>
                  )}
                  {isReviewed && <CheckCircle2 size={9} className="mt-0.5" />}
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-center gap-4 pt-1 text-[10px] font-semibold text-slate-500 dark:text-slate-400">
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-[#1D72B8]" /> Spend
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-emerald-500" /> Reviewed ₹0
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full border border-slate-400" /> Unlogged
            </span>
          </div>
        </div>

        {/* Inline Selected-Day Preview */}
        <div className="p-3.5 rounded-2xl bg-white dark:bg-[#111B2E] border border-slate-200/80 dark:border-white/10 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="text-xs font-extrabold text-[#0B1220] dark:text-white">{selectedDayLabel}</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                {selectedDaySummary.expenseCount > 0
                  ? `${selectedDaySummary.expenseCount} expense${selectedDaySummary.expenseCount > 1 ? 's' : ''} · ${formatCurrency(selectedDaySummary.totalSpent)}`
                  : selectedDaySummary.isReviewed
                    ? 'Reviewed zero-spend day'
                    : 'No expenses logged'}
              </div>
            </div>
            {onSelectDate && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onSelectDate(selectedDate);
                }}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#1D72B8]/10 hover:bg-[#1D72B8]/20 text-[#1D72B8] dark:text-[#60A5FA] text-[11px] font-bold cursor-pointer shrink-0"
              >
                <span>Open Day</span>
                <ArrowUpRight size={12} />
              </button>
            )}
          </div>

          {selectedDaySummary.transactions.length > 0 && (
            <div className="space-y-1.5 pt-1 border-t border-slate-100 dark:border-white/5">
              {selectedDaySummary.transactions.slice(0, 3).map((tx) => (
                <div key={tx.id} className="flex items-center justify-between text-xs gap-2">
                  <span className="text-slate-600 dark:text-slate-300 truncate">
                    {tx.description || tx.category}
                  </span>
                  <span className="font-bold text-[#0B1220] dark:text-white tabular-nums shrink-0">
                    {formatCurrency(Math.abs(parseFloat(tx.amount) || 0))}
                  </span>
                </div>
              ))}
              {selectedDaySummary.transactions.length > 3 && (
                <div className="text-[10.5px] text-slate-400">
                  +{selectedDaySummary.transactions.length - 3} more
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
