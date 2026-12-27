import React from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import useKeyboardHeight from '../../hooks/useKeyboardHeight';

/**
 * Unified PocketNook Centered Modal Shell
 * - Opens centered on all screen sizes with smooth scale-in & backdrop fade animations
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
      className={`fixed inset-0 ${zIndexClass} flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-fade-in`}
      style={{ paddingBottom: keyboardHeight > 0 ? `${keyboardHeight + 16}px` : undefined }}
    >
      <div className="fixed inset-0" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={typeof title === 'string' ? title : 'Dialog'}
        className={`relative z-10 w-full max-w-md ${maxWidthClass} bg-[#F4F7FB] dark:bg-[#0B1220] rounded-3xl shadow-[0_20px_60px_rgba(11,18,32,0.32)] border border-white/80 dark:border-white/10 overflow-hidden max-h-[84dvh] flex flex-col animate-scale-in`}
        style={{ overscrollBehavior: 'contain' }}
      >
        {(title || onClose) && (
          <div className="px-5 py-3.5 bg-white/95 dark:bg-[#111B2E]/95 backdrop-blur-md border-b border-slate-200/60 dark:border-white/10 shrink-0">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                {icon && (
                  <div className="w-9 h-9 rounded-2xl bg-[#1D72B8]/12 dark:bg-[#1D72B8]/20 text-[#1D72B8] dark:text-[#60A5FA] flex items-center justify-center shrink-0 transition-transform duration-300">
                    {icon}
                  </div>
                )}
                <div className="min-w-0">
                  {title && (
                    <h3 className="text-[15px] sm:text-base font-extrabold text-[#0B1220] dark:text-white tracking-tight truncate">
                      {title}
                    </h3>
                  )}
                  {subtitle && (
                    <p className="text-[11.5px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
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
                    aria-label="Close"
                    className="w-9 h-9 rounded-full bg-slate-100/90 hover:bg-slate-200 dark:bg-white/10 dark:hover:bg-white/15 flex items-center justify-center text-slate-600 dark:text-slate-300 transition-all cursor-pointer shrink-0 active:scale-90"
                  >
                    <X size={16} strokeWidth={2.2} />
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        <div className="flex-1 overflow-y-auto px-4 sm:px-5 py-4 animate-tab-content">
          {children}
        </div>

        {footer && (
          <div className="px-4 sm:px-5 py-3 bg-white/95 dark:bg-[#111B2E]/95 border-t border-slate-200/60 dark:border-white/10 shrink-0">
            {footer}
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}
