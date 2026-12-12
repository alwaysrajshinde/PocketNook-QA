import React, { useState, useEffect } from 'react';
import { X, Plus, Pencil, Trash2, CheckCircle2, Sparkles } from 'lucide-react';
import {
  loadSavingsGoals,
  createSavingsGoal,
  updateSavingsGoal,
  addGoalContribution,
  deleteSavingsGoal,
  computeGoalProgress
} from '../services/savingsGoalsService';

const GOAL_PRESETS = [
  { label: 'Emergency Fund', emoji: '🛡️', amount: '50000' },
  { label: 'New Phone', emoji: '📱', amount: '35000' },
  { label: 'Vacation', emoji: '✈️', amount: '25000' },
  { label: 'Bike / Car', emoji: '🚗', amount: '100000' }
];

function getGoalTheme(title = '') {
  const lower = String(title).toLowerCase();
  if (/emergency|rainy|medical|health|safety/.test(lower)) {
    return { emoji: '🛡️', ring: 'text-emerald-500', tint: 'bg-emerald-500/10', badge: 'text-emerald-600 dark:text-emerald-400' };
  }
  if (/phone|laptop|mac|ipad|tech|watch|gadget/.test(lower)) {
    return { emoji: '📱', ring: 'text-[#1D72B8] dark:text-[#60A5FA]', tint: 'bg-[#1D72B8]/10', badge: 'text-[#1D72B8] dark:text-[#60A5FA]' };
  }
  if (/vacation|trip|travel|flight|holiday|goa/.test(lower)) {
    return { emoji: '✈️', ring: 'text-amber-500', tint: 'bg-amber-500/10', badge: 'text-amber-600 dark:text-amber-400' };
  }
  if (/bike|car|scooter|vehicle|ev/.test(lower)) {
    return { emoji: '🚗', ring: 'text-violet-500', tint: 'bg-violet-500/10', badge: 'text-violet-600 dark:text-violet-400' };
  }
  if (/home|house|rent|furniture/.test(lower)) {
    return { emoji: '🏠', ring: 'text-sky-500', tint: 'bg-sky-500/10', badge: 'text-sky-600 dark:text-sky-400' };
  }
  return { emoji: '🎯', ring: 'text-[#1D72B8] dark:text-[#60A5FA]', tint: 'bg-[#1D72B8]/10', badge: 'text-[#1D72B8] dark:text-[#60A5FA]' };
}

function getDaysLeftLabel(targetDate) {
  if (!targetDate) return null;
  const diff = Math.ceil((new Date(targetDate).getTime() - Date.now()) / 86400000);
  if (!Number.isFinite(diff)) return null;
  if (diff < 0) return 'Past due';
  if (diff === 0) return 'Due today';
  return `${diff}d left`;
}

function EmojiRing({ pct = 0, emoji = '🎯', ringClass = 'text-[#1D72B8]', achieved = false }) {
  const r = 21;
  const c = 2 * Math.PI * r;
  const clamped = Math.max(0, Math.min(100, pct));
  const offset = c - (clamped / 100) * c;
  return (
    <div className="relative w-13 h-13 shrink-0 flex items-center justify-center">
      <svg className="w-13 h-13 -rotate-90" viewBox="0 0 52 52">
        <circle
          cx="26"
          cy="26"
          r={r}
          fill="none"
          stroke="currentColor"
          strokeWidth="4"
          className="text-slate-200/80 dark:text-white/10"
        />
        <circle
          cx="26"
          cy="26"
          r={r}
          fill="none"
          stroke="currentColor"
          strokeWidth="4"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={offset}
          className={`transition-all duration-500 ${achieved ? 'text-emerald-500' : ringClass}`}
        />
      </svg>
      <span className="absolute text-lg leading-none" aria-hidden="true">
        {emoji}
      </span>
    </div>
  );
}

export default function SavingsGoalsModal({
  isOpen,
  onClose,
  formatCurrency = (v) => `₹${Math.round(v)}`
}) {
  const [goals, setGoals] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editingGoalId, setEditingGoalId] = useState(null);
  const [customOpenId, setCustomOpenId] = useState(null);
  const [customMode, setCustomMode] = useState('add');
  const [title, setTitle] = useState('');
  const [targetAmount, setTargetAmount] = useState('');
  const [savedAmount, setSavedAmount] = useState('');
  const [targetDate, setTargetDate] = useState('');
  const [error, setError] = useState('');
  const [amountInput, setAmountInput] = useState('');

  useEffect(() => {
    if (isOpen) {
      setGoals(loadSavingsGoals());
      setShowForm(false);
      setEditingGoalId(null);
      setCustomOpenId(null);
      setError('');
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const openNewForm = () => {
    setEditingGoalId(null);
    setTitle('');
    setTargetAmount('');
    setSavedAmount('');
    setTargetDate('');
    setError('');
    setShowForm(true);
  };

  const openEditForm = (goal) => {
    setEditingGoalId(goal.id);
    setTitle(goal.title || '');
    setTargetAmount(String(goal.targetAmount || ''));
    setSavedAmount(String(goal.savedAmount || '0'));
    setTargetDate(goal.targetDate || '');
    setError('');
    setShowForm(true);
  };

  const handleSaveForm = (e) => {
    e.preventDefault();
    try {
      if (editingGoalId) {
        const cleanTitle = String(title || '').trim();
        const target = parseFloat(targetAmount);
        const saved = Math.max(0, parseFloat(savedAmount) || 0);
        if (!cleanTitle) throw new Error('Goal name is required');
        if (!Number.isFinite(target) || target <= 0) throw new Error('Target amount must be greater than 0');
        setGoals(updateSavingsGoal(editingGoalId, {
          title: cleanTitle,
          targetAmount: target,
          savedAmount: saved,
          targetDate: targetDate || ''
        }));
      } else {
        setGoals(createSavingsGoal({ title, targetAmount, savedAmount, targetDate }));
      }
      setShowForm(false);
      setEditingGoalId(null);
      setError('');
    } catch (err) {
      setError(err?.message || 'Unable to save goal');
    }
  };

  const handleApplyAmount = (goalId, rawAmount, mode = 'add') => {
    const val = parseFloat(rawAmount);
    if (!Number.isFinite(val) || val <= 0) return;
    setGoals(addGoalContribution(goalId, mode === 'withdraw' ? -val : val));
    setAmountInput('');
  };

  const totalSavedAll = goals.reduce((acc, g) => acc + (Number(g.savedAmount) || 0), 0);
  const totalTargetAll = goals.reduce((acc, g) => acc + (Number(g.targetAmount) || 0), 0);
  const totalRemainingAll = Math.max(0, totalTargetAll - totalSavedAll);
  const overallPct = totalTargetAll > 0 ? Math.min(100, Math.round((totalSavedAll / totalTargetAll) * 100)) : 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-slate-950/60 animate-fade-in"
      data-testid="savings-goals-modal"
    >
      <div className="fixed inset-0" onClick={onClose} />
      <div className="relative z-10 w-full sm:max-w-md max-h-[88vh] flex flex-col bg-[#F4F7FB] dark:bg-[#0B1220] rounded-t-3xl sm:rounded-3xl shadow-2xl border border-slate-200/80 dark:border-white/10 overflow-hidden animate-slide-up">
        {/* Drag Handle + Header */}
        <div className="px-5 pt-3 pb-3 bg-white dark:bg-[#0F172A] border-b border-slate-100 dark:border-white/10">
          <div className="w-10 h-1 rounded-full bg-slate-200 dark:bg-white/15 mx-auto mb-3 sm:hidden" />
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-extrabold text-[#0B1220] dark:text-white">Savings Goals</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Build dedicated vaults for what matters
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => (showForm ? setShowForm(false) : openNewForm())}
                className="px-3 py-1.5 rounded-full bg-[#1D72B8] text-white text-xs font-bold flex items-center gap-1 cursor-pointer shadow-xs"
              >
                <Plus size={13} />
                <span>{showForm ? 'Cancel' : 'New Goal'}</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close savings goals"
                className="w-8 h-8 rounded-full bg-slate-100 dark:bg-white/10 flex items-center justify-center text-slate-500 dark:text-slate-300 cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
          {showForm ? (
            <form
              onSubmit={handleSaveForm}
              className="p-4 rounded-2xl bg-white dark:bg-[#111B2E] border border-slate-200/80 dark:border-white/10 shadow-xs space-y-3.5"
            >
              <div className="text-sm font-extrabold text-[#0B1220] dark:text-white">
                {editingGoalId ? 'Edit Savings Goal' : 'Create Savings Vault'}
              </div>
              {error && <div className="text-xs font-semibold text-rose-600">{error}</div>}

              {!editingGoalId && (
                <div className="grid grid-cols-2 gap-2">
                  {GOAL_PRESETS.map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => {
                        setTitle(preset.label);
                        if (!targetAmount) setTargetAmount(preset.amount);
                      }}
                      className={`p-2.5 rounded-xl border text-left flex items-center gap-2 cursor-pointer transition-all ${
                        title === preset.label
                          ? 'bg-[#1D72B8]/10 border-[#1D72B8] text-[#1D72B8] dark:text-[#60A5FA]'
                          : 'bg-slate-50 dark:bg-white/5 border-slate-200/80 dark:border-white/10 text-[#0B1220] dark:text-slate-200'
                      }`}
                    >
                      <span className="text-base leading-none">{preset.emoji}</span>
                      <div className="min-w-0">
                        <div className="text-xs font-bold truncate">{preset.label}</div>
                        <div className="text-[10px] text-slate-400 tabular-nums">{formatCurrency(preset.amount)}</div>
                      </div>
                    </button>
                  ))}
                </div>
              )}

              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Goal name (e.g., Emergency Fund)"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0B1220] border border-slate-200 dark:border-white/10 text-sm text-[#0B1220] dark:text-white"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  min="1"
                  value={targetAmount}
                  onChange={(e) => setTargetAmount(e.target.value)}
                  placeholder="Target (₹)"
                  className="px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0B1220] border border-slate-200 dark:border-white/10 text-sm text-[#0B1220] dark:text-white"
                />
                <input
                  type="number"
                  min="0"
                  value={savedAmount}
                  onChange={(e) => setSavedAmount(e.target.value)}
                  placeholder="Saved (₹0)"
                  className="px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0B1220] border border-slate-200 dark:border-white/10 text-sm text-[#0B1220] dark:text-white"
                />
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="date"
                  value={targetDate}
                  onChange={(e) => setTargetDate(e.target.value)}
                  className="flex-1 px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0B1220] border border-slate-200 dark:border-white/10 text-sm text-[#0B1220] dark:text-white"
                />
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-[#1D72B8] text-white text-xs font-bold cursor-pointer"
                >
                  Save Goal
                </button>
              </div>
            </form>
          ) : (
            <>
              {/* Hero Portfolio Banner */}
              {goals.length > 0 && (
                <div className="rounded-2xl p-4 bg-gradient-to-br from-[#0F1B33] via-[#13284A] to-[#1D4E89] text-white shadow-md space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <div className="text-[11px] font-medium text-blue-100/80">Total Saved</div>
                      <div className="text-2xl font-extrabold tabular-nums mt-0.5">
                        {formatCurrency(totalSavedAll)}
                      </div>
                      <div className="text-[11px] text-blue-100/75 tabular-nums mt-0.5">
                        {totalRemainingAll > 0
                          ? `${formatCurrency(totalRemainingAll)} to reach all goals`
                          : 'All goals funded!'}
                      </div>
                    </div>
                    <div className="w-12 h-12 rounded-2xl bg-white/10 flex flex-col items-center justify-center shrink-0">
                      <span className="text-sm font-extrabold tabular-nums">{overallPct}%</span>
                      <span className="text-[9px] text-blue-100/75 uppercase tracking-wider">funded</span>
                    </div>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-white/15 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#60A5FA] transition-all duration-500"
                      style={{ width: `${overallPct}%` }}
                    />
                  </div>
                </div>
              )}

              {/* Empty State */}
              {goals.length === 0 ? (
                <div className="rounded-2xl bg-white dark:bg-[#111B2E] border border-slate-200/80 dark:border-white/10 p-6 text-center space-y-3 shadow-xs">
                  <div className="w-12 h-12 rounded-2xl bg-[#1D72B8]/10 text-[#1D72B8] dark:text-[#60A5FA] flex items-center justify-center mx-auto">
                    <Sparkles size={22} />
                  </div>
                  <div>
                    <p className="text-sm font-extrabold text-[#0B1220] dark:text-white">Start your first vault</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                      Set aside money for an emergency fund, gadget, or trip without affecting your expense totals.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={openNewForm}
                    className="px-4 py-2 rounded-full bg-[#1D72B8] text-white text-xs font-bold cursor-pointer"
                  >
                    + Create Goal
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {goals.map((g) => {
                    const prog = computeGoalProgress(g);
                    const theme = getGoalTheme(g.title);
                    const daysLeft = getDaysLeftLabel(g.targetDate);
                    const isCustomOpen = customOpenId === g.id;

                    return (
                      <div
                        key={g.id}
                        className="p-4 rounded-2xl bg-white dark:bg-[#111B2E] border border-slate-200/80 dark:border-white/10 shadow-xs space-y-3"
                      >
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <EmojiRing
                              pct={prog.pct}
                              emoji={theme.emoji}
                              ringClass={theme.ring}
                              achieved={prog.achieved}
                            />
                            <div className="min-w-0">
                              <div className="text-sm font-extrabold text-[#0B1220] dark:text-white flex items-center gap-1.5 truncate">
                                <span className="truncate">{g.title}</span>
                                {prog.achieved && <CheckCircle2 size={14} className="text-emerald-500 shrink-0" />}
                              </div>
                              <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
                                <span className="text-[#0B1220] dark:text-white font-bold">
                                  {formatCurrency(g.savedAmount)}
                                </span>{' '}
                                / {formatCurrency(g.targetAmount)}
                              </div>
                              <div className="flex items-center gap-1.5 flex-wrap mt-1 text-[11px]">
                                <span className={`font-bold tabular-nums ${prog.achieved ? 'text-emerald-500' : theme.badge}`}>
                                  {prog.pct}%
                                </span>
                                {prog.achieved ? (
                                  <span className="text-emerald-600 dark:text-emerald-400 font-semibold">· Completed</span>
                                ) : (
                                  <>
                                    {daysLeft && <span className="text-slate-400">· {daysLeft}</span>}
                                    {prog.monthlyNeeded && (
                                      <span className="text-slate-500 dark:text-slate-400">
                                        · ~{formatCurrency(prog.monthlyNeeded)}/mo
                                      </span>
                                    )}
                                  </>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-1 shrink-0 self-start">
                            <button
                              type="button"
                              onClick={() => openEditForm(g)}
                              aria-label={`Edit ${g.title}`}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-[#1D72B8] cursor-pointer"
                            >
                              <Pencil size={14} />
                            </button>
                            <button
                              type="button"
                              onClick={() => setGoals(deleteSavingsGoal(g.id))}
                              aria-label={`Delete ${g.title}`}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 cursor-pointer"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </div>

                        {!prog.achieved && (
                          <div className="flex items-center gap-1.5 pt-1">
                            {[500, 1000, 5000].map((amt) => (
                              <button
                                key={amt}
                                type="button"
                                onClick={() => handleApplyAmount(g.id, amt, 'add')}
                                className={`px-2.5 py-1.5 rounded-xl ${theme.tint} ${theme.badge} text-xs font-bold cursor-pointer active:scale-95 transition-transform`}
                              >
                                +{formatCurrency(amt)}
                              </button>
                            ))}
                            <button
                              type="button"
                              onClick={() => {
                                setCustomOpenId(isCustomOpen ? null : g.id);
                                setCustomMode('add');
                                setAmountInput('');
                              }}
                              className="ml-auto px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-white/5 text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer"
                            >
                              {isCustomOpen ? 'Close' : 'Custom'}
                            </button>
                          </div>
                        )}

                        {isCustomOpen && (
                          <div className="pt-2 border-t border-slate-100 dark:border-white/5 flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setCustomMode((m) => (m === 'add' ? 'withdraw' : 'add'))}
                              className="px-2.5 py-2 rounded-xl bg-slate-100 dark:bg-white/10 text-xs font-bold text-[#0B1220] dark:text-white cursor-pointer shrink-0"
                            >
                              {customMode === 'add' ? '+ Add' : '- Take'}
                            </button>
                            <input
                              type="number"
                              min="1"
                              placeholder="Amount"
                              value={amountInput}
                              onChange={(e) => setAmountInput(e.target.value)}
                              className="flex-1 px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0B1220] border border-slate-200 dark:border-white/10 text-xs text-[#0B1220] dark:text-white"
                            />
                            <button
                              type="button"
                              onClick={() => handleApplyAmount(g.id, amountInput, customMode)}
                              className="px-3.5 py-2 rounded-xl bg-[#1D72B8] text-white text-xs font-bold cursor-pointer"
                            >
                              Apply
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
