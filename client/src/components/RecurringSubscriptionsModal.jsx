import React, { useState, useEffect, useMemo } from 'react';
import {
  ArrowLeft,
  Plus,
  Check,
  Pause,
  Play,
  Trash2,
  Pencil,
  Sparkles,
  CalendarClock
} from 'lucide-react';
import CategoryIcon from './CategoryIcon';
import {
  getRecurringSubscriptions,
  saveRecurringSubscription,
  deleteRecurringSubscription,
  toggleSubscriptionStatus,
  calculateMonthlyBurnRate,
  getUpcomingRenewals,
  recordBillPaymentAsExpense,
  calculateNextDueDate,
  detectRecurringPatterns,
  dismissRecurringPattern
} from '../services/recurringExpensesService';
import { getLocalTransactions } from '../services/api';
import { useToast } from '../context/ToastContext';

export default function RecurringSubscriptionsModal({
  isOpen,
  onClose,
  formatCurrency = (v) => `₹${Number(v || 0).toLocaleString('en-IN')}`,
  categories = [],
  onRefreshAll = null
}) {
  const { showToast } = useToast();
  const [subscriptions, setSubscriptions] = useState([]);
  const [dismissedKeys, setDismissedKeys] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [expandedId, setExpandedId] = useState(null);
  const [editingSub, setEditingSub] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [formName, setFormName] = useState('');
  const [formAmount, setFormAmount] = useState('');
  const [formCategory, setFormCategory] = useState('Subscriptions');
  const [formFrequency, setFormFrequency] = useState('monthly');
  const [formBillingDay, setFormBillingDay] = useState(1);
  const [formPaymentMethod, setFormPaymentMethod] = useState('UPI');
  const [formNotes, setFormNotes] = useState('');

  useEffect(() => {
    if (isOpen) {
      setSubscriptions(getRecurringSubscriptions());
      setShowForm(false);
      setEditingSub(null);
      setExpandedId(null);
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

  useEffect(() => {
    const handleUpdate = (e) => {
      if (e.detail?.subscriptions) {
        setSubscriptions(e.detail.subscriptions);
      } else {
        setSubscriptions(getRecurringSubscriptions());
      }
    };
    window.addEventListener('recurring_subscriptions_updated', handleUpdate);
    return () => window.removeEventListener('recurring_subscriptions_updated', handleUpdate);
  }, []);

  const burnRate = useMemo(() => calculateMonthlyBurnRate(subscriptions), [subscriptions]);
  const upcomingRenewals = useMemo(() => getUpcomingRenewals(subscriptions, 7), [subscriptions]);

  const handleStartAdd = () => {
    setEditingSub(null);
    setFormName('');
    setFormAmount('');
    setFormCategory(categories[0]?.name || 'Subscriptions');
    setFormFrequency('monthly');
    setFormBillingDay(new Date().getDate());
    setFormPaymentMethod('UPI');
    setFormNotes('');
    setShowForm(true);
  };

  const handleStartEdit = (sub) => {
    setEditingSub(sub);
    setFormName(sub.name || '');
    setFormAmount(sub.amount || '');
    setFormCategory(sub.category || 'Subscriptions');
    setFormFrequency(sub.frequency || 'monthly');
    setFormBillingDay(sub.billingDay || 1);
    setFormPaymentMethod(sub.paymentMethod || 'UPI');
    setFormNotes(sub.notes || '');
    setShowForm(true);
  };

  const handleSaveForm = (e) => {
    e.preventDefault();
    if (!formName.trim()) {
      showToast('Please enter a bill name', 'error');
      return;
    }
    const numAmount = parseFloat(formAmount);
    if (isNaN(numAmount) || numAmount <= 0) {
      showToast('Please enter a valid amount', 'error');
      return;
    }

    saveRecurringSubscription({
      id: editingSub ? editingSub.id : undefined,
      name: formName.trim(),
      amount: numAmount,
      category: formCategory,
      frequency: formFrequency,
      billingDay: parseInt(formBillingDay, 10) || 1,
      paymentMethod: formPaymentMethod,
      notes: formNotes.trim(),
      status: editingSub ? editingSub.status : 'active',
      nextDueDate: calculateNextDueDate(formFrequency, formBillingDay)
    });

    showToast(editingSub ? 'Bill updated' : 'Recurring bill added', 'success');
    setShowForm(false);
    setEditingSub(null);
  };

  const handleTogglePause = (subId) => {
    const updated = toggleSubscriptionStatus(subId);
    const sub = updated.find((s) => s.id === subId);
    showToast(sub?.status === 'paused' ? 'Paused' : 'Resumed', 'info');
  };

  const handleDelete = (subId, name) => {
    deleteRecurringSubscription(subId);
    setExpandedId(null);
    showToast(`Removed "${name}"`, 'success');
  };

  const handleLogExpense = async (sub) => {
    try {
      setIsSubmitting(true);
      await recordBillPaymentAsExpense(sub);
      showToast(`Logged ${formatCurrency(sub.amount)} for "${sub.name}"`, 'success');
      if (onRefreshAll) onRefreshAll();
    } catch {
      showToast('Failed to log bill payment', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  const suggestions = !showForm
    ? detectRecurringPatterns(getLocalTransactions(), subscriptions).filter(
        (p) => !dismissedKeys.includes(p.patternKey)
      )
    : [];

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 sm:backdrop-blur-xs flex justify-center animate-fade-in"
      data-testid="recurring-subscriptions-modal"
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
            Recurring &amp; Bills
          </span>
          <button
            type="button"
            data-testid="btn-add-subscription"
            onClick={() => (showForm ? setShowForm(false) : handleStartAdd())}
            className="px-3.5 py-1.5 rounded-full bg-[#1D72B8] text-white text-xs font-bold flex items-center gap-1 shadow-xs cursor-pointer"
          >
            <Plus size={13} />
            <span>{showForm ? 'Close' : 'Add Bill'}</span>
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-4 pb-6 space-y-4">
          {/* Hero Summary Card */}
          {!showForm && (
            <div className="rounded-2xl p-5 bg-gradient-to-br from-[#0F1B33] via-[#13284A] to-[#1D4E89] text-white shadow-md flex items-center justify-between gap-3">
              <div>
                <div className="text-xs font-medium text-blue-100/80">Monthly Fixed Bills</div>
                <div
                  className="text-3xl font-extrabold tabular-nums mt-0.5"
                  data-testid="monthly-burn-rate-amount"
                >
                  {formatCurrency(burnRate.monthlyTotal)}
                </div>
              </div>
              <div className="text-right text-xs text-blue-100/80 tabular-nums space-y-0.5">
                <div>
                  <strong className="text-white">{formatCurrency(burnRate.yearlyTotal)}</strong>/yr
                </div>
                <div>
                  <strong className="text-white">{burnRate.activeCount}</strong> active
                </div>
              </div>
            </div>
          )}

          {/* Add / Edit Form */}
          {showForm ? (
            <form
              onSubmit={handleSaveForm}
              className="p-4 rounded-2xl bg-white dark:bg-[#111B2E] border border-slate-200/80 dark:border-white/10 shadow-xs space-y-3"
            >
              <div className="text-sm font-extrabold text-[#0B1220] dark:text-white">
                {editingSub ? 'Edit Recurring Bill' : 'New Recurring Bill'}
              </div>

              <input
                type="text"
                data-testid="input-sub-name"
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                placeholder="Bill name (e.g., Netflix, Rent, Wi-Fi)"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#070B14] border border-slate-200 dark:border-white/10 text-sm text-[#0B1220] dark:text-white"
                required
              />

              <div className="grid grid-cols-2 gap-2.5">
                <input
                  type="number"
                  step="0.01"
                  data-testid="input-sub-amount"
                  value={formAmount}
                  onChange={(e) => setFormAmount(e.target.value)}
                  placeholder="Amount (₹)"
                  className="px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#070B14] border border-slate-200 dark:border-white/10 text-sm text-[#0B1220] dark:text-white"
                  required
                />
                <select
                  data-testid="select-sub-frequency"
                  value={formFrequency}
                  onChange={(e) => setFormFrequency(e.target.value)}
                  className="px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#070B14] border border-slate-200 dark:border-white/10 text-sm text-[#0B1220] dark:text-white"
                >
                  <option value="monthly">Monthly</option>
                  <option value="yearly">Yearly</option>
                  <option value="weekly">Weekly</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <input
                  type="number"
                  min="1"
                  max={formFrequency === 'weekly' ? '7' : '31'}
                  data-testid="input-sub-billing-day"
                  value={formBillingDay}
                  onChange={(e) => setFormBillingDay(e.target.value)}
                  placeholder={formFrequency === 'weekly' ? 'Weekday (1-7)' : 'Day of month'}
                  className="px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#070B14] border border-slate-200 dark:border-white/10 text-sm text-[#0B1220] dark:text-white"
                />
                <select
                  data-testid="select-sub-payment-method"
                  value={formPaymentMethod}
                  onChange={(e) => setFormPaymentMethod(e.target.value)}
                  className="px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#070B14] border border-slate-200 dark:border-white/10 text-sm text-[#0B1220] dark:text-white"
                >
                  <option value="UPI">UPI</option>
                  <option value="Credit Card">Credit Card</option>
                  <option value="Debit Card">Debit Card</option>
                  <option value="NetBanking">NetBanking</option>
                  <option value="Cash">Cash</option>
                </select>
              </div>

              <select
                value={formCategory}
                onChange={(e) => setFormCategory(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#070B14] border border-slate-200 dark:border-white/10 text-sm text-[#0B1220] dark:text-white"
              >
                {categories.length > 0 ? (
                  categories.map((cat) => (
                    <option key={cat.id || cat.name} value={cat.name}>
                      {cat.name}
                    </option>
                  ))
                ) : (
                  <>
                    <option value="Subscriptions">Subscriptions</option>
                    <option value="Utilities">Utilities</option>
                    <option value="Bills">Bills</option>
                    <option value="Rent">Rent</option>
                    <option value="Shopping">Shopping</option>
                  </>
                )}
              </select>

              <div className="flex gap-2 pt-1">
                <button
                  type="submit"
                  data-testid="btn-save-subscription"
                  className="flex-1 py-2.5 rounded-xl bg-[#1D72B8] text-white text-xs font-bold cursor-pointer"
                >
                  {editingSub ? 'Update Bill' : 'Save Bill'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-white/10 text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </form>
          ) : (
            <>
              {/* Due Within 7 Days */}
              {upcomingRenewals.length > 0 && (
                <div className="space-y-2">
                  <div className="px-1 text-xs font-bold text-amber-600 dark:text-amber-400">
                    Due within 7 days ({upcomingRenewals.length})
                  </div>
                  <div className="space-y-2">
                    {upcomingRenewals.map((sub) => (
                      <div
                        key={sub.id}
                        data-testid={`upcoming-item-${sub.id}`}
                        className="p-3.5 rounded-2xl bg-amber-500/8 dark:bg-amber-500/10 border border-amber-500/30 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <div className="text-sm font-bold text-[#0B1220] dark:text-white truncate">{sub.name}</div>
                          <div className="text-xs text-amber-700 dark:text-amber-300">
                            {sub.daysRemaining === 0 ? 'Due today' : `Due in ${sub.daysRemaining}d`} · {sub.nextDueDate}
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="text-sm font-extrabold text-[#0B1220] dark:text-white tabular-nums">
                            {formatCurrency(sub.amount)}
                          </span>
                          <button
                            type="button"
                            data-testid={`btn-log-expense-${sub.id}`}
                            disabled={isSubmitting}
                            onClick={() => handleLogExpense(sub)}
                            className="px-3 py-1.5 rounded-full bg-emerald-600 text-white text-xs font-bold cursor-pointer"
                          >
                            Mark Paid
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Auto-Detected Repeats */}
              {suggestions.length > 0 && (
                <div className="space-y-2" data-testid="detected-recurring-banner">
                  <div className="px-1 flex items-center gap-1.5 text-xs font-bold text-[#1D72B8] dark:text-[#60A5FA]">
                    <Sparkles size={13} />
                    <span>Detected from your spending</span>
                  </div>
                  <div className="space-y-2">
                    {suggestions.map((sug) => (
                      <div
                        key={sug.patternKey}
                        className="p-3.5 rounded-2xl bg-white dark:bg-[#111B2E] border border-[#1D72B8]/25 shadow-xs flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <div className="text-sm font-bold text-[#0B1220] dark:text-white truncate">{sug.name}</div>
                          <div className="text-xs text-slate-400 capitalize">
                            {formatCurrency(sug.amount)} · {sug.frequency}
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              const updated = saveRecurringSubscription({
                                name: sug.name,
                                amount: sug.amount,
                                category: sug.category,
                                frequency: sug.frequency,
                                billingDay: sug.billingDay,
                                paymentMethod: sug.paymentMethod,
                                status: 'active',
                                reminderDays: 5
                              });
                              setSubscriptions(updated);
                              showToast(`Tracking ${sug.name}`, 'success');
                            }}
                            className="px-3 py-1 rounded-full bg-[#1D72B8] text-white text-xs font-bold cursor-pointer"
                          >
                            Track
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              dismissRecurringPattern(sug.patternKey);
                              setDismissedKeys((prev) => [...prev, sug.patternKey]);
                            }}
                            className="px-2.5 py-1 rounded-full bg-slate-100 dark:bg-white/10 text-slate-500 text-xs font-semibold cursor-pointer"
                          >
                            Ignore
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* All Bills */}
              <div className="space-y-2">
                <div className="px-1 text-xs font-bold text-slate-500 dark:text-slate-400">
                  All Bills ({subscriptions.length})
                </div>

                {subscriptions.length === 0 ? (
                  <div className="rounded-2xl bg-white dark:bg-[#111B2E] border border-slate-200/80 dark:border-white/10 p-8 text-center space-y-2.5 shadow-xs">
                    <div className="w-12 h-12 rounded-2xl bg-[#1D72B8]/10 text-[#1D72B8] dark:text-[#60A5FA] flex items-center justify-center mx-auto">
                      <CalendarClock size={22} />
                    </div>
                    <p className="text-sm font-bold text-[#0B1220] dark:text-white">No recurring bills yet</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Add rent, Wi-Fi, or subscriptions to track monthly fixed costs.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {subscriptions.map((sub) => {
                      const isPaused = sub.status === 'paused';
                      const isExpanded = expandedId === sub.id;

                      return (
                        <div
                          key={sub.id}
                          data-testid={`subscription-item-${sub.id}`}
                          className={`rounded-2xl bg-white dark:bg-[#111B2E] border border-slate-200/80 dark:border-white/10 shadow-xs overflow-hidden ${
                            isPaused ? 'opacity-60' : ''
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => setExpandedId(isExpanded ? null : sub.id)}
                            className="w-full p-3.5 flex items-center justify-between gap-3 text-left cursor-pointer"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="w-9 h-9 rounded-xl bg-[#1D72B8]/10 flex items-center justify-center shrink-0">
                                <CategoryIcon name={sub.category || 'Bills'} color="#1D72B8" size={16} />
                              </div>
                              <div className="min-w-0">
                                <div className="text-sm font-bold text-[#0B1220] dark:text-white truncate">
                                  {sub.name}
                                </div>
                                <div className="text-xs text-slate-400 truncate">
                                  {isPaused ? 'Paused' : `Next ${sub.nextDueDate || 'Auto'}`} · {sub.paymentMethod || 'UPI'}
                                </div>
                              </div>
                            </div>
                            <div className="text-right shrink-0">
                              <div className="text-sm font-extrabold text-[#0B1220] dark:text-white tabular-nums">
                                {formatCurrency(sub.amount)}
                              </div>
                              <div className="text-[11px] text-slate-400">
                                /{sub.frequency === 'yearly' ? 'yr' : sub.frequency === 'weekly' ? 'wk' : 'mo'}
                              </div>
                            </div>
                          </button>

                          {isExpanded && (
                            <div className="px-3.5 pb-3.5 pt-2 border-t border-slate-100 dark:border-white/5 flex items-center gap-2">
                              {!isPaused && (
                                <button
                                  type="button"
                                  data-testid={`btn-log-expense-${sub.id}`}
                                  disabled={isSubmitting}
                                  onClick={() => handleLogExpense(sub)}
                                  className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
                                >
                                  <Check size={13} />
                                  <span>Log Paid</span>
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => handleStartEdit(sub)}
                                className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-white/10 text-xs font-semibold text-[#0B1220] dark:text-white flex items-center gap-1 cursor-pointer"
                              >
                                <Pencil size={12} />
                                <span>Edit</span>
                              </button>
                              <button
                                type="button"
                                data-testid={`btn-toggle-pause-${sub.id}`}
                                onClick={() => handleTogglePause(sub.id)}
                                className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-white/10 text-xs font-semibold text-[#0B1220] dark:text-white flex items-center gap-1 cursor-pointer"
                              >
                                {isPaused ? <Play size={12} /> : <Pause size={12} />}
                                <span>{isPaused ? 'Resume' : 'Pause'}</span>
                              </button>
                              <button
                                type="button"
                                data-testid={`btn-delete-sub-${sub.id}`}
                                onClick={() => handleDelete(sub.id, sub.name)}
                                aria-label={`Delete ${sub.name}`}
                                className="ml-auto p-1.5 rounded-xl text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
