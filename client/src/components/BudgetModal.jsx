import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Target, X, RefreshCw } from 'lucide-react';

/**
 * Direct Monthly Target Budget popup opened from the Remaining Budget card.
 */
export default function BudgetModal({
  isOpen,
  onClose,
  currentBudget = 0,
  selectedMonth,
  currency = '₹',
  formatCurrency,
  onSave
}) {
  const [budgetVal, setBudgetVal] = useState(currentBudget ? String(currentBudget) : '');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setBudgetVal(currentBudget ? String(currentBudget) : '');
    }
  }, [isOpen, currentBudget]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    const numeric = parseFloat(budgetVal);
    if (Number.isNaN(numeric) || numeric < 0) return;
    setSaving(true);
    try {
      await onSave(numeric);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in"
      style={{ touchAction: 'none' }}
    >
      <div className="fixed inset-0" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Monthly Target Budget"
        className="relative w-full max-w-md bg-white dark:bg-[#111B2E] rounded-3xl p-6 border border-slate-200 dark:border-white/10 shadow-2xl z-10 space-y-5 animate-scale-in max-h-[90vh] overflow-y-auto"
        style={{ overscrollBehavior: 'contain' }}
      >
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-white/10">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-blue-50 dark:bg-blue-900/30 text-[#1D72B8] dark:text-[#93C5FD] flex items-center justify-center">
              <Target size={18} />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Monthly Target Budget
              </h3>
              <p className="text-xs text-slate-400">
                Set your spending ceiling for {selectedMonth || 'this month'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-600 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
              Monthly Budget Amount ({currency})
            </label>
            <div className="relative">
              <span className="absolute left-3.5 top-2.5 text-base font-bold text-[#1D72B8] dark:text-[#93C5FD]">
                {currency}
              </span>
              <input
                type="number"
                min="0"
                step="500"
                value={budgetVal}
                onChange={(e) => setBudgetVal(e.target.value)}
                placeholder="12000"
                autoFocus
                className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 font-extrabold text-lg text-slate-900 dark:text-white focus:outline-none focus:border-[#1D72B8]"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-2 pt-1">
            {[10000, 15000, 20000, 25000, 30000].map((amt) => (
              <button
                key={amt}
                type="button"
                onClick={() => setBudgetVal(String(amt))}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition-all cursor-pointer ${
                  parseFloat(budgetVal) === amt
                    ? 'bg-[#1D72B8] text-white border-[#1D72B8]'
                    : 'border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:bg-[#1D72B8] hover:text-white hover:border-[#1D72B8]'
                }`}
              >
                {formatCurrency ? formatCurrency(amt) : `${currency}${amt}`}
              </button>
            ))}
          </div>

          <div className="flex items-center justify-end gap-2 pt-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-500 hover:bg-slate-100 dark:hover:bg-white/5 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-xl bg-[#1D72B8] hover:bg-[#19629E] text-white text-xs font-bold shadow-sm transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              {saving && <RefreshCw size={12} className="animate-spin" />}
              <span>Save Budget</span>
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}
