import React, { useState, useEffect } from 'react';
import { X, Target, Plus, Trash2, CheckCircle2, Wallet } from 'lucide-react';
import {
  loadSavingsGoals,
  createSavingsGoal,
  addGoalContribution,
  deleteSavingsGoal,
  computeGoalProgress
} from '../services/savingsGoalsService';

const GOAL_PRESETS = [
  { label: 'Emergency Fund', amount: '50000' },
  { label: 'New Phone', amount: '35000' },
  { label: 'Vacation', amount: '25000' },
  { label: 'Bike / Car', amount: '100000' }
];

function getGoalEmoji(title = '') {
  const lower = String(title).toLowerCase();
  if (/emergency|rainy|medical|health|safety/.test(lower)) return '🛡️';
  if (/phone|laptop|mac|ipad|tech|watch|gadget/.test(lower)) return '📱';
  if (/vacation|trip|travel|flight|holiday|goa/.test(lower)) return '✈️';
  if (/bike|car|scooter|vehicle|ev/.test(lower)) return '🚗';
  if (/home|house|rent|furniture/.test(lower)) return '🏠';
  return '🎯';
}

function getDaysLeftLabel(targetDate) {
  if (!targetDate) return null;
  const diff = Math.ceil((new Date(targetDate).getTime() - Date.now()) / 86400000);
  if (!Number.isFinite(diff)) return null;
  if (diff < 0) return 'Target date passed';
  if (diff === 0) return 'Due today';
  return `${diff}d left`;
}

function GoalRing({ pct = 0, achieved = false }) {
  const r = 19;
  const c = 2 * Math.PI * r;
  const clamped = Math.max(0, Math.min(100, pct));
  const offset = c - (clamped / 100) * c;
  return (
    <div className="relative w-12 h-12 shrink-0 flex items-center justify-center">
      <svg className="w-12 h-12 -rotate-90" viewBox="0 0 48 48">
        <circle
          cx="24"
          cy="24"
          r={r}
          fill="none"
          stroke="currentColor"
          strokeWidth="4"
          className="text-slate-200 dark:text-white/10"
        />
        <circle
          cx="24"
          cy="24"
          r={r}
          fill="none"
          stroke="currentColor"
          strokeWidth="4"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={offset}
          className={`transition-all duration-500 ${achieved ? 'text-emerald-500' : 'text-[#1D72B8] dark:text-[#60A5FA]'}`}
        />
      </svg>
      <span className={`absolute text-[10px] font-extrabold tabular-nums ${achieved ? 'text-emerald-600 dark:text-emerald-400' : 'text-[#0B1220] dark:text-white'}`}>
        {clamped}%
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
  const [showAdd, setShowAdd] = useState(false);
  const [expandedGoalId, setExpandedGoalId] = useState(null);
  const [title, setTitle] = useState('');
  const [targetAmount, setTargetAmount] = useState('');
  const [savedAmount, setSavedAmount] = useState('');
  const [targetDate, setTargetDate] = useState('');
  const [error, setError] = useState('');
  const [contribInputs, setContribInputs] = useState({});

  useEffect(() => {
    if (isOpen) {
      setGoals(loadSavingsGoals());
      setError('');
      setExpandedGoalId(null);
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

  const handleCreate = (e) => {
    e.preventDefault();
    try {
      const next = createSavingsGoal({ title, targetAmount, savedAmount, targetDate });
      setGoals(next);
      setTitle('');
      setTargetAmount('');
      setSavedAmount('');
      setTargetDate('');
      setShowAdd(false);
      setError('');
    } catch (err) {
      setError(err?.message || 'Unable to save goal');
    }
  };

  const handleContribute = (goalId) => {
    const val = parseFloat(contribInputs[goalId]);
    if (!Number.isFinite(val) || val === 0) return;
    setGoals(addGoalContribution(goalId, val));
    setContribInputs((prev) => ({ ...prev, [goalId]: '' }));
  };

  const handleQuickContribute = (goalId, amount) => {
    setGoals(addGoalContribution(goalId, amount));
  };

  const totalSavedAll = goals.reduce((acc, g) => acc + (Number(g.savedAmount) || 0), 0);
  const totalTargetAll = goals.reduce((acc, g) => acc + (Number(g.targetAmount) || 0), 0);
  const totalRemainingAll = Math.max(0, totalTargetAll - totalSavedAll);
  const overallPct = totalTargetAll > 0 ? Math.min(100, Math.round((totalSavedAll / totalTargetAll) * 100)) : 0;
  const achievedCount = goals.filter((g) => computeGoalProgress(g).achieved).length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-slate-950/60 backdrop-blur-xs animate-fade-in"
      data-testid="savings-goals-modal"
    >
      <div className="fixed inset-0" onClick={onClose} />
      <div className="relative w-full sm:max-w-md max-h-[90vh] overflow-y-auto bg-[#F8FAFC] dark:bg-[#0B1220] rounded-t-3xl sm:rounded-3xl shadow-2xl p-5 z-10 space-y-4 border border-slate-200/80 dark:border-white/10">
        {/* Header */}
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-extrabold text-[#0B1220] dark:text-white tracking-tight">
              Savings Goals
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Track targets separate from daily expenses
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setShowAdd((v) => !v)}
              className="px-3 py-1.5 rounded-full bg-[#1D72B8] hover:bg-[#165c96] text-white text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors"
            >
              <Plus size={13} />
              <span>{showAdd ? 'Cancel' : 'New Goal'}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close savings goals"
              className="w-8 h-8 rounded-full bg-white dark:bg-[#111B2E] border border-slate-200/80 dark:border-white/10 flex items-center justify-center text-slate-600 dark:text-slate-300 cursor-pointer"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* New Goal Form */}
        {showAdd && (
          <form onSubmit={handleCreate} className="p-4 rounded-2xl bg-white dark:bg-[#111B2E] border border-slate-200/80 dark:border-white/10 shadow-xs space-y-3">
            {error && <div className="text-[11px] font-semibold text-rose-600">{error}</div>}
            <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none">
              {GOAL_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => {
                    setTitle(preset.label);
                    if (!targetAmount) setTargetAmount(preset.amount);
                  }}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border whitespace-nowrap cursor-pointer transition-colors ${
                    title === preset.label
                      ? 'bg-[#1D72B8] text-white border-[#1D72B8]'
                      : 'bg-slate-50 dark:bg-white/5 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-white/10'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Goal name (e.g., Emergency Fund)"
              className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0B1220] border border-slate-200 dark:border-white/10 text-xs font-semibold text-[#0B1220] dark:text-white"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                min="1"
                value={targetAmount}
                onChange={(e) => setTargetAmount(e.target.value)}
                placeholder="Target (₹)"
                className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0B1220] border border-slate-200 dark:border-white/10 text-xs font-semibold text-[#0B1220] dark:text-white"
              />
              <input
                type="number"
                min="0"
                value={savedAmount}
                onChange={(e) => setSavedAmount(e.target.value)}
                placeholder="Saved so far (₹0)"
                className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0B1220] border border-slate-200 dark:border-white/10 text-xs font-semibold text-[#0B1220] dark:text-white"
              />
            </div>
            <div className="flex items-center gap-2">
              <input
                type="date"
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
                className="flex-1 px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0B1220] border border-slate-200 dark:border-white/10 text-xs font-semibold text-[#0B1220] dark:text-white"
              />
              <button type="submit" className="px-4 py-2 rounded-xl bg-[#1D72B8] hover:bg-[#165c96] text-white text-xs font-bold cursor-pointer">
                Save Goal
              </button>
            </div>
          </form>
        )}

        {/* Summary Card */}
        {goals.length > 0 && (
          <div className="rounded-2xl p-4 bg-white dark:bg-[#111B2E] border border-slate-200/80 dark:border-white/10 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">Total Saved</div>
                <div className="text-xl font-extrabold text-[#0B1220] dark:text-white tabular-nums mt-0.5">
                  {formatCurrency(totalSavedAll)}{' '}
                  <span className="text-xs font-medium text-slate-400">/ {formatCurrency(totalTargetAll)}</span>
                </div>
              </div>
              <div className="text-right">
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#1D72B8]/10 text-[#1D72B8] dark:text-[#60A5FA] text-[11px] font-bold">
                  {overallPct}% funded
                </span>
                <div className="text-[10.5px] text-slate-400 mt-1 tabular-nums">
                  {achievedCount > 0 ? `${achievedCount} achieved` : `${formatCurrency(totalRemainingAll)} to go`}
                </div>
              </div>
            </div>
            <div className="w-full h-1.5 rounded-full bg-slate-100 dark:bg-white/10 overflow-hidden">
              <div
                className="h-full rounded-full bg-[#1D72B8] dark:bg-[#60A5FA] transition-all duration-500"
                style={{ width: `${overallPct}%` }}
              />
            </div>
          </div>
        )}

        {/* Goal List */}
        <div className="space-y-2.5 max-h-80 overflow-y-auto">
          {goals.length === 0 ? (
            <div className="p-6 rounded-2xl bg-white dark:bg-[#111B2E] border border-dashed border-slate-200 dark:border-white/10 text-center space-y-2">
              <Target size={24} className="mx-auto text-[#1D72B8]" />
              <p className="text-xs font-bold text-[#0B1220] dark:text-white">No savings goals yet</p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Create a goal for an emergency fund, gadget, or trip.
              </p>
              <button
                type="button"
                onClick={() => setShowAdd(true)}
                className="px-4 py-1.5 rounded-full bg-[#1D72B8] text-white text-xs font-bold cursor-pointer"
              >
                + Create First Goal
              </button>
            </div>
          ) : (
            goals.map((g) => {
              const prog = computeGoalProgress(g);
              const daysLeftLabel = getDaysLeftLabel(g.targetDate);
              const remaining = Math.max(0, (Number(g.targetAmount) || 0) - (Number(g.savedAmount) || 0));
              const isExpanded = expandedGoalId === g.id;

              return (
                <div
                  key={g.id}
                  className="p-3.5 rounded-2xl bg-white dark:bg-[#111B2E] border border-slate-200/80 dark:border-white/10 space-y-3"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <GoalRing pct={prog.pct} achieved={prog.achieved} />
                      <div className="min-w-0">
                        <div className="text-xs font-extrabold text-[#0B1220] dark:text-white flex items-center gap-1.5 truncate">
                          <span aria-hidden="true">{getGoalEmoji(g.title)}</span>
                          <span className="truncate">{g.title}</span>
                          {prog.achieved && <CheckCircle2 size={13} className="text-emerald-500 shrink-0" />}
                        </div>
                        <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
                          {formatCurrency(g.savedAmount)} / {formatCurrency(g.targetAmount)}
                        </div>
                        <div className="flex items-center gap-2 flex-wrap mt-0.5 text-[10.5px] text-slate-400">
                          {!prog.achieved && <span>{formatCurrency(remaining)} left</span>}
                          {daysLeftLabel && !prog.achieved && <span>· {daysLeftLabel}</span>}
                          {prog.monthlyNeeded && !prog.achieved && (
                            <span className="text-[#1D72B8] dark:text-[#60A5FA] font-semibold">
                              · ~{formatCurrency(prog.monthlyNeeded)}/mo
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      {!prog.achieved && (
                        <button
                          type="button"
                          onClick={() => setExpandedGoalId(isExpanded ? null : g.id)}
                          className={`px-2.5 py-1 rounded-full text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-colors ${
                            isExpanded
                              ? 'bg-[#1D72B8] text-white'
                              : 'bg-[#1D72B8]/10 text-[#1D72B8] dark:text-[#60A5FA] hover:bg-[#1D72B8]/20'
                          }`}
                        >
                          <Wallet size={11} />
                          <span>Add</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setGoals(deleteSavingsGoal(g.id))}
                        aria-label={`Delete ${g.title}`}
                        className="w-7 h-7 rounded-full hover:bg-rose-500/10 flex items-center justify-center text-slate-400 hover:text-rose-500 cursor-pointer"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>

                  {isExpanded && !prog.achieved && (
                    <div className="pt-2 border-t border-slate-100 dark:border-white/5 space-y-2">
                      <div className="flex items-center gap-1.5">
                        {[500, 1000, 5000].map((amt) => (
                          <button
                            key={amt}
                            type="button"
                            onClick={() => handleQuickContribute(g.id, amt)}
                            className="flex-1 py-1.5 rounded-xl bg-slate-100 dark:bg-white/5 hover:bg-[#1D72B8]/15 text-[#1D72B8] dark:text-[#60A5FA] text-[11px] font-bold cursor-pointer transition-colors"
                          >
                            +{formatCurrency(amt)}
                          </button>
                        ))}
                      </div>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="number"
                          placeholder="Custom amount"
                          value={contribInputs[g.id] || ''}
                          onChange={(e) => setContribInputs((p) => ({ ...p, [g.id]: e.target.value }))}
                          className="flex-1 px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-[#0B1220] border border-slate-200 dark:border-white/10 text-xs text-[#0B1220] dark:text-white"
                        />
                        <button
                          type="button"
                          onClick={() => handleContribute(g.id)}
                          className="px-3.5 py-1.5 rounded-xl bg-[#1D72B8] hover:bg-[#165c96] text-white text-xs font-bold cursor-pointer"
                        >
                          Save
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
