import React, { useState, useEffect, useMemo } from 'react';
import { X, ChevronLeft, ChevronRight, Plus, CheckCircle2 } from 'lucide-react';
import CategoryIcon from './CategoryIcon';
import { buildMonthCalendarData, getDayCheckinSummary } from '../services/habitAnalyticsService';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function formatTileAmount(val) {
  const n = Math.round(Number(val) || 0);
  if (n >= 100000) return `₹${(n / 100000).toFixed(1).replace(/\.0$/, '')}L`;
  if (n >= 10000) return `₹${(n / 1000).toFixed(1).replace(/\.0$/, '')}k`;
  return `₹${n.toLocaleString('en-IN')}`;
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

  const isCurrentMonth = monthStr === todayIso.slice(0, 7);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-slate-950/60 animate-fade-in"
      data-testid="expense-calendar-modal"
    >
      <div className="fixed inset-0" onClick={onClose} />
      <div className="relative z-10 w-full sm:max-w-md max-h-[90vh] flex flex-col bg-white dark:bg-[#0B1220] rounded-t-3xl sm:rounded-3xl shadow-2xl border border-slate-200/80 dark:border-white/10 overflow-hidden animate-slide-up">
        {/* Drag Handle + Header */}
        <div className="px-5 pt-3 pb-3 border-b border-slate-100 dark:border-white/10">
          <div className="w-10 h-1 rounded-full bg-slate-200 dark:bg-white/15 mx-auto mb-3 sm:hidden" />
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-extrabold text-[#0B1220] dark:text-white">Activity Calendar</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {formatCurrency(monthTotal)} spent · {cal.loggedDaysCount} days · Avg {formatCurrency(dailyAvg)}/d
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close activity calendar"
              className="w-8 h-8 rounded-full bg-slate-100 dark:bg-white/10 flex items-center justify-center text-slate-500 dark:text-slate-300 cursor-pointer"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
          {/* Month Switcher */}
          <div className="flex items-center justify-between px-1">
            <button
              type="button"
              onClick={() => shiftMonth(-1)}
              aria-label="Previous month"
              className="w-8 h-8 rounded-full bg-slate-100 dark:bg-white/10 flex items-center justify-center text-slate-600 dark:text-slate-300 cursor-pointer"
            >
              <ChevronLeft size={16} />
            </button>
            <div className="flex items-center gap-2">
              <span className="text-sm font-extrabold text-[#0B1220] dark:text-white">{monthLabel}</span>
              {!isCurrentMonth && (
                <button
                  type="button"
                  onClick={() => {
                    setMonthStr(todayIso.slice(0, 7));
                    setSelectedDate(todayIso);
                  }}
                  className="px-2 py-0.5 rounded-full bg-[#1D72B8]/10 text-[#1D72B8] dark:text-[#60A5FA] text-[10.5px] font-bold cursor-pointer"
                >
                  Today
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={() => shiftMonth(1)}
              aria-label="Next month"
              className="w-8 h-8 rounded-full bg-slate-100 dark:bg-white/10 flex items-center justify-center text-slate-600 dark:text-slate-300 cursor-pointer"
            >
              <ChevronRight size={16} />
            </button>
          </div>

          {/* Tile Calendar Grid (matching reference) */}
          <div className="p-3 rounded-2xl bg-slate-50/90 dark:bg-[#0F172A] border border-slate-200/80 dark:border-white/10 space-y-2">
            <div className="grid grid-cols-7 gap-1 text-center">
              {WEEKDAYS.map((wd) => (
                <div key={wd} className="text-[10.5px] font-bold text-slate-400 py-1">
                  {wd}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1.5">
              {Array.from({ length: cal.firstWeekday }).map((_, i) => (
                <div key={`pad-${i}`} className="h-12" />
              ))}
              {cal.days.map((day) => {
                const isLogged = day.status === 'logged';
                const isReviewed = day.status === 'reviewed';
                const isFuture = day.status === 'future';
                const isSelected = day.dateStr === selectedDate;
                const isToday = day.dateStr === todayIso;
                const isHigh = isLogged && maxDaySpend > 0 && day.totalSpent / maxDaySpend >= 0.7;

                return (
                  <button
                    key={day.dateStr}
                    type="button"
                    disabled={isFuture}
                    onClick={() => setSelectedDate(day.dateStr)}
                    className={`h-12 rounded-xl flex flex-col items-center justify-center transition-all border ${
                      isFuture
                        ? 'opacity-30 border-transparent text-slate-400 cursor-default'
                        : isSelected
                        ? 'bg-[#1D72B8] border-[#1D72B8] text-white shadow-sm cursor-pointer'
                        : isLogged
                        ? isHigh
                          ? 'bg-[#1D72B8]/18 dark:bg-[#1D72B8]/25 border-[#1D72B8]/55 text-[#0B1220] dark:text-white cursor-pointer'
                          : 'bg-[#1D72B8]/8 dark:bg-[#1D72B8]/14 border-[#1D72B8]/35 text-[#1D72B8] dark:text-[#93C5FD] cursor-pointer'
                        : isReviewed
                        ? 'bg-emerald-500/10 border-emerald-500/35 text-emerald-700 dark:text-emerald-300 cursor-pointer'
                        : `bg-white/70 dark:bg-white/[0.03] border-slate-200/80 dark:border-white/10 text-slate-700 dark:text-slate-300 cursor-pointer ${
                            isToday ? 'ring-1 ring-[#1D72B8]' : ''
                          }`
                    }`}
                  >
                    <span className={`text-xs font-extrabold leading-none tabular-nums ${
                      isSelected ? 'text-white' : isLogged ? 'text-[#0B1220] dark:text-white' : ''
                    }`}>
                      {day.dayNum}
                    </span>
                    {isLogged && (
                      <span className={`text-[9.5px] font-bold leading-none tabular-nums mt-1 truncate max-w-[94%] ${
                        isSelected ? 'text-blue-100' : 'text-[#1D72B8] dark:text-[#7DD3FC]'
                      }`}>
                        {formatTileAmount(day.totalSpent)}
                      </span>
                    )}
                    {isReviewed && <CheckCircle2 size={10} className="mt-1" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Selected Day Breakdown */}
          <div className="p-4 rounded-2xl bg-slate-50/90 dark:bg-[#111B2E] border border-slate-200/70 dark:border-white/10 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="text-sm font-extrabold text-[#0B1220] dark:text-white">{selectedDayLabel}</div>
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
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#1D72B8] text-white text-xs font-bold cursor-pointer shrink-0"
                >
                  <Plus size={13} />
                  <span>Check in</span>
                </button>
              )}
            </div>

            {selectedDaySummary.transactions.length > 0 && (
              <div className="divide-y divide-slate-200/70 dark:divide-white/5 pt-1 border-t border-slate-200/70 dark:border-white/10">
                {selectedDaySummary.transactions.map((tx) => (
                  <div key={tx.id} className="py-2.5 flex items-center justify-between gap-2.5">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-8 h-8 rounded-lg bg-[#1D72B8]/10 flex items-center justify-center shrink-0">
                        <CategoryIcon name={tx.category} color="#1D72B8" size={14} />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-[#0B1220] dark:text-white truncate">
                          {tx.description || tx.category}
                        </div>
                        <div className="text-[11px] text-slate-400 truncate">{tx.category}</div>
                      </div>
                    </div>
                    <span className="text-xs font-bold text-[#0B1220] dark:text-white tabular-nums shrink-0">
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
