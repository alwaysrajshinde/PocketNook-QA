import React, { useState, useEffect, useMemo } from 'react';
import { ArrowLeft, ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { buildMonthCalendarData, getDayCheckinSummary } from '../services/habitAnalyticsService';

const WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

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
  const selectedDaySummary = getDayCheckinSummary(transactions, selectedDate);
  const selectedDayLabel = new Date(`${selectedDate}T00:00:00`).toLocaleDateString('en-IN', {
    weekday: 'long',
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
      className="fixed inset-0 z-50 bg-slate-950/50 sm:backdrop-blur-xs flex justify-center animate-fade-in"
      data-testid="expense-calendar-modal"
    >
      <div className="w-full sm:max-w-lg sm:my-6 sm:rounded-3xl bg-[#F4F7FB] dark:bg-[#070B14] sm:border sm:border-slate-200/80 dark:sm:border-white/10 flex flex-col h-full sm:h-auto sm:max-h-[90vh] overflow-hidden shadow-2xl">
        {/* Native Top Bar */}
        <div className="px-4 pt-4 pb-2 flex items-center justify-between">
          <button
            type="button"
            onClick={onClose}
            aria-label="Back"
            className="w-9 h-9 rounded-full bg-white dark:bg-[#111B2E] border border-slate-200/80 dark:border-white/10 flex items-center justify-center text-[#0B1220] dark:text-white cursor-pointer"
          >
            <ArrowLeft size={17} />
          </button>
          <div className="text-center">
            <div className="text-sm font-bold text-[#0B1220] dark:text-white">{monthLabel}</div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
              {formatCurrency(monthTotal)} across {cal.loggedDaysCount} days
            </div>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => shiftMonth(-1)}
              aria-label="Previous month"
              className="w-8 h-8 rounded-full bg-white dark:bg-[#111B2E] border border-slate-200/80 dark:border-white/10 flex items-center justify-center text-slate-600 dark:text-slate-300 cursor-pointer"
            >
              <ChevronLeft size={15} />
            </button>
            <button
              type="button"
              onClick={() => shiftMonth(1)}
              aria-label="Next month"
              className="w-8 h-8 rounded-full bg-white dark:bg-[#111B2E] border border-slate-200/80 dark:border-white/10 flex items-center justify-center text-slate-600 dark:text-slate-300 cursor-pointer"
            >
              <ChevronRight size={15} />
            </button>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-4 pb-6 pt-2 space-y-4">
          {/* Clean Calendar Card */}
          <div className="p-3.5 rounded-2xl bg-white dark:bg-[#111B2E] border border-slate-200/70 dark:border-white/10 space-y-2">
            <div className="grid grid-cols-7 text-center">
              {WEEKDAYS.map((wd, idx) => (
                <div key={`${wd}-${idx}`} className="text-[11px] font-semibold text-slate-400 py-1">
                  {wd}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-y-1">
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
                    className={`h-11 flex flex-col items-center justify-center gap-1 ${
                      isFuture ? 'opacity-30 cursor-default' : 'cursor-pointer'
                    }`}
                  >
                    <span
                      className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold tabular-nums transition-all ${
                        isSelected
                          ? 'bg-[#0B1220] dark:bg-white text-white dark:text-[#0B1220]'
                          : heatHigh
                          ? 'bg-[#1D72B8]/18 text-[#1D72B8] dark:text-[#60A5FA]'
                          : isToday
                          ? 'ring-1 ring-[#1D72B8] text-[#1D72B8] dark:text-[#60A5FA]'
                          : 'text-[#0B1220] dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/5'
                      }`}
                    >
                      {day.dayNum}
                    </span>
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        isLogged
                          ? 'bg-[#1D72B8] dark:bg-[#60A5FA]'
                          : isReviewed
                          ? 'bg-emerald-500'
                          : 'bg-transparent'
                      }`}
                    />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Selected Day Ledger */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between px-1">
              <div>
                <div className="text-sm font-bold text-[#0B1220] dark:text-white">{selectedDayLabel}</div>
                <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  {selectedDaySummary.expenseCount > 0
                    ? `${formatCurrency(selectedDaySummary.totalSpent)} · ${selectedDaySummary.expenseCount} ${selectedDaySummary.expenseCount === 1 ? 'entry' : 'entries'}`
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
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#1D72B8] text-white text-xs font-bold cursor-pointer"
                >
                  <Plus size={13} />
                  <span>Check in</span>
                </button>
              )}
            </div>

            {selectedDaySummary.transactions.length > 0 && (
              <div className="rounded-2xl bg-white dark:bg-[#111B2E] border border-slate-200/70 dark:border-white/10 divide-y divide-slate-100 dark:divide-white/5 overflow-hidden">
                {selectedDaySummary.transactions.map((tx) => (
                  <div key={tx.id} className="px-4 py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-[#0B1220] dark:text-white truncate">
                        {tx.description || tx.category}
                      </div>
                      <div className="text-xs text-slate-400">
                        {tx.category} · {tx.payment_mode || 'UPI'}
                      </div>
                    </div>
                    <span className="text-sm font-bold text-[#0B1220] dark:text-white tabular-nums shrink-0">
                      {formatCurrency(Math.abs(parseFloat(tx.amount) || 0))}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
