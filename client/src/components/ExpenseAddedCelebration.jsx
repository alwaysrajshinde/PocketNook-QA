import React, { useEffect, useState } from 'react';

function easeOutExpo(t) {
  return t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
}

const GLINTS = [
  { tx: '-34px', ty: '-36px', delay: '360ms', size: 'w-2 h-2', color: 'bg-amber-300' },
  { tx: '36px', ty: '-34px', delay: '390ms', size: 'w-2 h-2', color: 'bg-emerald-300' },
  { tx: '-18px', ty: '-48px', delay: '420ms', size: 'w-1.5 h-1.5', color: 'bg-sky-300' },
  { tx: '20px', ty: '-46px', delay: '440ms', size: 'w-1.5 h-1.5', color: 'bg-amber-200' },
  { tx: '0px', ty: '-54px', delay: '380ms', size: 'w-2 h-2', color: 'bg-emerald-400' }
];

export default function ExpenseAddedCelebration({
  celebration,
  formatCurrency = (v) => `₹${Math.round(Number(v || 0)).toLocaleString('en-IN')}`,
  onDismiss
}) {
  const [displayAmount, setDisplayAmount] = useState(0);
  const [barPct, setBarPct] = useState(0);
  const [isClosing, setIsClosing] = useState(false);

  const amount = Math.abs(parseFloat(celebration?.amount) || 0);
  const budget = parseFloat(celebration?.budget) || 0;
  const prevSpent = parseFloat(celebration?.previousSpent) || 0;
  const newSpent = prevSpent + amount;
  const prevPct = budget > 0 ? Math.min(100, Math.round((prevSpent / budget) * 100)) : 0;
  const newPct = budget > 0 ? Math.min(100, Math.round((newSpent / budget) * 100)) : 0;
  const remaining = budget > 0 ? budget - newSpent : null;
  const isOver = remaining !== null && remaining < 0;

  const handleClose = () => {
    setIsClosing(true);
    setTimeout(() => {
      onDismiss?.();
    }, 200);
  };

  useEffect(() => {
    if (!celebration) return undefined;
    setIsClosing(false);
    setBarPct(prevPct);

    // Tactile double-tap haptic timed to coin landing in pocket
    const hapticTimer = setTimeout(() => {
      try {
        if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
          navigator.vibrate([16, 26, 22]);
        }
      } catch {}
    }, 340);

    let rafId = 0;
    const duration = 560;
    const start = performance.now();
    const tick = (now) => {
      const progress = Math.min(1, (now - start) / duration);
      setDisplayAmount(Math.round(amount * easeOutExpo(progress)));
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        setDisplayAmount(amount);
      }
    };
    rafId = requestAnimationFrame(tick);

    const barTimer = setTimeout(() => setBarPct(newPct), 240);
    const closeTimer = setTimeout(() => setIsClosing(true), 2250);

    return () => {
      clearTimeout(hapticTimer);
      clearTimeout(barTimer);
      clearTimeout(closeTimer);
      cancelAnimationFrame(rafId);
    };
  }, [celebration, amount, prevPct, newPct]);

  if (!celebration) return null;

  return (
    <div
      key={celebration.id}
      data-testid="expense-added-celebration"
      className={`fixed inset-0 z-[70] pointer-events-none flex items-center justify-center p-4 transition-opacity duration-200 ${
        isClosing ? 'opacity-0' : 'opacity-100'
      }`}
    >
      <div
        onClick={handleClose}
        className={`pointer-events-auto cursor-pointer relative w-full max-w-[292px] rounded-[30px] bg-gradient-to-b from-[#0F172A]/96 via-[#0B1220]/98 to-[#070B14] text-white shadow-[0_28px_70px_-12px_rgba(29,114,184,0.45)] border border-white/15 px-6 pt-7 pb-5 text-center transition-all duration-200 ${
          isClosing ? 'scale-95 translate-y-2 opacity-0' : 'animate-expense-spring'
        }`}
      >
        {/* PocketNook Interactive Coin-Into-Pocket Scene */}
        <div className="relative mx-auto w-28 h-24 flex items-end justify-center mb-2 select-none">
          {/* Upward glints when coin lands in pocket */}
          <div className="pointer-events-none absolute left-1/2 bottom-9 -translate-x-1/2 z-30">
            {GLINTS.map((g, i) => (
              <span
                key={i}
                className={`absolute rounded-full ${g.size} ${g.color} animate-glint-rise`}
                style={{
                  '--tx': g.tx,
                  '--ty': g.ty,
                  animationDelay: g.delay
                }}
              />
            ))}
          </div>

          {/* Pocket Back Interior Layer (z-0) */}
          <div className="relative w-24 h-16 animate-pocket-squish">
            <div className="absolute inset-x-1 top-0 h-5 rounded-t-xl bg-[#050912] border-t border-x border-sky-400/30 shadow-inner" />

            {/* Mini Receipt Slip tucking inside pocket (z-10) */}
            <div className="absolute left-4 top-0 w-10 h-11 rounded-t-lg bg-gradient-to-b from-slate-100 to-slate-200 border border-white shadow-sm animate-receipt-tuck z-10 flex flex-col items-center justify-start pt-1.5 gap-1">
              <span className="w-6 h-0.5 rounded-full bg-slate-400/70" />
              <span className="w-4 h-0.5 rounded-full bg-slate-400/50" />
            </div>

            {/* Spinning Golden Rupee Coin dropping into pocket (z-10) */}
            <div className="absolute right-4 -top-2 w-9 h-9 rounded-full bg-gradient-to-br from-amber-300 via-amber-400 to-amber-600 border-2 border-amber-100 shadow-[0_6px_16px_rgba(251,191,36,0.55)] flex items-center justify-center text-[#0B1220] font-black text-base animate-coin-drop z-10">
              ₹
            </div>

            {/* Stitched Pocket Front Lip (z-20 so coin & receipt go BEHIND it!) */}
            <div className="absolute inset-x-0 bottom-0 h-12 rounded-b-2xl rounded-t-md bg-gradient-to-b from-[#1D72B8] to-[#0E3F6B] border border-sky-300/40 shadow-lg z-20 flex flex-col items-center justify-center overflow-hidden">
              {/* Stitched pocket seam */}
              <div className="absolute inset-x-1.5 top-1 bottom-1.5 rounded-b-xl border border-dashed border-sky-200/45 pointer-events-none" />
              {/* Pocket rim flash on coin landing */}
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-amber-300/35 to-transparent animate-pocket-flash pointer-events-none" />
              <span className="relative text-[9px] font-black uppercase tracking-[0.2em] text-sky-100/90 mt-0.5">
                PocketNook
              </span>
            </div>
          </div>
        </div>

        {/* Status badge */}
        <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-[10px] font-extrabold uppercase tracking-wider text-emerald-300">
          <span>Tucked In</span>
          {celebration.paymentMode && (
            <>
              <span className="text-white/30">·</span>
              <span className="text-sky-300">{celebration.paymentMode}</span>
            </>
          )}
        </div>

        {/* Smoothly counted-up amount */}
        <div className="mt-2 text-[32px] leading-none font-black tracking-tight tabular-nums text-white">
          {formatCurrency(displayAmount)}
        </div>

        <div className="mt-1.5 text-xs font-semibold text-slate-200 truncate px-2">
          {celebration.description}
        </div>

        {celebration.category && (
          <div className="mt-0.5 text-[11px] font-medium text-slate-400">
            {celebration.category}
          </div>
        )}

        {/* Animated budget delta bar */}
        {budget > 0 && (
          <div className="mt-3.5 pt-3 border-t border-white/10 text-left space-y-1.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-slate-400 font-medium">
                {isOver ? 'Over monthly budget' : 'Budget remaining'}
              </span>
              <span className={`font-extrabold tabular-nums ${isOver ? 'text-rose-400' : 'text-emerald-300'}`}>
                {isOver ? `-${formatCurrency(Math.abs(remaining))}` : formatCurrency(remaining)}
              </span>
            </div>
            <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-700 ease-out ${
                  isOver
                    ? 'bg-gradient-to-r from-rose-500 to-pink-500'
                    : barPct >= 85
                      ? 'bg-gradient-to-r from-amber-400 to-orange-500'
                      : 'bg-gradient-to-r from-[#1D72B8] via-[#38BDF8] to-[#34D399]'
                }`}
                style={{ width: `${barPct}%` }}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
