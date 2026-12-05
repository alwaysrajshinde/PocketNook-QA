import React, { useEffect, useRef, useState } from 'react';

const PALETTE = ['#34D399', '#38BDF8', '#818CF8', '#FBBF24', '#F472B6', '#2DD4BF'];

function easeOutExpo(t) {
  return t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
}

export default function ExpenseAddedCelebration({
  celebration,
  formatCurrency = (v) => `₹${Math.round(Number(v || 0)).toLocaleString('en-IN')}`,
  onDismiss
}) {
  const canvasRef = useRef(null);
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

  // Smooth exit trigger before unmounting
  const handleClose = () => {
    setIsClosing(true);
    setTimeout(() => {
      onDismiss?.();
    }, 220);
  };

  // Haptic + count-up + budget bar delta animation
  useEffect(() => {
    if (!celebration) return undefined;
    setIsClosing(false);
    setBarPct(prevPct);

    try {
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate([12, 24, 16]);
      }
    } catch {}

    let rafId = 0;
    const duration = 520;
    const start = performance.now();

    const tick = (now) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = easeOutExpo(progress);
      setDisplayAmount(Math.round(amount * eased));
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        setDisplayAmount(amount);
      }
    };
    rafId = requestAnimationFrame(tick);

    const barTimer = setTimeout(() => {
      setBarPct(newPct);
    }, 160);

    const closeTimer = setTimeout(() => {
      setIsClosing(true);
    }, 2250);

    return () => {
      cancelAnimationFrame(rafId);
      clearTimeout(barTimer);
      clearTimeout(closeTimer);
    };
  }, [celebration, amount, prevPct, newPct]);

  // Real 60fps Canvas physics confetti & sparkle burst
  useEffect(() => {
    if (!celebration) return undefined;
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = window.innerWidth;
    const height = window.innerHeight;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.scale(dpr, dpr);

    const originX = width / 2;
    const originY = height / 2 - 42;

    const particles = Array.from({ length: 44 }, (_, i) => {
      const angle = (Math.PI * 2 * i) / 44 + (Math.random() - 0.5) * 0.35;
      const speed = 4.2 + Math.random() * 6.8;
      return {
        x: originX,
        y: originY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 2.4,
        w: 5 + Math.random() * 5,
        h: 3 + Math.random() * 4,
        color: PALETTE[i % PALETTE.length],
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.24,
        tilt: Math.random() * Math.PI,
        vTilt: 0.1 + Math.random() * 0.15,
        alpha: 1,
        isCircle: i % 4 === 0
      };
    });

    let rafId = 0;
    const render = () => {
      ctx.clearRect(0, 0, width, height);
      let alive = false;

      for (const p of particles) {
        p.vx *= 0.965;
        p.vy = p.vy * 0.965 + 0.19; // air drag + gravity
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.vRot;
        p.tilt += p.vTilt;
        p.alpha = Math.max(0, p.alpha - 0.014);

        if (p.alpha > 0.02) {
          alive = true;
          ctx.save();
          ctx.globalAlpha = p.alpha;
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.scale(1, Math.cos(p.tilt));
          ctx.fillStyle = p.color;
          if (p.isCircle) {
            ctx.beginPath();
            ctx.arc(0, 0, p.w * 0.45, 0, Math.PI * 2);
            ctx.fill();
          } else {
            ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
          }
          ctx.restore();
        }
      }

      if (alive) {
        rafId = requestAnimationFrame(render);
      }
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [celebration]);

  if (!celebration) return null;

  return (
    <div
      key={celebration.id}
      data-testid="expense-added-celebration"
      onClick={handleClose}
      className={`fixed inset-0 z-[70] flex items-center justify-center p-4 transition-opacity duration-200 cursor-pointer ${
        isClosing ? 'opacity-0' : 'opacity-100'
      }`}
      style={{
        background: 'radial-gradient(circle at 50% 45%, rgba(16, 185, 129, 0.16), rgba(2, 6, 23, 0.58) 65%)',
        backdropFilter: 'blur(6px)'
      }}
    >
      {/* 60fps Physics Confetti Layer */}
      <canvas
        ref={canvasRef}
        className="pointer-events-none fixed inset-0 w-full h-full z-0"
      />

      {/* Spring-Animated Glass Card */}
      <div
        onClick={(e) => {
          e.stopPropagation();
          handleClose();
        }}
        className={`relative z-10 w-full max-w-[300px] overflow-hidden rounded-[30px] bg-gradient-to-b from-[#0F172A]/95 via-[#0B1220]/98 to-[#070B14] text-white shadow-[0_30px_80px_-15px_rgba(16,185,129,0.4)] border border-white/15 px-6 py-6 text-center transition-all duration-200 ${
          isClosing ? 'scale-95 opacity-0 translate-y-2' : 'animate-expense-spring'
        }`}
      >
        {/* Top ambient spotlight */}
        <div className="pointer-events-none absolute -top-14 left-1/2 -translate-x-1/2 w-44 h-28 rounded-full bg-emerald-400/20 blur-2xl" />

        {/* Subtle diagonal sheen */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-[30px]">
          <div className="absolute -inset-y-8 -left-1/2 w-1/2 bg-gradient-to-r from-transparent via-white/12 to-transparent animate-sheen-sweep" />
        </div>

        {/* Choreographed dual-ripple SVG checkmark */}
        <div className="relative mx-auto mb-3.5 w-16 h-16 flex items-center justify-center">
          <span className="absolute inset-0 rounded-full border border-emerald-400/45 animate-ring-expand" />
          <span
            className="absolute inset-0 rounded-full border border-sky-400/35 animate-ring-expand"
            style={{ animationDelay: '140ms' }}
          />
          <div className="w-13 h-13 rounded-full bg-gradient-to-br from-emerald-500/25 to-sky-500/15 border border-emerald-400/45 flex items-center justify-center shadow-inner shadow-emerald-400/20">
            <svg viewBox="0 0 52 52" className="w-10 h-10">
              <circle
                cx="26"
                cy="26"
                r="22"
                fill="none"
                stroke="#34D399"
                strokeWidth="2.6"
                strokeLinecap="round"
                className="animate-svg-circle"
              />
              <path
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M15.5 27.2 L22.5 34 L37 18.5"
                className="animate-svg-check"
              />
            </svg>
          </div>
        </div>

        {/* Metadata pill */}
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/[0.07] border border-white/10 text-[10px] font-extrabold uppercase tracking-widest text-emerald-300">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
          <span>Expense Logged</span>
          {celebration.paymentMode && (
            <>
              <span className="text-white/30">·</span>
              <span className="text-sky-300">{celebration.paymentMode}</span>
            </>
          )}
        </div>

        {/* Smoothly counted-up amount */}
        <div className="mt-2.5 text-[34px] leading-none font-black tracking-tight tabular-nums text-white">
          {formatCurrency(displayAmount)}
        </div>

        <div className="mt-2 text-xs font-semibold text-slate-200 truncate px-2">
          {celebration.description}
        </div>

        {celebration.category && (
          <div className="mt-0.5 text-[11px] font-medium text-slate-400">
            {celebration.category}
          </div>
        )}

        {/* Animated budget delta bar */}
        {budget > 0 && (
          <div className="mt-4 pt-3.5 border-t border-white/10 text-left space-y-2">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-slate-400 font-medium">
                {isOver ? 'Over monthly budget' : 'Budget remaining'}
              </span>
              <span className={`font-extrabold tabular-nums ${isOver ? 'text-rose-400' : 'text-emerald-300'}`}>
                {isOver ? `-${formatCurrency(Math.abs(remaining))}` : formatCurrency(remaining)}
              </span>
            </div>
            <div className="w-full h-2 rounded-full bg-white/10 overflow-hidden p-[1px]">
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
