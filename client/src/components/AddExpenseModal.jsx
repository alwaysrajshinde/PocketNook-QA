import React, { useState, useMemo, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  X, Check, Plus, Calendar, Send, Banknote, CreditCard, Landmark,
  RotateCcw, Receipt, Search, ChevronDown, ChevronUp, Mic, CopyCheck
} from 'lucide-react';
import CategoryIcon from './CategoryIcon';
import { useLanguage } from '../context/LanguageContext';
import { getLocalTransactions } from '../services/api';
import { detectDuplicateExpense } from '../services/shareDuplicateService';
import { isVoiceInputSupported, listenForExpenseSpeech, parseSpokenExpense } from '../services/voiceExpenseService';

export default function AddExpenseModal({
  isOpen,
  onClose,
  onSave,
  categories = [],
  editingTransaction = null,
  currency = '₹',
  initialDate = new Date().toISOString().slice(0, 10),
  initialPrefill = null,
  onSaveAnotherSuccess
}) {
  const { t } = useLanguage();

  const [isRefund, setIsRefund] = useState(editingTransaction ? Boolean(editingTransaction.is_refund) : false);
  const [amount, setAmount] = useState(editingTransaction ? String(Math.abs(editingTransaction.amount)) : '');
  const [category, setCategory] = useState(editingTransaction ? editingTransaction.category : 'Food');
  const [searchCat, setSearchCat] = useState('');
  const [paymentMode, setPaymentMode] = useState(editingTransaction ? (editingTransaction.payment_mode || 'UPI') : 'UPI');
  const [date, setDate] = useState(editingTransaction ? editingTransaction.date : initialDate);
  const [description, setDescription] = useState(editingTransaction ? (editingTransaction.description || '') : '');
  const [showAllCategories, setShowAllCategories] = useState(false);
  const [showCatSearch, setShowCatSearch] = useState(false);
  const [listeningVoice, setListeningVoice] = useState(false);
  const [voiceTranscript, setVoiceTranscript] = useState('');
  const [duplicateConfirmed, setDuplicateConfirmed] = useState(false);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [miniSuccess, setMiniSuccess] = useState(false);

  // Reset form state every time modal opens so previous values never linger
  useEffect(() => {
    if (!isOpen) return;
    if (editingTransaction) {
      setIsRefund(Boolean(editingTransaction.is_refund));
      setAmount(String(Math.abs(editingTransaction.amount)));
      setCategory(editingTransaction.category || 'Food');
      setPaymentMode(editingTransaction.payment_mode || 'UPI');
      setDate(editingTransaction.date || initialDate);
      setDescription(editingTransaction.description || '');
    } else if (initialPrefill) {
      setIsRefund(Boolean(initialPrefill.is_refund));
      setAmount(initialPrefill.amount ? String(initialPrefill.amount) : '');
      setCategory(initialPrefill.category || 'Food');
      setPaymentMode(initialPrefill.payment_mode || initialPrefill.paymentMode || 'UPI');
      setDate(initialPrefill.date || initialDate);
      setDescription(initialPrefill.description || initialPrefill.label || '');
    } else {
      setIsRefund(false);
      setAmount('');
      setCategory('Food');
      setPaymentMode('UPI');
      setDate(initialDate);
      setDescription('');
    }
    setSearchCat('');
    setShowAllCategories(false);
    setShowCatSearch(false);
    setVoiceTranscript('');
    setDuplicateConfirmed(false);
    setError('');
    if (initialPrefill?.autoStartVoice && !editingTransaction) {
      setTimeout(() => { handleVoiceEntry(); }, 180);
    }
  }, [isOpen, editingTransaction, initialDate, initialPrefill]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  const activeCategories = useMemo(() => {
    return (categories || []).filter((c) => !c.archived);
  }, [categories]);

  const quickCategories = useMemo(() => {
    const fallback = [
      { name: 'Food', icon: 'Utensils', color: '#1D72B8' },
      { name: 'Groceries', icon: 'ShoppingBasket', color: '#10B981' },
      { name: 'Transportation', icon: 'Car', color: '#F59E0B' },
      { name: 'Shopping', icon: 'ShoppingBag', color: '#EC4899' },
      { name: 'Bills', icon: 'Lightbulb', color: '#3B82F6' },
      { name: 'Entertainment', icon: 'Film', color: '#8B5CF6' },
      { name: 'Health', icon: 'HeartPulse', color: '#EF4444' },
      { name: 'Other', icon: 'MoreHorizontal', color: '#64748B' }
    ];
    const source = activeCategories && activeCategories.length > 0 ? activeCategories : fallback;
    const quick = source.filter((c) => Boolean(c.is_quick));
    const base = quick.length >= 4 ? quick : source;
    if (category) {
      const selectedObj = source.find((c) => c.name === category);
      if (selectedObj) {
        const rest = base.filter((c) => c.name !== category);
        return [selectedObj, ...rest].slice(0, 10);
      }
    }
    return base.slice(0, 10);
  }, [activeCategories, category]);

  const filteredCategories = useMemo(() => {
    const matched = activeCategories.filter((c) =>
      (c.name || '').toLowerCase().includes(searchCat.toLowerCase())
    );
    if (category && !searchCat.trim()) {
      const selectedObj = matched.find((c) => c.name === category);
      if (selectedObj) {
        return [selectedObj, ...matched.filter((c) => c.name !== category)];
      }
    }
    return matched;
  }, [activeCategories, searchCat, category]);

  const duplicateWarning = useMemo(() => {
    if (!isOpen || isRefund) return { isDuplicate: false };
    const parsedAmt = parseFloat(amount);
    if (!Number.isFinite(parsedAmt) || parsedAmt <= 0 || !date || !description.trim()) {
      return { isDuplicate: false };
    }
    const existing = getLocalTransactions().filter(
      (tx) => !editingTransaction || String(tx.id) !== String(editingTransaction.id)
    );
    return detectDuplicateExpense(
      { amount: parsedAmt, date, merchant: description.trim(), paymentMode },
      existing
    );
  }, [isOpen, isRefund, amount, date, description, paymentMode, editingTransaction]);

  useEffect(() => {
    setDuplicateConfirmed(false);
  }, [amount, date, description, paymentMode]);

  if (!isOpen) return null;

  const todayStr = new Date().toISOString().slice(0, 10);
  const yesterdayDate = new Date();
  yesterdayDate.setDate(yesterdayDate.getDate() - 1);
  const yesterdayStr = yesterdayDate.toISOString().slice(0, 10);

  const handleQuickAddAmount = (addVal) => {
    const current = parseFloat(amount) || 0;
    setAmount(String(current + addVal));
  };

  const handleSetQuickDate = (offsetDays) => {
    const target = new Date();
    target.setDate(target.getDate() - offsetDays);
    setDate(target.toISOString().slice(0, 10));
  };

  const handleVoiceEntry = async () => {
    if (listeningVoice) return;
    setError('');
    setListeningVoice(true);
    try {
      const transcript = await listenForExpenseSpeech({ language: 'en-IN' });
      if (!transcript) {
        setError('No speech detected. Please try again or type below.');
        return;
      }
      setVoiceTranscript(transcript);
      const parsed = parseSpokenExpense(transcript, activeCategories);
      if (parsed.amount !== null) setAmount(String(parsed.amount));
      if (parsed.description) setDescription(parsed.description);
      if (parsed.category) setCategory(parsed.category);
      if (parsed.paymentMode) setPaymentMode(parsed.paymentMode);
      if (parsed.date) setDate(parsed.date);
    } catch (err) {
      setError(err?.message || 'Voice entry unavailable.');
    } finally {
      setListeningVoice(false);
    }
  };

  const handleSubmit = async (e, keepOpen = false) => {
    if (e && e.preventDefault) e.preventDefault();
    if (!amount || isNaN(parseFloat(amount)) || parseFloat(amount) <= 0) {
      setError('Please enter a valid positive amount');
      return;
    }
    if (!category) {
      setError('Please select a category');
      return;
    }
    if (!date) {
      setError('Please choose a date');
      return;
    }
    if (duplicateWarning.isDuplicate && !duplicateConfirmed) {
      setDuplicateConfirmed(true);
      return;
    }

    try {
      setSaving(true);
      setError('');
      await onSave({
        id: editingTransaction?.id,
        amount: parseFloat(amount),
        category,
        payment_mode: paymentMode,
        date,
        description,
        is_refund: isRefund
      });

      if (keepOpen) {
        setAmount('');
        setDescription('');
        setMiniSuccess(true);
        setTimeout(() => setMiniSuccess(false), 2000);
        if (onSaveAnotherSuccess) onSaveAnotherSuccess();
      } else {
        setAmount('');
        setDescription('');
        onClose();
      }
    } catch (err) {
      setError(err.message || 'Failed to save transaction');
    } finally {
      setSaving(false);
    }
  };

  const parsedAmt = parseFloat(amount);
  const hasValidAmt = !isNaN(parsedAmt) && parsedAmt > 0;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-900/55 backdrop-blur-sm animate-fade-in"
      style={{ touchAction: 'none' }}
    >
      {/* Backdrop */}
      <div className="fixed inset-0" onClick={onClose} />

      {/* Sheet matching PocketNook Soft-Blue Atmospheric Design */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label={editingTransaction ? 'Edit Transaction' : 'Add Transaction'}
        className="relative z-10 w-full max-w-md soft-blue-atmosphere rounded-t-3xl sm:rounded-3xl shadow-2xl max-h-[94dvh] flex flex-col overflow-hidden border border-white/60 dark:border-white/10 animate-slide-up transition-colors"
        style={{ overscrollBehavior: 'contain' }}
      >
        {/* Mobile drag handle */}
        <div className="w-10 h-1 bg-slate-400/40 dark:bg-white/20 rounded-full mx-auto mt-2.5 sm:hidden flex-shrink-0" />

        {/* Atmospheric Top Bar */}
        <div className="flex items-center justify-between px-4 pt-3 pb-1 flex-shrink-0">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="w-9 h-9 rounded-full bg-white/90 hover:bg-white dark:bg-white/10 dark:hover:bg-white/20 backdrop-blur-md border border-white/70 dark:border-white/10 flex items-center justify-center text-[#0B1220] dark:text-white shadow-xs transition-colors cursor-pointer"
          >
            <X size={16} strokeWidth={2} />
          </button>

          {/* Compact Type Pill right in the header */}
          <div className="inline-flex items-center bg-white/85 dark:bg-[#111B2E] p-0.5 rounded-full border border-white/80 dark:border-white/10 shadow-xs">
            <button
              type="button"
              onClick={() => setIsRefund(false)}
              className={`flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                !isRefund
                  ? 'bg-[#1D72B8] text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <Receipt size={11} />
              <span>{t('expense', 'Expense')}</span>
            </button>
            <button
              type="button"
              onClick={() => setIsRefund(true)}
              className={`flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                isRefund
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <RotateCcw size={11} />
              <span>{t('incomeRefund', 'Income')}</span>
            </button>
          </div>

          <div className="flex items-center gap-1.5 justify-end">
            {isVoiceInputSupported() && !editingTransaction && (
              <button
                type="button"
                data-testid="add-expense-voice-btn"
                onClick={handleVoiceEntry}
                disabled={listeningVoice}
                title="Voice Expense Entry"
                aria-label="Voice Expense Entry"
                className={`w-9 h-9 rounded-full flex items-center justify-center border transition-colors cursor-pointer ${
                  listeningVoice
                    ? 'bg-rose-500 text-white border-rose-500 animate-pulse'
                    : 'bg-white/90 hover:bg-white dark:bg-white/10 dark:hover:bg-white/20 border-white/70 dark:border-white/10 text-[#1D72B8] dark:text-[#93C5FD]'
                }`}
              >
                <Mic size={16} />
              </button>
            )}
            {miniSuccess && (
              <span className="w-8 h-8 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center animate-fade-in" title="Saved">
                <Check size={14} strokeWidth={3} />
              </span>
            )}
          </div>
        </div>

        {/* Natural User Flow: 1. Amount -> 2. What for (Category + Note) -> 3. How & When (Payment + Date) */}
        <form id="add-expense-form" noValidate onSubmit={(e) => handleSubmit(e, false)} className="flex-1 overflow-y-auto px-4 pb-3 space-y-3">
          {voiceTranscript && (
            <div className="px-3.5 py-2 bg-[#1D72B8]/10 border border-[#1D72B8]/25 rounded-2xl text-[#1D72B8] dark:text-[#93C5FD] text-[11px] font-semibold flex items-center justify-between gap-2">
              <span className="truncate">Heard: &ldquo;{voiceTranscript}&rdquo;</span>
              <button type="button" onClick={() => setVoiceTranscript('')} className="cursor-pointer"><X size={12} /></button>
            </div>
          )}

          {duplicateWarning.isDuplicate && (
            <div
              data-testid="add-expense-duplicate-warning"
              className="px-3.5 py-2.5 bg-amber-50 dark:bg-amber-900/25 border border-amber-200 dark:border-amber-700/50 rounded-2xl text-amber-900 dark:text-amber-200 text-[11px] flex items-start gap-2"
            >
              <CopyCheck size={14} className="shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
              <div>
                <div className="font-bold">Possible Duplicate Expense</div>
                <p>{duplicateWarning.matchReason} Tap Save again to confirm if intentional.</p>
              </div>
            </div>
          )}

          {error && (
            <div className="px-3.5 py-2 bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 rounded-2xl text-rose-600 dark:text-rose-300 text-xs font-semibold">
              {error}
            </div>
          )}

          {/* STEP 1: HOW MUCH? */}
          <div className="pt-1 pb-1 text-center space-y-2">
            <span className="text-[11px] font-medium text-slate-600 dark:text-slate-300 block">
              {editingTransaction ? 'Edit amount' : isRefund ? 'How much did you receive?' : 'How much did you spend?'}
            </span>

            <div className="flex items-baseline justify-center gap-1">
              <span className={`text-2xl font-bold ${isRefund ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400'}`}>
                {currency}
              </span>
              <input
                type="number"
                inputMode="decimal"
                step="any"
                min="0.01"
                required
                placeholder="0"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className={`w-44 bg-transparent text-center text-4xl font-extrabold focus:outline-none tabular-nums placeholder:text-slate-400/50 dark:placeholder:text-slate-600 ${
                  isRefund
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-[#0B1220] dark:text-white'
                }`}
              />
            </div>

            <div className="flex items-center justify-center gap-1.5 flex-wrap">
              {[50, 100, 500, 1000].map((quickVal) => (
                <button
                  key={quickVal}
                  type="button"
                  onClick={() => handleQuickAddAmount(quickVal)}
                  className="px-3 py-1 rounded-full text-[11px] font-semibold bg-white/90 dark:bg-[#111B2E] border border-slate-200/80 dark:border-white/10 hover:border-[#1D72B8] text-[#0B1220] dark:text-slate-200 shadow-xs transition-colors cursor-pointer active:scale-95 tabular-nums"
                >
                  +{currency}{quickVal.toLocaleString('en-IN')}
                </button>
              ))}
              {hasValidAmt && (
                <button
                  type="button"
                  onClick={() => setAmount('')}
                  className="px-2.5 py-1 rounded-full text-[11px] font-semibold text-[#1D72B8] dark:text-[#60A5FA] hover:underline cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>

            {!editingTransaction && (
              <div className="pt-1 flex justify-center">
                <button
                  type="button"
                  data-testid="add-expense-voice-pill"
                  onClick={handleVoiceEntry}
                  disabled={listeningVoice}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[11px] font-bold border transition-all cursor-pointer ${
                    listeningVoice
                      ? 'bg-rose-500 border-rose-500 text-white animate-pulse'
                      : 'bg-[#1D72B8]/10 hover:bg-[#1D72B8]/15 border-[#1D72B8]/25 text-[#1D72B8] dark:text-[#93C5FD]'
                  }`}
                >
                  <Mic size={12} />
                  <span>{listeningVoice ? 'Listening...' : 'Speak Expense (e.g. "120 petrol today")'}</span>
                </button>
              </div>
            )}
          </div>

          {/* STEP 2: WHAT FOR? (Category + Note) */}
          <div className="rounded-2xl bg-white dark:bg-[#111B2E] border border-slate-200/80 dark:border-white/10 shadow-xs divide-y divide-slate-100 dark:divide-white/5 overflow-hidden">
            <div className="px-3.5 py-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-200 whitespace-nowrap">
                    {t('category', 'What was it for?')}
                  </span>
                  <button
                    type="button"
                    data-testid="add-expense-category-search-toggle"
                    onClick={() => {
                      setShowCatSearch((prev) => {
                        if (prev) setSearchCat('');
                        return !prev;
                      });
                    }}
                    aria-label="Search categories"
                    title="Search categories"
                    className={`w-6 h-6 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                      showCatSearch
                        ? 'bg-[#1D72B8] text-white'
                        : 'bg-slate-100 dark:bg-white/10 text-slate-500 dark:text-slate-300 hover:text-[#1D72B8]'
                    }`}
                  >
                    <Search size={11} strokeWidth={2.3} />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setShowAllCategories((v) => !v)}
                  className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-[#1D72B8] dark:text-[#60A5FA] hover:underline cursor-pointer flex-shrink-0"
                >
                  <span>{showAllCategories ? 'Less' : t('moreCategories', 'All')}</span>
                  {showAllCategories ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                </button>
              </div>

              {showCatSearch && (
                <div className="relative animate-fade-in">
                  <Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    autoFocus
                    data-testid="add-expense-category-search"
                    placeholder={t('searchCategories', 'Type to filter categories...')}
                    value={searchCat}
                    onChange={(e) => setSearchCat(e.target.value)}
                    className="w-full h-7 pl-7 pr-7 bg-slate-50/90 dark:bg-[#0B1220] border border-slate-200/80 dark:border-white/10 rounded-lg text-[11px] font-medium text-[#0B1220] dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-[#1D72B8]"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setSearchCat('');
                      setShowCatSearch(false);
                    }}
                    aria-label="Close category search"
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-white cursor-pointer"
                  >
                    <X size={12} />
                  </button>
                </div>
              )}

              {/* Category Picker: either complete grid (when More/All is open) or single horizontal slider */}
              {showAllCategories && !searchCat.trim() ? (
                <div className="pt-1 animate-fade-in">
                  <div className="grid grid-cols-2 gap-1.5 max-h-44 overflow-y-auto pr-0.5">
                    {filteredCategories.map((c) => {
                      const isSelected = category === c.name;
                      const catColor = c.color || '#1D72B8';
                      return (
                        <button
                          key={c.id || c.name}
                          type="button"
                          onClick={() => {
                            setCategory(c.name);
                            setShowAllCategories(false);
                          }}
                          className={`flex items-center gap-2 px-2.5 py-2 rounded-xl text-xs font-semibold truncate text-left border cursor-pointer transition-colors ${
                            isSelected
                              ? 'border-[#1D72B8] bg-[#1D72B8] text-white shadow-xs'
                              : 'bg-slate-50/90 dark:bg-white/[0.04] border-slate-200/80 dark:border-white/10 hover:border-[#1D72B8]/50 text-slate-700 dark:text-slate-200'
                          }`}
                        >
                          <span
                            className="w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0"
                            style={{ backgroundColor: isSelected ? 'rgba(255,255,255,0.2)' : `${catColor}15` }}
                          >
                            <CategoryIcon name={c.name} icon={c.icon} color={isSelected ? '#FFFFFF' : catColor} size={12} />
                          </span>
                          <span className="truncate">{c.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-2 overflow-x-auto scrollbar-none pb-0.5">
                  {(searchCat.trim() ? filteredCategories : quickCategories).length > 0 ? (
                    (searchCat.trim() ? filteredCategories : quickCategories).map((cat) => {
                      const isSelected = category === cat.name;
                      const catColor = cat.color || '#1D72B8';
                      return (
                        <button
                          key={cat.id || cat.name}
                          type="button"
                          onClick={() => {
                            setCategory(cat.name);
                            if (searchCat) {
                              setSearchCat('');
                              setShowCatSearch(false);
                            }
                          }}
                          className={`inline-flex items-center gap-1.5 pl-1.5 pr-3 py-1.5 rounded-full border text-xs font-semibold whitespace-nowrap flex-shrink-0 transition-all cursor-pointer active:scale-95 ${
                            isSelected
                              ? 'bg-[#1D72B8] border-[#1D72B8] text-white shadow-xs'
                              : 'bg-slate-50/90 dark:bg-white/[0.04] border-slate-200/80 dark:border-white/10 text-[#0B1220] dark:text-slate-200 hover:border-[#1D72B8]/50'
                          }`}
                        >
                          <span
                            className="w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0"
                            style={{
                              backgroundColor: isSelected ? 'rgba(255,255,255,0.2)' : `${catColor}15`
                            }}
                          >
                            <CategoryIcon
                              name={cat.name}
                              icon={cat.icon}
                              color={isSelected ? '#FFFFFF' : catColor}
                              size={13}
                            />
                          </span>
                          <span>{cat.name}</span>
                        </button>
                      );
                    })
                  ) : (
                    <span className="text-xs text-slate-400 py-1 px-1">
                      No matching categories
                    </span>
                  )}
                </div>
              )}
            </div>

            <div className="px-3.5 py-2.5 flex items-center gap-2.5">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 flex-shrink-0">
                Note
              </span>
              <input
                type="text"
                placeholder={t('notesPlaceholder', 'Add a short note (optional)...')}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="flex-1 min-w-0 bg-transparent text-xs font-medium text-[#0B1220] dark:text-white placeholder:text-slate-400 focus:outline-none"
              />
            </div>
          </div>

          {/* STEP 3: HOW & WHEN? (Pre-filled defaults: UPI + Today) */}
          <div className="rounded-2xl bg-white dark:bg-[#111B2E] border border-slate-200/80 dark:border-white/10 shadow-xs divide-y divide-slate-100 dark:divide-white/5 overflow-hidden">
            <div className="px-3.5 py-2.5 flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 flex-shrink-0">
                Paid via
              </span>
              <div className="flex items-center gap-1.5">
                {[
                  { id: 'UPI', label: 'UPI', icon: Send },
                  { id: 'Cash', label: 'Cash', icon: Banknote },
                  { id: 'Credit Card', label: 'Card', icon: CreditCard },
                  { id: 'Net Banking', label: 'Bank', icon: Landmark }
                ].map((mode) => {
                  const Icon = mode.icon;
                  const isSelected = paymentMode === mode.id || (mode.id === 'Credit Card' && paymentMode === 'Debit Card');
                  return (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() => setPaymentMode(mode.id)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border text-[11px] font-semibold transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-[#1D72B8] border-[#1D72B8] text-white shadow-xs'
                          : 'bg-slate-50 dark:bg-white/[0.03] border-slate-200/80 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:border-[#1D72B8]/50'
                      }`}
                    >
                      <Icon size={11} className={isSelected ? 'text-white' : 'text-slate-400'} />
                      <span>{mode.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="px-3.5 py-2.5 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Calendar size={13} className="text-[#1D72B8] dark:text-[#60A5FA]" />
                <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">{t('date', 'When')}</span>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleSetQuickDate(0)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-colors cursor-pointer ${
                    date === todayStr
                      ? 'bg-[#1D72B8] text-white'
                      : 'bg-slate-100 dark:bg-white/[0.06] text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {t('today', 'Today')}
                </button>
                <button
                  type="button"
                  onClick={() => handleSetQuickDate(1)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-colors cursor-pointer ${
                    date === yesterdayStr
                      ? 'bg-[#1D72B8] text-white'
                      : 'bg-slate-100 dark:bg-white/[0.06] text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {t('yesterday', 'Yesterday')}
                </button>
                <input
                  type="date"
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="h-7 px-2 bg-slate-100 dark:bg-[#0B1220] border border-slate-200/80 dark:border-white/10 rounded-full text-[11px] font-semibold text-[#0B1220] dark:text-slate-200 focus:outline-none cursor-pointer"
                />
              </div>
            </div>
          </div>
        </form>

        {/* Clean Action Footer */}
        <div className="px-4 py-3 bg-white/95 dark:bg-[#0B1220]/95 border-t border-slate-200/70 dark:border-white/10 flex items-center gap-2 flex-shrink-0">
          {!editingTransaction && (
            <button
              type="button"
              disabled={saving}
              onClick={(e) => handleSubmit(e, true)}
              className="py-2.5 px-3.5 bg-slate-100 hover:bg-slate-200/80 dark:bg-white/10 dark:hover:bg-white/15 text-[#0B1220] dark:text-white rounded-full font-semibold text-xs transition-all flex items-center justify-center gap-1 cursor-pointer active:scale-[0.98] whitespace-nowrap"
            >
              <Plus size={14} strokeWidth={2.5} />
              <span>{t('addAnother', 'Add Another')}</span>
            </button>
          )}

          <button
            type="submit"
            form="add-expense-form"
            disabled={saving}
            className={`py-2.5 px-5 rounded-full font-bold text-xs text-white shadow-sm transition-all flex items-center justify-center gap-1.5 cursor-pointer active:scale-[0.98] ${
              isRefund
                ? 'bg-emerald-600 hover:bg-emerald-500'
                : 'bg-[#1D72B8] hover:bg-[#165C96]'
            } flex-1`}
          >
            <Check size={15} strokeWidth={2.5} />
            <span>
              {saving
                ? 'Saving...'
                : editingTransaction
                  ? (isRefund ? t('saveIncome', 'Update Income') : t('saveExpense', 'Update Expense'))
                  : hasValidAmt
                    ? `Save ${currency}${parsedAmt.toLocaleString('en-IN')}`
                    : (isRefund ? t('saveIncome', 'Save Income') : t('saveExpense', 'Save Expense'))}
            </span>
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
