import React, { useState, useEffect, useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';

/**
 * Expanded Money-Card popup displayed over a frosted backdrop.
 * Follows 60fps compositor-only (transform + opacity), asymmetric enter/exit timing,
 * and tiered prefers-reduced-motion accessibility.
 */
export default function BudgetModal({
  isOpen,
  onClose,
  dashboardData,
  selectedMonth,
  formatCurrency
}) {
  const [shouldRender, setShouldRender] = useState(isOpen);
  const [isVisible, setIsVisible] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });
  const closeTimerRef = useRef(null);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const exitMs = reducedMotion ? 140 : 180;
  const enterMs = reducedMotion ? 150 : 260;

  const handleDismiss = useCallback(() => {
    setIsVisible(false);
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    closeTimerRef.current = setTimeout(() => {
      onClose();
    }, exitMs);
  }, [onClose, exitMs]);

  useEffect(() => {
    let rafId1;
    let rafId2;
    let timerId;

    if (isOpen) {
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
      setShouldRender(true);
      rafId1 = requestAnimationFrame(() => {
        rafId2 = requestAnimationFrame(() => setIsVisible(true));
      });
    } else {
      setIsVisible(false);
      timerId = setTimeout(() => setShouldRender(false), exitMs);
    }

    return () => {
      if (rafId1) cancelAnimationFrame(rafId1);
      if (rafId2) cancelAnimationFrame(rafId2);
      if (timerId) clearTimeout(timerId);
    };
  }, [isOpen, exitMs]);

  useEffect(() => {
    return () => {
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!shouldRender) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') handleDismiss();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [shouldRender, handleDismiss]);

  if (!shouldRender) return null;

  const budget = Number(dashboardData?.budget || 0);
  const spent = Number(dashboardData?.total_spent || 0);
  const remaining = budget - spent;
  const isOverBudget = budget > 0 && remaining < 0;
  const percentSpentVal = budget > 0 ? Math.round((spent / budget) * 1000) / 10 : 0;
  const percentLeftVal = Math.max(0, Math.round((100 - percentSpentVal) * 10) / 10);

  // Daily safe pace for remaining days in the current month
  const now = new Date();
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const daysLeft = Math.max(1, daysInMonth - now.getDate() + 1);
  const safePerDay = budget > 0 ? Math.max(0, remaining / daysLeft) : 0;

  return createPortal(
    <div
      data-testid="budget-card-backdrop"
      onClick={handleDismiss}
      style={{
        touchAction: 'none',
        transition: `opacity ${isVisible ? enterMs : exitMs}ms ${isVisible ? 'cubic-bezier(0.16, 1, 0.3, 1)' : 'cubic-bezier(0.4, 0, 1, 1)'}`
      }}
      className={`fixed inset-0 z-50 flex items-center justify-center p-5 bg-slate-950/55 backdrop-blur-md ${
        isVisible ? 'opacity-100' : 'opacity-0'
      }`}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Budget Card Details"
        onClick={(e) => e.stopPropagation()}
        style={{
          willChange: 'transform, opacity',
          transition: reducedMotion
            ? `opacity ${enterMs}ms ease`
            : `transform ${isVisible ? enterMs : exitMs}ms ${isVisible ? 'cubic-bezier(0.16, 1, 0.3, 1)' : 'cubic-bezier(0.4, 0, 1, 1)'}, opacity ${isVisible ? enterMs : exitMs}ms ease`,
          transform: reducedMotion
            ? 'none'
            : isVisible
            ? 'translate3d(0, 0, 0) scale(1)'
            : 'translate3d(0, 14px, 0) scale(0.93)',
          opacity: isVisible ? 1 : 0
        }}
        className="relative overflow-hidden w-full max-w-sm rounded-[26px] p-6 bg-gradient-to-br from-[#0F1B33] via-[#13284A] to-[#1D5E9E] dark:from-[#F2F6FC] dark:via-[#E3ECF8] dark:to-[#CFE0F5] text-white dark:text-[#0B1220] border border-white/25 dark:border-white/90 shadow-[0_24px_60px_-12px_rgba(11,18,32,0.7),inset_0_1px_0_rgba(255,255,255,0.3)] space-y-5"
      >
        {/* Subtle metallic sheen */}
        <div className="pointer-events-none absolute -top-14 -right-14 w-44 h-44 rounded-full bg-white/15 dark:bg-[#1D72B8]/15 blur-2xl" />

        {/* Top Row: EMV Chip + Brand + Status */}
        <div className="relative flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-6 rounded-md bg-gradient-to-br from-amber-200 via-amber-300 to-amber-500/90 border border-white/30 shadow-inner flex items-center justify-center flex-shrink-0">
              <div className="w-4 h-3 border border-amber-700/35 rounded-[2px]" />
            </div>
            <span className="text-[10px] font-bold tracking-[0.14em] uppercase text-white/75 dark:text-[#0B1220]/65 truncate">
              {budget > 0 ? 'Remaining Budget' : 'Monthly Budget'}
            </span>
          </div>

          {budget > 0 && (
            <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold flex-shrink-0 ${
              isOverBudget
                ? 'bg-rose-500/25 text-rose-200 dark:bg-rose-500/15 dark:text-rose-700'
                : percentSpentVal >= 80
                ? 'bg-amber-400/25 text-amber-100 dark:bg-amber-500/15 dark:text-amber-700'
                : 'bg-emerald-400/20 text-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-700'
            }`}>
              {isOverBudget ? 'Over Limit' : percentSpentVal >= 80 ? 'Near Limit' : 'On Track'}
            </span>
          )}
        </div>

        {/* Balance Hero */}
        <div className="relative space-y-1">
          <div className="flex items-baseline justify-between gap-2">
            <span className={`text-3xl sm:text-4xl font-extrabold tracking-tight tabular-nums ${
              isOverBudget ? 'text-rose-300 dark:text-rose-600' : 'text-white dark:text-[#0B1220]'
            }`}>
              {budget > 0
                ? (isOverBudget ? `-${formatCurrency(Math.abs(remaining))}` : formatCurrency(remaining))
                : 'No Limit Set'}
            </span>
            {budget > 0 && (
              <span className="text-xs font-semibold text-white/70 dark:text-[#0B1220]/60 tabular-nums">
                / {formatCurrency(budget)}
              </span>
            )}
          </div>
          <p className="text-[11px] font-mono tracking-wider text-white/60 dark:text-[#0B1220]/55">
            •••• {selectedMonth || 'BUDGET'}
          </p>
        </div>

        {/* Progress Bar */}
        {budget > 0 && (
          <div className="relative space-y-1.5">
            <div className="w-full h-2 rounded-full bg-white/15 dark:bg-[#0B1220]/12 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  percentSpentVal >= 100
                    ? 'bg-rose-400 dark:bg-rose-500'
                    : percentSpentVal >= 80
                    ? 'bg-amber-300 dark:bg-amber-500'
                    : 'bg-sky-300 dark:bg-[#1D72B8]'
                }`}
                style={{ width: `${Math.min(percentSpentVal, 100)}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[11px] font-semibold text-white/75 dark:text-[#0B1220]/65 tabular-nums">
              <span>{percentSpentVal}% used</span>
              <span>{percentLeftVal}% left</span>
            </div>
          </div>
        )}

        {/* Card Breakdown Strip */}
        <div className="relative grid grid-cols-3 gap-2 rounded-2xl bg-white/10 dark:bg-[#0B1220]/8 border border-white/10 dark:border-[#0B1220]/10 p-3">
          <div>
            <span className="text-[10px] text-white/65 dark:text-[#0B1220]/60 block">Spent</span>
            <span className="text-xs font-bold tabular-nums mt-0.5 block truncate">
              {formatCurrency(spent)}
            </span>
          </div>
          <div>
            <span className="text-[10px] text-white/65 dark:text-[#0B1220]/60 block">Limit</span>
            <span className="text-xs font-bold tabular-nums mt-0.5 block truncate">
              {budget > 0 ? formatCurrency(budget) : '—'}
            </span>
          </div>
          <div>
            <span className="text-[10px] text-white/65 dark:text-[#0B1220]/60 block">Safe / Day</span>
            <span className="text-xs font-bold tabular-nums mt-0.5 block truncate">
              {budget > 0 ? formatCurrency(Math.round(safePerDay)) : '—'}
            </span>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
