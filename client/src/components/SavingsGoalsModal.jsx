import React, { useState, useEffect } from 'react';
import { ArrowLeft, Plus, Pencil, Trash2, CheckCircle2, Target } from 'lucide-react';
import {
  loadSavingsGoals,
  createSavingsGoal,
  updateSavingsGoal,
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
  if (diff < 0) return 'Past target date';
  if (diff === 0) return 'Due today';
  return `${diff}d left`;
}

export default function SavingsGoalsModal({
  isOpen,
  onClose,
  formatCurrency = (v) => `₹${Math.round(v)}`
}) {
  const [goals, setGoals] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editingGoalId, setEditingGoalId] = useState(null);
  const [activeGoalId, setActiveGoalId] = useState(null);
  const [txMode, setTxMode] = useState('add');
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
      setActiveGoalId(null);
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

  const handleApplyAmount = (goalId, rawAmount) => {
    const val = parseFloat(rawAmount);
    if (!Number.isFinite(val) || val <= 0) return;
    const delta = txMode === 'withdraw' ? -val : val;
    setGoals(addGoalContribution(goalId, delta));
    setAmountInput('');
  };

  const totalSavedAll = goals.reduce((acc, g) => acc + (Number(g.savedAmount) || 0), 0);
  const totalTargetAll = goals.reduce((acc, g) => acc + (Number(g.targetAmount) || 0), 0);
  const overallPct = totalTargetAll > 0 ? Math.min(100, Math.round((totalSavedAll / totalTargetAll) * 100)) : 0;
  const achievedCount = goals.filter((g) => computeGoalProgress(g).achieved).length;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 sm:backdrop-blur-xs flex justify-center animate-fade-in"
      data-testid="savings-goals-modal"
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
            Savings Goals
          </span>
          <button
            type="button"
            onClick={() => (showForm ? setShowForm(false) : openNewForm())}
            className="px-3.5 py-1.5 rounded-full bg-[#1D72B8] text-white text-xs font-bold flex items-center gap-1 shadow-xs cursor-pointer"
          >
            <Plus size={13} />
            <span>{showForm ? 'Close' : 'New Goal'}</span>
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-4 pb-6 space-y-4">
          {/* Hero Summary Card */}
          {goals.length > 0 && !showForm && (
            <div className="rounded-2xl p-5 bg-gradient-to-br from-[#0F1B33] via-[#13284A] to-[#1D4E89] text-white shadow-md space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-xs font-medium text-blue-100/80">Total Saved Across Goals</div>
                  <div className="text-3xl font-extrabold tabular-nums mt-0.5">
                    {formatCurrency(totalSavedAll)}
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-white/15 text-xs font-bold text-blue-100 tabular-nums">
                  {overallPct}%
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-white/15 overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#60A5FA] transition-all duration-500"
                  style={{ width: `${overallPct}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-xs text-blue-100/80 tabular-nums">
                <span>Target {formatCurrency(totalTargetAll)}</span>
                <span>{achievedCount > 0 ? `${achievedCount} achieved` : `${goals.length} active`}</span>
              </div>
            </div>
          )}

          {/* Create / Edit Form */}
          {showForm && (
            <form
              onSubmit={handleSaveForm}
              className="p-4 rounded-2xl bg-white dark:bg-[#111B2E] border border-slate-200/80 dark:border-white/10 shadow-xs space-y-3"
            >
              <div className="text-sm font-extrabold text-[#0B1220] dark:text-white">
                {editingGoalId ? 'Edit Goal' : 'New Savings Goal'}
              </div>
              {error && <div className="text-xs font-semibold text-rose-600">{error}</div>}
              {!editingGoalId && (
                <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none">
                  {GOAL_PRESETS.map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => {
                        setTitle(preset.label);
                        if (!targetAmount) setTargetAmount(preset.amount);
                      }}
                      className={`px-3 py-1.5 rounded-full text-xs font-semibold border whitespace-nowrap cursor-pointer ${
                        title === preset.label
                          ? 'bg-[#1D72B8] text-white border-[#1D72B8]'
                          : 'bg-slate-50 dark:bg-white/5 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-white/10'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              )}
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Goal name (e.g., Emergency Fund)"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#070B14] border border-slate-200 dark:border-white/10 text-sm text-[#0B1220] dark:text-white"
              />
              <div className="grid grid-cols-2 gap-2.5">
                <input
                  type="number"
                  min="1"
                  value={targetAmount}
                  onChange={(e) => setTargetAmount(e.target.value)}
                  placeholder="Target (₹)"
                  className="px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#070B14] border border-slate-200 dark:border-white/10 text-sm text-[#0B1220] dark:text-white"
                />
                <input
                  type="number"
                  min="0"
                  value={savedAmount}
                  onChange={(e) => setSavedAmount(e.target.value)}
                  placeholder="Saved (₹0)"
                  className="px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#070B14] border border-slate-200 dark:border-white/10 text-sm text-[#0B1220] dark:text-white"
                />
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="date"
                  value={targetDate}
                  onChange={(e) => setTargetDate(e.target.value)}
                  className="flex-1 px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#070B14] border border-slate-200 dark:border-white/10 text-sm text-[#0B1220] dark:text-white"
                />
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-[#1D72B8] text-white text-xs font-bold cursor-pointer"
                >
                  Save Goal
                </button>
              </div>
            </form>
          )}

          {/* Goal Cards */}
          {goals.length === 0 && !showForm ? (
            <div className="rounded-2xl bg-white dark:bg-[#111B2E] border border-slate-200/80 dark:border-white/10 p-8 text-center space-y-2.5 shadow-xs">
              <div className="w-12 h-12 rounded-2xl bg-[#1D72B8]/10 text-[#1D72B8] dark:text-[#60A5FA] flex items-center justify-center mx-auto">
                <Target size={22} />
              </div>
              <p className="text-sm font-bold text-[#0B1220] dark:text-white">No savings goals yet</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Track targets for an emergency fund, gadget, or trip separately from expenses.
              </p>
              <button
                type="button"
                onClick={openNewForm}
                className="px-4 py-2 rounded-full bg-[#1D72B8] text-white text-xs font-bold cursor-pointer"
              >
                + Create First Goal
              </button>
            </div>
          ) : (
            <div className="space-y-2.5">
              {goals.map((g) => {
                const prog = computeGoalProgress(g);
                const daysLeft = getDaysLeftLabel(g.targetDate);
                const isActive = activeGoalId === g.id;

                return (
                  <div
                    key={g.id}
                    className="p-4 rounded-2xl bg-white dark:bg-[#111B2E] border border-slate-200/80 dark:border-white/10 shadow-xs space-y-3"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setActiveGoalId(isActive ? null : g.id);
                        setTxMode('add');
                        setAmountInput('');
                      }}
                      className="w-full text-left space-y-3 cursor-pointer"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-10 h-10 rounded-xl bg-[#1D72B8]/10 flex items-center justify-center text-lg shrink-0">
                            <span aria-hidden="true">{getGoalEmoji(g.title)}</span>
                          </div>
                          <div className="min-w-0">
                            <div className="text-sm font-bold text-[#0B1220] dark:text-white flex items-center gap-1.5 truncate">
                              <span className="truncate">{g.title}</span>
                              {prog.achieved && <CheckCircle2 size={14} className="text-emerald-500 shrink-0" />}
                            </div>
                            <div className="text-xs text-slate-400 tabular-nums mt-0.5">
                              {prog.achieved
                                ? 'Goal reached'
                                : prog.monthlyNeeded
                                  ? `~${formatCurrency(prog.monthlyNeeded)}/mo · ${daysLeft}`
                                  : daysLeft || `${formatCurrency(prog.remaining)} remaining`}
                            </div>
                          </div>
                        </div>

                        <div className="text-right shrink-0">
                          <div className="text-sm font-extrabold text-[#0B1220] dark:text-white tabular-nums">
                            {formatCurrency(g.savedAmount)}
                          </div>
                          <div className="text-[11px] text-slate-400 tabular-nums">
                            of {formatCurrency(g.targetAmount)}
                          </div>
                        </div>
                      </div>

                      <div className="w-full h-1.5 rounded-full bg-slate-100 dark:bg-white/10 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${
                            prog.achieved ? 'bg-emerald-500' : 'bg-[#1D72B8] dark:bg-[#60A5FA]'
                          }`}
                          style={{ width: `${prog.pct}%` }}
                        />
                      </div>
                    </button>

                    {isActive && (
                      <div className="pt-2.5 border-t border-slate-100 dark:border-white/5 space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <div className="inline-flex rounded-xl bg-slate-100 dark:bg-white/5 p-0.5">
                            <button
                              type="button"
                              onClick={() => setTxMode('add')}
                              className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                                txMode === 'add'
                                  ? 'bg-white dark:bg-[#111B2E] text-[#0B1220] dark:text-white shadow-2xs'
                                  : 'text-slate-500'
                              }`}
                            >
                              + Deposit
                            </button>
                            <button
                              type="button"
                              onClick={() => setTxMode('withdraw')}
                              className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                                txMode === 'withdraw'
                                  ? 'bg-white dark:bg-[#111B2E] text-[#0B1220] dark:text-white shadow-2xs'
                                  : 'text-slate-500'
                              }`}
                            >
                              - Withdraw
                            </button>
                          </div>

                          <div className="flex items-center gap-1">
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

                        <div className="flex items-center gap-1.5">
                          {[500, 1000, 5000].map((amt) => (
                            <button
                              key={amt}
                              type="button"
                              onClick={() => handleApplyAmount(g.id, amt)}
                              className="flex-1 py-1.5 rounded-xl bg-[#1D72B8]/10 hover:bg-[#1D72B8]/20 text-xs font-bold text-[#1D72B8] dark:text-[#60A5FA] cursor-pointer"
                            >
                              {txMode === 'withdraw' ? '-' : '+'}{formatCurrency(amt)}
                            </button>
                          ))}
                        </div>

                        <div className="flex items-center gap-2">
                          <input
                            type="number"
                            min="1"
                            placeholder={txMode === 'withdraw' ? 'Withdraw amount' : 'Deposit amount'}
                            value={amountInput}
                            onChange={(e) => setAmountInput(e.target.value)}
                            className="flex-1 px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#070B14] border border-slate-200 dark:border-white/10 text-xs text-[#0B1220] dark:text-white"
                          />
                          <button
                            type="button"
                            onClick={() => handleApplyAmount(g.id, amountInput)}
                            className="px-4 py-2 rounded-xl bg-[#1D72B8] text-white text-xs font-bold cursor-pointer"
                          >
                            Apply
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
