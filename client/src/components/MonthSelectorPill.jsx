import React, { useState } from 'react';
import { Calendar, ChevronDown, ChevronLeft, ChevronRight, Check } from 'lucide-react';

/**
 * Unified frosted-glass Month Selector Pill with quick < / > steppers and dropdown.
 * Matches PocketNook's circular frosted-glass top-bar controls on Mobile and Desktop.
 */
export default function MonthSelectorPill({
  selectedMonth,
  availableMonths = [],
  onSelectMonth,
  variant = 'mobile',
  dropdownAlign = 'center'
}) {
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const currentCalendarMonth = new Date().toISOString().slice(0, 7);
  const isCurrentMonthSelected = !selectedMonth || selectedMonth === currentCalendarMonth;

  const formatMonthName = (monthKey) => {
    if (!monthKey || monthKey === 'all') return 'All Time';
    const [year, month] = monthKey.split('-');
    const date = new Date(parseInt(year, 10), parseInt(month, 10) - 1, 1);
    return date.toLocaleString('default', { month: 'short', year: 'numeric' });
  };

  // availableMonths is ordered newest -> oldest
  const currentIndex = availableMonths.indexOf(selectedMonth);
  const canStepOlder = availableMonths.length > 1 && currentIndex !== -1 && currentIndex < availableMonths.length - 1;
  const canStepNewer = availableMonths.length > 1 && currentIndex > 0;

  const handleStepOlder = () => {
    if (!canStepOlder || !onSelectMonth) return;
    onSelectMonth(availableMonths[currentIndex + 1]);
  };

  const handleStepNewer = () => {
    if (!canStepNewer || !onSelectMonth) return;
    onSelectMonth(availableMonths[currentIndex - 1]);
  };

  const isMobile = variant === 'mobile';
  const pillClasses = isMobile
    ? 'h-10 bg-white/90 dark:bg-white/10 backdrop-blur-md border border-white/70 dark:border-white/10 shadow-xs'
    : 'h-9 bg-white/90 dark:bg-[#111B2E] border border-slate-200/80 dark:border-white/10 shadow-xs';

  const alignClass = dropdownAlign === 'right' ? 'right-0' : 'left-1/2 -translate-x-1/2';

  return (
    <div className="relative inline-flex items-center justify-center" data-testid="month-selector-pill">
      <div className={`inline-flex items-center gap-0.5 p-1 rounded-full ${pillClasses}`}>
        {availableMonths.length > 1 && onSelectMonth && (
          <button
            type="button"
            onClick={handleStepOlder}
            disabled={!canStepOlder}
            aria-label="Previous month"
            title="Previous month"
            className="w-7 h-7 rounded-full flex items-center justify-center text-slate-500 dark:text-slate-300 hover:bg-slate-100/90 dark:hover:bg-white/10 hover:text-[#0B1220] dark:hover:text-white disabled:opacity-30 disabled:pointer-events-none transition-colors cursor-pointer"
          >
            <ChevronLeft size={14} strokeWidth={2.2} />
          </button>
        )}

        <button
          type="button"
          onClick={() => setDropdownOpen((o) => !o)}
          aria-label="Select Month"
          className="inline-flex items-center gap-1.5 px-2 py-1 rounded-full hover:bg-slate-100/80 dark:hover:bg-white/10 text-[#0B1220] dark:text-white text-[13px] font-bold tracking-tight transition-colors cursor-pointer"
        >
          <span className="w-6 h-6 rounded-full bg-[#1D72B8]/12 dark:bg-blue-400/15 text-[#1D72B8] dark:text-[#60A5FA] flex items-center justify-center flex-shrink-0">
            <Calendar size={12} strokeWidth={2.3} />
          </span>
          <span className="whitespace-nowrap">{formatMonthName(selectedMonth)}</span>
          {isCurrentMonthSelected && (
            <span
              className="w-1.5 h-1.5 rounded-full bg-emerald-500 flex-shrink-0"
              title="Current month"
            />
          )}
          <ChevronDown
            size={13}
            strokeWidth={2.2}
            className={`text-slate-400 transition-transform duration-200 ${dropdownOpen ? 'rotate-180' : ''}`}
          />
        </button>

        {availableMonths.length > 1 && onSelectMonth && (
          <button
            type="button"
            onClick={handleStepNewer}
            disabled={!canStepNewer}
            aria-label="Next month"
            title="Next month"
            className="w-7 h-7 rounded-full flex items-center justify-center text-slate-500 dark:text-slate-300 hover:bg-slate-100/90 dark:hover:bg-white/10 hover:text-[#0B1220] dark:hover:text-white disabled:opacity-30 disabled:pointer-events-none transition-colors cursor-pointer"
          >
            <ChevronRight size={14} strokeWidth={2.2} />
          </button>
        )}
      </div>

      {dropdownOpen && availableMonths && availableMonths.length > 0 && (
        <>
          <div className="fixed inset-0 z-30" onClick={() => setDropdownOpen(false)} />
          <div
            className={`absolute top-full ${alignClass} mt-2 w-48 bg-white dark:bg-[#111B2E] rounded-2xl shadow-xl border border-slate-200/90 dark:border-white/10 p-1.5 z-40 max-h-64 overflow-y-auto animate-dropdown`}
          >
            <div className="px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Select Month
            </div>
            {availableMonths.map((m) => {
              const isSelected = selectedMonth === m;
              const isNow = m === currentCalendarMonth;
              return (
                <button
                  key={m}
                  type="button"
                  onClick={() => {
                    if (onSelectMonth) onSelectMonth(m);
                    setDropdownOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#1D72B8] text-white font-bold'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/5'
                  }`}
                >
                  <span className="flex items-center gap-1.5">
                    <span>{formatMonthName(m)}</span>
                    {isNow && (
                      <span
                        className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full ${
                          isSelected
                            ? 'bg-white/20 text-white'
                            : 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400'
                        }`}
                      >
                        Now
                      </span>
                    )}
                  </span>
                  {isSelected && <Check size={13} strokeWidth={2.5} />}
                </button>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
