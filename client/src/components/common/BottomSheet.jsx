import React from 'react';
import { createPortal } from 'react-dom';
import { ArrowLeft, X } from 'lucide-react';
import useKeyboardHeight from '../../hooks/useKeyboardHeight';

/**
 * Unified PocketNook Sub-Page / Modal Shell
 * - Mobile (< sm): Standard full-screen sub-page with top Back navigation bar
 * - Desktop (sm+): Centered modal card
 */
export default function BottomSheet({
  isOpen,
  onClose,
  title,
  subtitle = null,
  icon = null,
  headerExtra = null,
  children,
  footer = null,
  maxWidthClass = 'sm:max-w-md',
  zIndexClass = 'z-[10040]'
}) {
  const keyboardHeight = useKeyboardHeight(isOpen);

  if (!isOpen || typeof document === 'undefined') return null;

  return createPortal(
    <div
      className={`fixed inset-0 ${zIndexClass} flex items-stretch sm:items-center justify-center sm:p-4 bg-slate-950/60 animate-fade-in`}
      style={{ paddingBottom: keyboardHeight > 0 ? `${keyboardHeight}px` : undefined }}
    >
      <div className="fixed inset-0 hidden sm:block" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={typeof title === 'string' ? title : 'Dialog'}
        className={`relative z-10 w-full h-full sm:h-auto ${maxWidthClass} bg-[#F4F7FB] dark:bg-[#070B14] sm:soft-blue-atmosphere rounded-none sm:rounded-3xl sm:shadow-2xl sm:border sm:border-white/60 sm:dark:border-white/10 overflow-hidden sm:max-h-[88dvh] flex flex-col`}
        style={{ overscrollBehavior: 'contain' }}
      >
        {(title || onClose) && (
          <div className="pt-safe bg-white/95 dark:bg-[#0B1220]/95 sm:bg-transparent border-b border-slate-200/70 dark:border-white/10 shrink-0">
            <div className="flex items-center justify-between gap-2 px-4 py-3">
              <div className="flex items-center gap-2.5 min-w-0">
                {onClose && (
                  <button
                    type="button"
                    onClick={onClose}
                    aria-label="Back"
                    className="sm:hidden w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 dark:bg-white/10 dark:hover:bg-white/15 flex items-center justify-center text-[#0B1220] dark:text-white transition-colors cursor-pointer shrink-0"
                  >
                    <ArrowLeft size={17} />
                  </button>
                )}
                {icon && (
                  <div className="w-8 h-8 rounded-xl bg-[#1D72B8]/12 text-[#1D72B8] dark:text-[#93C5FD] flex items-center justify-center shrink-0">
                    {icon}
                  </div>
                )}
                <div className="min-w-0">
                  {title && (
                    <h3 className="text-sm sm:text-base font-extrabold text-[#0B1220] dark:text-white truncate">
                      {title}
                    </h3>
                  )}
                  {subtitle && (
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {subtitle}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {headerExtra}
                {onClose && (
                  <button
                    type="button"
                    onClick={onClose}
                    aria-label="Close dialog"
                    className="hidden sm:flex w-8 h-8 rounded-full bg-white/80 hover:bg-white dark:bg-white/10 dark:hover:bg-white/15 items-center justify-center text-slate-600 dark:text-slate-300 transition-colors cursor-pointer shrink-0"
                  >
                    <X size={15} />
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        <div className="flex-1 overflow-y-auto px-4 py-4 pb-safe">
          {children}
        </div>

        {footer && (
          <div className="px-4 py-3 pb-safe bg-white/95 dark:bg-[#0B1220]/95 border-t border-slate-200/70 dark:border-white/10 shrink-0">
            {footer}
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}
