import React, { useEffect } from 'react';

const CONFETTI_PARTICLES = [
  { tx: '-88px', ty: '-72px', rot: '-45deg', color: 'bg-emerald-400', shape: 'w-2.5 h-1.5 rounded-full', delay: '0ms' },
  { tx: '86px', ty: '-74px', rot: '42deg', color: 'bg-sky-400', shape: 'w-2.5 h-1.5 rounded-full', delay: '30ms' },
  { tx: '-96px', ty: '18px', rot: '-25deg', color: 'bg-amber-400', shape: 'w-2 h-2 rounded-full', delay: '45ms' },
  { tx: '98px', ty: '22px', rot: '35deg', color: 'bg-pink-400', shape: 'w-2 h-2 rounded-full', delay: '20ms' },
  { tx: '-64px', ty: '76px', rot: '55deg', color: 'bg-indigo-400', shape: 'w-2.5 h-1.5 rounded-full', delay: '50ms' },
  { tx: '66px', ty: '74px', rot: '-55deg', color: 'bg-teal-300', shape: 'w-2.5 h-1.5 rounded-full', delay: '35ms' },
  { tx: '0px', ty: '-94px', rot: '0deg', color: 'bg-emerald-300', shape: 'w-2 h-2 rounded-full', delay: '15ms' },
  { tx: '-42px', ty: '-88px', rot: '-20deg', color: 'bg-violet-400', shape: 'w-1.5 h-2.5 rounded-full', delay: '60ms' },
  { tx: '44px', ty: '-86px', rot: '25deg', color: 'bg-amber-300', shape: 'w-1.5 h-2.5 rounded-full', delay: '40ms' },
  { tx: '-76px', ty: '-26px', rot: '70deg', color: 'bg-cyan-300', shape: 'w-2 h-1.5 rounded-full', delay: '55ms' },
  { tx: '78px', ty: '-24px', rot: '-68deg', color: 'bg-emerald-400', shape: 'w-2 h-1.5 rounded-full', delay: '25ms' },
  { tx: '0px', ty: '86px', rot: '15deg', color: 'bg-sky-300', shape: 'w-2 h-2 rounded-full', delay: '45ms' }
];

export default function ExpenseAddedCelebration({
  celebration,
  formatCurrency = (v) => `₹${Math.round(Number(v || 0)).toLocaleString('en-IN')}`,
  onDismiss
}) {
  useEffect(() => {
    if (!celebration) return;
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate([14, 28, 18]);
      }
    } catch {}
  }, [celebration]);

  if (!celebration) return null;

  const amount = Math.abs(parseFloat(celebration.amount) || 0);
  const budget = parseFloat(celebration.budget) || 0;
  const newSpent = (parseFloat(celebration.previousSpent) || 0) + amount;
  const remaining = budget > 0 ? budget - newSpent : null;
  const usedPct = budget > 0 ? Math.min(100, Math.round((newSpent / budget) * 100)) : 0;
  const isOver = remaining !== null && remaining < 0;

  return (
    <div
      key={celebration.id}
      data-testid="expense-added-celebration"
      onClick={onDismiss}
      className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-slate-950/35 backdrop-blur-[3px] animate-fade-in cursor-pointer"
    >
      <div
        onClick={(e) => {
          e.stopPropagation();
          onDismiss?.();
        }}
        className="relative w-full max-w-[290px] animate-expense-pop overflow-hidden rounded-[28px] bg-gradient-to-b from-[#0F172A] to-[#090F1D] text-white shadow-[0_24px_60px_-12px_rgba(16,185,129,0.35)] border border-white/15 px-6 py-5 text-center"
      >
        {/* Subtle diagonal glass sheen sweep */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-[28px]">
          <div className="absolute -inset-y-8 -left-1/2 w-1/2 bg-gradient-to-r from-transparent via-white/12 to-transparent skew-x-[-22deg] animate-sheen-sweep" />
        </div>

        {/* Radial confetti burst */}
        <div className="pointer-events-none absolute left-1/2 top-12 -translate-x-1/2">
          {CONFETTI_PARTICLES.map((p, idx) => (
            <span
              key={idx}
              className={`absolute ${p.shape} ${p.color} animate-particle-burst`}
              style={{
                '--tx': p.tx,
                '--ty': p.ty,
                '--rot': p.rot,
                animationDelay: p.delay
              }}
            />
          ))}
        </div>

        {/* Self-drawing SVG checkmark inside glowing halo */}
        <div className="relative mx-auto mb-3 w-14 h-14 flex items-center justify-center">
          <span className="absolute inset-0 rounded-full bg-emerald-400/20 animate-ring-expand" />
          <span className="absolute inset-1 rounded-full bg-emerald-500/15 border border-emerald-400/40" />
          <svg viewBox="0 0 52 52" className="w-11 h-11 relative z-10">
            <circle
              cx="26"
              cy="26"
              r="22"
              fill="none"
              stroke="#34D399"
              strokeWidth="2.8"
              strokeLinecap="round"
              className="animate-svg-circle"
            />
            <path
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="3.4"
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M15 27.2 L22.2 34 L37.5 18.5"
              className="animate-svg-check"
            />
          </svg>
        </div>

        <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-[10px] font-extrabold uppercase tracking-wider text-emerald-300">
          <span>Recorded</span>
          {celebration.paymentMode && (
            <>
              <span className="opacity-50">·</span>
              <span className="text-sky-300">{celebration.paymentMode}</span>
            </>
          )}
        </div>

        <div className="mt-2 text-3xl font-black tracking-tight tabular-nums text-white">
          {formatCurrency(amount)}
        </div>

        <div className="mt-1 text-xs font-semibold text-slate-300 truncate px-2">
          {celebration.description}
        </div>

        {celebration.category && (
          <div className="mt-1 text-[11px] font-medium text-slate-400">
            {celebration.category}
          </div>
        )}

        {/* Live budget impact strip */}
        {budget > 0 && (
          <div className="mt-4 pt-3 border-t border-white/10 text-left space-y-1.5">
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
                className={`h-full rounded-full transition-all duration-700 ${
                  isOver
                    ? 'bg-rose-500'
                    : usedPct >= 85
                      ? 'bg-amber-400'
                      : 'bg-gradient-to-r from-[#1D72B8] to-[#34D399]'
                }`}
                style={{ width: `${usedPct}%` }}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
