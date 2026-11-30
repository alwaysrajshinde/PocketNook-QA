import React, { useState, useEffect, useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';

/**
 * Advanced Apple-Wallet / Metal-Card FLIP expansion modal.
 * Flies from the tapped card's exact bounding rect into center focus with 3D perspective,
 * diagonal metallic sheen sweep, interactive 3D pointer/touch tilt, and staggered breakdown reveal.
 */
export default function BudgetModal({
  isOpen,
  onClose,
  sourceRect = null,
  dashboardData,
  selectedMonth,
  formatCurrency
}) {
  const [shouldRender, setShouldRender] = useState(isOpen);
  const [phase, setPhase] = useState('closed'); // 'closed' | 'entering' | 'open' | 'closing'
  const [flipTransform, setFlipTransform] = useState('translate3d(0, 24px, 0) scale(0.9)');
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50, active: false });
  const [sheenRun, setSheenRun] = useState(false);

  const cardRef = useRef(null);
  const closeTimerRef = useRef(null);
  const sheenTimerRef = useRef(null);

  const [reducedMotion, setReducedMotion] = useState(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const computeInvertedTransform = useCallback(() => {
    if (reducedMotion || !sourceRect || !cardRef.current) {
      return 'translate3d(0, 20px, 0) scale(0.92)';
    }
    const target = cardRef.current.getBoundingClientRect();
    if (!target.width || !target.height) {
      return 'translate3d(0, 20px, 0) scale(0.92)';
    }
    const dx = (sourceRect.left + sourceRect.width / 2) - (target.left + target.width / 2);
    const dy = (sourceRect.top + sourceRect.height / 2) - (target.top + target.height / 2);
    const sx = Math.max(0.4, Math.min(1.2, sourceRect.width / target.width));
    const sy = Math.max(0.4, Math.min(1.2, sourceRect.height / target.height));
    return `perspective(1100px) translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0) scale(${sx.toFixed(3)}, ${sy.toFixed(3)}) rotateX(8deg)`;
  }, [sourceRect, reducedMotion]);

  const exitMs = reducedMotion ? 140 : 250;

  const handleDismiss = useCallback(() => {
    if (phase === 'closing' || phase === 'closed') return;
    setTilt({ rx: 0, ry: 0, gx: 50, gy: 50, active: false });
    setSheenRun(false);
    setFlipTransform(computeInvertedTransform());
    setPhase('closing');

    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    closeTimerRef.current = setTimeout(() => {
      setShouldRender(false);
      setPhase('closed');
      onClose();
    }, exitMs);
  }, [phase, computeInvertedTransform, onClose, exitMs]);

  useEffect(() => {
    let raf1;
    let raf2;
    if (isOpen) {
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
      if (sheenTimerRef.current) clearTimeout(sheenTimerRef.current);
      setSheenRun(false);
      setTilt({ rx: 0, ry: 0, gx: 50, gy: 50, active: false });
      setShouldRender(true);
      setPhase('entering');

      raf1 = requestAnimationFrame(() => {
        setFlipTransform(computeInvertedTransform());
        raf2 = requestAnimationFrame(() => {
          setPhase('open');
          setFlipTransform('perspective(1100px) translate3d(0, 0, 0) scale(1, 1) rotateX(0deg)');
          if (!reducedMotion) {
            sheenTimerRef.current = setTimeout(() => setSheenRun(true), 140);
          }
        });
      });
    } else if (shouldRender) {
      setPhase('closing');
      setFlipTransform(computeInvertedTransform());
      closeTimerRef.current = setTimeout(() => {
        setShouldRender(false);
        setPhase('closed');
      }, exitMs);
    }

    return () => {
      if (raf1) cancelAnimationFrame(raf1);
      if (raf2) cancelAnimationFrame(raf2);
    };
  }, [isOpen, shouldRender, computeInvertedTransform, exitMs, reducedMotion]);

  useEffect(() => {
    return () => {
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
      if (sheenTimerRef.current) clearTimeout(sheenTimerRef.current);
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

  const handlePointerMove = (e) => {
    if (reducedMotion || phase !== 'open' || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    const ry = (x - 0.5) * 11;
    const rx = (0.5 - y) * 11;
    setTilt({ rx, ry, gx: x * 100, gy: y * 100, active: true });
  };

  const handlePointerLeave = () => {
    if (tilt.active) {
      setTilt({ rx: 0, ry: 0, gx: 50, gy: 50, active: false });
    }
  };

  if (!shouldRender) return null;

  const isBackdropVisible = phase === 'open';
  const budget = Number(dashboardData?.budget || 0);
  const spent = Number(dashboardData?.total_spent || 0);
  const remaining = budget - spent;
  const isOverBudget = budget > 0 && remaining < 0;
  const percentSpentVal = budget > 0 ? Math.round((spent / budget) * 1000) / 10 : 0;
  const percentLeftVal = Math.max(0, Math.round((100 - percentSpentVal) * 10) / 10);

  const now = new Date();
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const daysLeft = Math.max(1, daysInMonth - now.getDate() + 1);
  const safePerDay = budget > 0 ? Math.max(0, remaining / daysLeft) : 0;

  const activeTransform = tilt.active && phase === 'open'
    ? `perspective(1100px) translate3d(0, 0, 0) scale(1.015) rotateX(${tilt.rx.toFixed(2)}deg) rotateY(${tilt.ry.toFixed(2)}deg)`
    : flipTransform;

  const cardTransition = reducedMotion
    ? 'opacity 150ms ease'
    : tilt.active
    ? 'transform 90ms ease-out'
    : phase === 'open'
    ? 'transform 390ms cubic-bezier(0.22, 1.12, 0.36, 1), opacity 220ms ease'
    : 'transform 240ms cubic-bezier(0.4, 0, 0.2, 1), opacity 200ms ease';

  return createPortal(
    <div
      data-testid="budget-card-backdrop"
      onClick={handleDismiss}
      style={{
        touchAction: 'none',
        transition: `opacity ${isBackdropVisible ? 260 : exitMs}ms ${isBackdropVisible ? 'cubic-bezier(0.16, 1, 0.3, 1)' : 'ease-in'}`
      }}
      className={`fixed inset-0 z-50 flex items-center justify-center p-5 bg-slate-950/55 backdrop-blur-md ${
        isBackdropVisible ? 'opacity-100' : 'opacity-0'
      }`}
    >
      <div
        ref={cardRef}
        role="dialog"
        aria-modal="true"
        aria-label="Budget Card Details"
        onClick={(e) => e.stopPropagation()}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        style={{
          willChange: 'transform, opacity',
          transform: activeTransform,
          opacity: phase === 'open' ? 1 : phase === 'entering' ? 0.85 : 0,
          transition: cardTransition
        }}
        className="relative overflow-hidden w-full max-w-sm rounded-[26px] p-6 bg-gradient-to-br from-[#0F1B33] via-[#13284A] to-[#1D5E9E] dark:from-[#F2F6FC] dark:via-[#E3ECF8] dark:to-[#CFE0F5] text-white dark:text-[#0B1220] border border-white/25 dark:border-white/90 shadow-[0_28px_70px_-14px_rgba(11,18,32,0.75),inset_0_1px_0_rgba(255,255,255,0.35)] space-y-5 select-none"
      >
        {/* Interactive Pointer Specular Glare */}
        {!reducedMotion && (
          <div
            className="pointer-events-none absolute inset-0 transition-opacity duration-300"
            style={{
              opacity: tilt.active ? 0.35 : 0.14,
              background: `radial-gradient(circle at ${tilt.gx}% ${tilt.gy}%, rgba(255,255,255,0.55), transparent 55%)`
            }}
          />
        )}

        {/* Diagonal Specular Light Sweep on Card Landing */}
        {!reducedMotion && (
          <div
            className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 bg-gradient-to-r from-transparent via-white/30 dark:via-white/60 to-transparent"
            style={{
              transform: sheenRun
                ? 'translateX(340%) skewX(-22deg)'
                : 'translateX(-40%) skewX(-22deg)',
              transition: sheenRun ? 'transform 700ms cubic-bezier(0.22, 1, 0.36, 1)' : 'none'
            }}
          />
        )}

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

        {/* Staggered Card Breakdown Strip */}
        <div
          style={{
            transition: reducedMotion
              ? 'none'
              : 'opacity 260ms ease 110ms, transform 280ms cubic-bezier(0.16, 1, 0.3, 1) 110ms',
            opacity: phase === 'open' ? 1 : 0,
            transform: phase === 'open' || reducedMotion ? 'translate3d(0, 0, 0)' : 'translate3d(0, 8px, 0)'
          }}
          className="relative grid grid-cols-3 gap-2 rounded-2xl bg-white/10 dark:bg-[#0B1220]/8 border border-white/10 dark:border-[#0B1220]/10 p-3"
        >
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
