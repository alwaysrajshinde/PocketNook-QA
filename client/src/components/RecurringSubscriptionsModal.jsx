import React, { useState, useEffect, useMemo } from 'react';
import {
  CalendarClock,
  X,
  Plus,
  CheckCircle2,
  PauseCircle,
  PlayCircle,
  Trash2,
  Bell,
  Sparkles,
  Pencil
} from 'lucide-react';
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
  const [activeTab, setActiveTab] = useState('list'); // 'list' | 'upcoming' | 'add'
  const [editingSub, setEditingSub] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form state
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
      setActiveTab('list');
      setEditingSub(null);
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
    setActiveTab('add');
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
    setActiveTab('add');
  };

  const handleSaveForm = (e) => {
    e.preventDefault();
    if (!formName.trim()) {
      showToast('Please enter a bill or subscription name', 'error');
      return;
    }
    const numAmount = parseFloat(formAmount);
    if (isNaN(numAmount) || numAmount <= 0) {
      showToast('Please enter a valid amount', 'error');
      return;
    }

    const payload = {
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
    };

    saveRecurringSubscription(payload);
    showToast(
      editingSub ? 'Bill updated' : 'Recurring bill added',
      'success'
    );
    setActiveTab('list');
    setEditingSub(null);
  };

  const handleTogglePause = (subId) => {
    const updated = toggleSubscriptionStatus(subId);
    const sub = updated.find((s) => s.id === subId);
    showToast(
      sub?.status === 'paused' ? 'Paused' : 'Resumed',
      'info'
    );
  };

  const handleDelete = (subId, name) => {
    deleteRecurringSubscription(subId);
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

  const suggestions = activeTab === 'list'
    ? detectRecurringPatterns(getLocalTransactions(), subscriptions).filter(
        (p) => !dismissedKeys.includes(p.patternKey)
      )
    : [];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-slate-950/60 backdrop-blur-xs animate-fade-in"
      data-testid="recurring-subscriptions-modal"
    >
      <div className="fixed inset-0" onClick={onClose} />
      <div className="relative z-10 w-full sm:max-w-lg bg-[#F8FAFC] dark:bg-[#0B1220] rounded-t-3xl sm:rounded-3xl border border-slate-200/80 dark:border-white/10 shadow-2xl overflow-hidden flex flex-col max-h-[90vh] animate-scale-in">
        {/* Header */}
        <div className="px-5 pt-5 pb-3 flex items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-extrabold text-[#0B1220] dark:text-white tracking-tight">
              Recurring &amp; Bills
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Fixed bills, subscriptions &amp; 1-tap payment logging
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            {activeTab !== 'add' && (
              <button
                type="button"
                data-testid="btn-add-subscription"
                onClick={handleStartAdd}
                className="px-3 py-1.5 rounded-full bg-[#1D72B8] hover:bg-[#165c96] text-white text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors"
              >
                <Plus size={13} />
                <span>Add Bill</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-white dark:bg-[#111B2E] border border-slate-200/80 dark:border-white/10 flex items-center justify-center text-slate-600 dark:text-slate-300 cursor-pointer"
              aria-label="Close Modal"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Compact 3-Stat Strip */}
        <div className="px-5 pb-3 grid grid-cols-3 gap-2">
          <div className="p-2.5 rounded-2xl bg-white dark:bg-[#111B2E] border border-slate-200/80 dark:border-white/10">
            <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Monthly</div>
            <div
              className="text-sm font-extrabold text-[#0B1220] dark:text-white tabular-nums mt-0.5 truncate"
              data-testid="monthly-burn-rate-amount"
            >
              {formatCurrency(burnRate.monthlyTotal)}
            </div>
          </div>
          <div className="p-2.5 rounded-2xl bg-white dark:bg-[#111B2E] border border-slate-200/80 dark:border-white/10">
            <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Yearly</div>
            <div className="text-sm font-extrabold text-[#1D72B8] dark:text-[#60A5FA] tabular-nums mt-0.5 truncate">
              {formatCurrency(burnRate.yearlyTotal)}
            </div>
          </div>
          <div className="p-2.5 rounded-2xl bg-white dark:bg-[#111B2E] border border-slate-200/80 dark:border-white/10">
            <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Due ≤7d</div>
            <div className={`text-sm font-extrabold tabular-nums mt-0.5 flex items-center gap-1 ${
              upcomingRenewals.length > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-[#0B1220] dark:text-white'
            }`}>
              <Bell size={12} />
              <span>{upcomingRenewals.length}</span>
            </div>
          </div>
        </div>

        {/* Segmented Tab Switcher */}
        {activeTab !== 'add' && (
          <div className="px-5 pb-2">
            <div className="grid grid-cols-2 gap-1 p-1 rounded-2xl bg-slate-200/70 dark:bg-white/5">
              <button
                type="button"
                data-testid="tab-active-subs"
                onClick={() => setActiveTab('list')}
                className={`py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  activeTab === 'list'
                    ? 'bg-white dark:bg-[#111B2E] text-[#0B1220] dark:text-white shadow-xs'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                All Bills ({subscriptions.length})
              </button>
              <button
                type="button"
                data-testid="tab-upcoming-subs"
                onClick={() => setActiveTab('upcoming')}
                className={`py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                  activeTab === 'upcoming'
                    ? 'bg-white dark:bg-[#111B2E] text-[#0B1220] dark:text-white shadow-xs'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <span>Due Soon ({upcomingRenewals.length})</span>
              </button>
            </div>
          </div>
        )}

        {/* Body Content */}
        <div className="flex-1 overflow-y-auto px-5 pb-5 pt-1 space-y-3">
          {suggestions.length > 0 && (
            <div
              className="p-3.5 rounded-2xl bg-[#1D72B8]/8 dark:bg-[#60A5FA]/10 border border-[#1D72B8]/20 space-y-2"
              data-testid="detected-recurring-banner"
            >
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#1D72B8] dark:text-[#60A5FA]">
                <Sparkles size={13} />
                <span>Detected Repeats ({suggestions.length})</span>
              </div>
              <div className="space-y-1.5">
                {suggestions.map((sug) => (
                  <div
                    key={sug.patternKey}
                    className="p-2.5 rounded-xl bg-white dark:bg-[#111B2E] border border-slate-200/70 dark:border-white/10 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[#0B1220] dark:text-white truncate">{sug.name}</div>
                      <div className="text-[10.5px] text-slate-500 capitalize">
                        {formatCurrency(sug.amount)} · {sug.frequency} · {sug.occurrences}x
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
                        className="px-2.5 py-1 rounded-lg bg-[#1D72B8] text-white text-[11px] font-bold cursor-pointer"
                      >
                        Track
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          dismissRecurringPattern(sug.patternKey);
                          setDismissedKeys((prev) => [...prev, sug.patternKey]);
                        }}
                        className="px-2 py-1 rounded-lg bg-slate-100 dark:bg-white/10 text-slate-600 dark:text-slate-300 text-[11px] font-semibold cursor-pointer"
                      >
                        Ignore
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'add' ? (
            <form onSubmit={handleSaveForm} className="p-4 rounded-2xl bg-white dark:bg-[#111B2E] border border-slate-200/80 dark:border-white/10 space-y-3">
              <div className="text-xs font-extrabold text-[#0B1220] dark:text-white pb-2 border-b border-slate-100 dark:border-white/10 flex items-center justify-between">
                <span>{editingSub ? 'Edit Bill / Subscription' : 'New Recurring Bill'}</span>
                <button
                  type="button"
                  onClick={() => setActiveTab('list')}
                  className="text-xs font-semibold text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                >
                  Cancel
                </button>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                  Name *
                </label>
                <input
                  type="text"
                  data-testid="input-sub-name"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="e.g. Netflix, Rent, Internet"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0B1220] text-xs font-semibold text-[#0B1220] dark:text-white focus:outline-none focus:border-[#1D72B8]"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                    Amount (₹) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    data-testid="input-sub-amount"
                    value={formAmount}
                    onChange={(e) => setFormAmount(e.target.value)}
                    placeholder="499"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0B1220] text-xs font-semibold text-[#0B1220] dark:text-white focus:outline-none focus:border-[#1D72B8]"
                    required
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                    Cycle
                  </label>
                  <select
                    data-testid="select-sub-frequency"
                    value={formFrequency}
                    onChange={(e) => setFormFrequency(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0B1220] text-xs font-semibold text-[#0B1220] dark:text-white focus:outline-none focus:border-[#1D72B8]"
                  >
                    <option value="monthly">Monthly</option>
                    <option value="yearly">Yearly</option>
                    <option value="weekly">Weekly</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                    {formFrequency === 'weekly' ? 'Weekday (1-7)' : 'Billing Day (1-31)'}
                  </label>
                  <input
                    type="number"
                    min="1"
                    max={formFrequency === 'weekly' ? '7' : '31'}
                    data-testid="input-sub-billing-day"
                    value={formBillingDay}
                    onChange={(e) => setFormBillingDay(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0B1220] text-xs font-semibold text-[#0B1220] dark:text-white focus:outline-none focus:border-[#1D72B8]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                    Payment Mode
                  </label>
                  <select
                    data-testid="select-sub-payment-method"
                    value={formPaymentMethod}
                    onChange={(e) => setFormPaymentMethod(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0B1220] text-xs font-semibold text-[#0B1220] dark:text-white focus:outline-none focus:border-[#1D72B8]"
                  >
                    <option value="UPI">UPI / Auto-Pay</option>
                    <option value="Credit Card">Credit Card</option>
                    <option value="Debit Card">Debit Card</option>
                    <option value="NetBanking">NetBanking</option>
                    <option value="Cash">Cash</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                  Category
                </label>
                <select
                  value={formCategory}
                  onChange={(e) => setFormCategory(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0B1220] text-xs font-semibold text-[#0B1220] dark:text-white focus:outline-none focus:border-[#1D72B8]"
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
              </div>

              <div className="pt-1 flex gap-2">
                <button
                  type="submit"
                  data-testid="btn-save-subscription"
                  className="flex-1 py-2.5 px-4 rounded-xl bg-[#1D72B8] hover:bg-[#165c96] text-white font-bold text-xs transition-colors cursor-pointer"
                >
                  {editingSub ? 'Update Bill' : 'Save Bill'}
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('list')}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </form>
          ) : activeTab === 'upcoming' ? (
            upcomingRenewals.length === 0 ? (
              <div className="p-8 rounded-2xl bg-white dark:bg-[#111B2E] border border-dashed border-slate-200 dark:border-white/10 text-center space-y-1.5">
                <CheckCircle2 size={28} className="mx-auto text-emerald-500" />
                <h4 className="text-xs font-bold text-[#0B1220] dark:text-white">All Clear</h4>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  No recurring bills due in the next 7 days.
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {upcomingRenewals.map((sub) => (
                  <div
                    key={sub.id}
                    data-testid={`upcoming-item-${sub.id}`}
                    className="p-3.5 rounded-2xl bg-white dark:bg-[#111B2E] border border-amber-500/35 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold text-[#0B1220] dark:text-white flex items-center gap-1.5 truncate">
                        <span className="truncate">{sub.name}</span>
                        <span className="px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 text-[10px] font-bold shrink-0">
                          {sub.daysRemaining === 0 ? 'Today' : `In ${sub.daysRemaining}d`}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        {sub.nextDueDate} · {sub.paymentMethod}
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0">
                      <span className="text-sm font-extrabold text-[#0B1220] dark:text-white tabular-nums">
                        {formatCurrency(sub.amount)}
                      </span>
                      <button
                        type="button"
                        data-testid={`btn-log-expense-${sub.id}`}
                        disabled={isSubmitting}
                        onClick={() => handleLogExpense(sub)}
                        className="px-2.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <CheckCircle2 size={12} />
                        <span>Paid</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )
          ) : subscriptions.length === 0 ? (
            <div className="p-8 rounded-2xl bg-white dark:bg-[#111B2E] border border-dashed border-slate-200 dark:border-white/10 text-center space-y-2">
              <CalendarClock size={26} className="mx-auto text-[#1D72B8]" />
              <h4 className="text-xs font-bold text-[#0B1220] dark:text-white">No recurring bills yet</h4>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Track rent, utilities, and subscriptions in one place.
              </p>
              <button
                type="button"
                onClick={handleStartAdd}
                className="px-4 py-1.5 rounded-full bg-[#1D72B8] text-white text-xs font-bold cursor-pointer"
              >
                + Add First Bill
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              {subscriptions.map((sub) => {
                const isPaused = sub.status === 'paused';
                return (
                  <div
                    key={sub.id}
                    data-testid={`subscription-item-${sub.id}`}
                    className={`p-3.5 rounded-2xl bg-white dark:bg-[#111B2E] border transition-all flex items-center justify-between gap-2.5 ${
                      isPaused
                        ? 'border-slate-200/60 dark:border-white/5 opacity-60'
                        : 'border-slate-200/80 dark:border-white/10'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold text-[#0B1220] dark:text-white flex items-center gap-1.5 truncate">
                        <span className="truncate">{sub.name}</span>
                        <span className="px-1.5 py-0.5 rounded-md bg-slate-100 dark:bg-white/10 text-slate-500 dark:text-slate-300 text-[10px] font-semibold capitalize shrink-0">
                          {sub.frequency}
                        </span>
                        {isPaused && (
                          <span className="px-1.5 py-0.5 rounded-md bg-amber-500/15 text-amber-700 dark:text-amber-300 text-[10px] font-bold shrink-0">
                            Paused
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                        {sub.category} · Next {sub.nextDueDate || 'Auto'} · {sub.paymentMethod || 'UPI'}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <div className="text-right mr-0.5">
                        <div className="text-sm font-extrabold text-[#0B1220] dark:text-white tabular-nums">
                          {formatCurrency(sub.amount)}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          /{sub.frequency === 'yearly' ? 'yr' : sub.frequency === 'weekly' ? 'wk' : 'mo'}
                        </div>
                      </div>

                      {!isPaused && (
                        <button
                          type="button"
                          data-testid={`btn-log-expense-${sub.id}`}
                          disabled={isSubmitting}
                          title="Log payment as expense"
                          onClick={() => handleLogExpense(sub)}
                          className="p-1.5 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 cursor-pointer"
                        >
                          <CheckCircle2 size={14} />
                        </button>
                      )}
                      <button
                        type="button"
                        title="Edit bill"
                        onClick={() => handleStartEdit(sub)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-[#1D72B8] hover:bg-[#1D72B8]/10 cursor-pointer"
                      >
                        <Pencil size={13} />
                      </button>
                      <button
                        type="button"
                        data-testid={`btn-toggle-pause-${sub.id}`}
                        title={isPaused ? 'Resume bill' : 'Pause bill'}
                        onClick={() => handleTogglePause(sub.id)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/5 cursor-pointer"
                      >
                        {isPaused ? <PlayCircle size={14} /> : <PauseCircle size={14} />}
                      </button>
                      <button
                        type="button"
                        data-testid={`btn-delete-sub-${sub.id}`}
                        title="Delete bill"
                        onClick={() => handleDelete(sub.id, sub.name)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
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
