import React, { useState, useEffect, useMemo } from 'react';
import { ArrowLeft, ChevronLeft, ChevronRight, Plus, CheckCircle2 } from 'lucide-react';
import CategoryIcon from './CategoryIcon';
import { buildMonthCalendarData, getDayCheckinSummary } from '../services/habitAnalyticsService';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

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
  const dailyAvg = cal.loggedDaysCount > 0 ? monthTotal / cal.loggedDaysCount : 0;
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
      className="fixed inset-0 z-50 bg-slate-950/60 sm:backdrop-blur-xs flex justify-center animate-fade-in"
      data-testid="expense-calendar-modal"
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
            Activity Calendar
          </span>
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
        <div className="flex-1 overflow-y-auto px-4 pb-6 space-y-4">
          {/* Month Summary Banner */}
          <div className="rounded-2xl p-4 bg-gradient-to-br from-[#0F1B33] via-[#13284A] to-[#1D4E89] text-white shadow-md flex items-center justify-between gap-3">
            <div>
              <div className="text-xs font-medium text-blue-100/80">{monthLabel}</div>
              <div className="text-2xl font-extrabold tabular-nums mt-0.5">
                {formatCurrency(monthTotal)}
              </div>
            </div>
            <div className="text-right text-xs text-blue-100/80 tabular-nums space-y-0.5">
              <div>
                <strong className="text-white">{cal.loggedDaysCount}</strong> active days
              </div>
              <div>
                Avg <strong className="text-white">{formatCurrency(dailyAvg)}</strong>/day
              </div>
            </div>
          </div>

          {/* Calendar Grid */}
          <div className="p-3.5 rounded-2xl bg-white dark:bg-[#111B2E] border border-slate-200/80 dark:border-white/10 shadow-xs space-y-2.5">
            <div className="grid grid-cols-7 text-center">
              {WEEKDAYS.map((wd) => (
                <div key={wd} className="text-[10.5px] font-bold text-slate-400 py-1">
                  {wd}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1">
              {Array.from({ length: cal.firstWeekday }).map((_, i) => (
                <div key={`pad-${i}`} className="h-10" />
              ))}
              {cal.days.map((day) => {
                const isLogged = day.status === 'logged';
                const isReviewed = day.status === 'reviewed';
                const isFuture = day.status === 'future';
                const isSelected = day.dateStr === selectedDate;
                const isToday = day.dateStr === todayIso;
                const ratio = isLogged && maxDaySpend > 0 ? day.totalSpent / maxDaySpend : 0;

                return (
                  <button
                    key={day.dateStr}
                    type="button"
                    disabled={isFuture}
                    onClick={() => setSelectedDate(day.dateStr)}
                    className={`h-10 rounded-xl flex flex-col items-center justify-center text-xs font-bold tabular-nums transition-all ${
                      isFuture
                        ? 'opacity-30 text-slate-400 cursor-default'
                        : isSelected
                        ? 'bg-[#1D72B8] text-white shadow-sm cursor-pointer'
                        : ratio >= 0.6
                        ? 'bg-[#1D72B8]/25 text-[#0B1220] dark:text-white cursor-pointer'
                        : isLogged
                        ? 'bg-[#1D72B8]/10 text-[#1D72B8] dark:text-[#60A5FA] cursor-pointer'
                        : isReviewed
                        ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 cursor-pointer'
                        : `text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5 cursor-pointer ${
                            isToday ? 'ring-1 ring-[#1D72B8]' : ''
                          }`
                    }`}
                  >
                    <span className="leading-none">{day.dayNum}</span>
                    {isLogged && !isSelected && (
                      <span className="w-1 h-1 rounded-full bg-[#1D72B8] dark:bg-[#60A5FA] mt-1" />
                    )}
                    {isReviewed && !isSelected && <CheckCircle2 size={8} className="mt-0.5" />}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-center gap-4 pt-1 text-[10.5px] font-medium text-slate-400">
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#1D72B8]" /> Spent
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-500" /> Reviewed ₹0
              </span>
            </div>
          </div>

          {/* Selected Day Transactions */}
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
              <div className="space-y-2">
                {selectedDaySummary.transactions.map((tx) => (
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
