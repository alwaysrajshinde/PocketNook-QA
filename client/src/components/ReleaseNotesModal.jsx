import React from 'react';
import PocketNookLogo from './PocketNookLogo';
import BottomSheet from './common/BottomSheet';
import {
  Sparkles,
  ShieldCheck,
  Zap,
  FileSpreadsheet,
  WifiOff,
  Tag,
  LayoutDashboard,
  Mail
} from 'lucide-react';
import {
  APP_VERSION,
  APP_RELEASE_TIME,
  APP_SHORT_DATE
} from '../constants/version';

export default function ReleaseNotesModal({ isOpen, onClose }) {
  if (!isOpen) return null;

  const highlights = [
    {
      icon: Sparkles,
      title: 'Official Folded Rupee Brand & Greeting',
      description: 'Unified Folded Rupee identity across mobile, web, and QA with a time-adaptive Good Morning/Afternoon/Evening header.',
      tag: 'Design'
    },
    {
      icon: Mail,
      title: 'Gmail Bank & UPI Alert Auto-Sync',
      description: 'Zero-cost, Play-Protect-safe sync that reads bank and UPI alert emails on-device, filters OTPs, and prevents duplicates.',
      tag: 'Auto-Sync'
    },
    {
      icon: Tag,
      title: '1-Click Category Create & Filtering',
      description: 'Create missing categories on the fly while logging an expense, and tap any category to view only its transactions.',
      tag: 'Categories'
    },
    {
      icon: FileSpreadsheet,
      title: 'Google Sheets Live Export & Sync',
      description: '1-click export and update to your personal Google Sheet with formatted transactions and monthly summaries.',
      tag: 'Google Sheets'
    },
    {
      icon: LayoutDashboard,
      title: 'Redesigned Reports & CA-Audited Math',
      description: 'Clean Overview, Categories, Payment Modes, and Yearly analytics with exact refund/transfer accounting and duplicate protection.',
      tag: 'Analytics'
    },
    {
      icon: WifiOff,
      title: 'Offline-First Vault & Per-User Isolation',
      description: 'Works offline with automatic cloud sync and strict per-account isolation for transactions, speed chips, and preferences.',
      tag: 'Reliability'
    }
  ];

  return (
    <BottomSheet
      isOpen={isOpen}
      onClose={onClose}
      title="About PocketNook"
      subtitle={`Updated: ${APP_SHORT_DATE} · ${APP_RELEASE_TIME}`}
      icon={<PocketNookLogo size={22} />}
      maxWidthClass="sm:max-w-lg"
      headerExtra={
        <span className="px-2.5 py-0.5 rounded-full bg-blue-100 dark:bg-blue-900/50 text-[#1D72B8] dark:text-[#60A5FA] text-[10px] font-black tracking-wide shrink-0">
          v{APP_VERSION}
        </span>
      }
      footer={
        <div className="flex items-center justify-between gap-2">
          <a
            href="https://github.com/alwaysrajshinde/PocketNook"
            target="_blank"
            rel="noreferrer"
            className="text-[11px] font-semibold text-[#1D72B8] dark:text-[#60A5FA] hover:underline truncate"
          >
            github.com/alwaysrajshinde/PocketNook
          </a>
          <button
            type="button"
            onClick={onClose}
            className="py-2 px-5 bg-[#1D72B8] hover:bg-[#165C96] text-white rounded-xl text-xs font-bold shadow-sm transition-all cursor-pointer shrink-0"
          >
            Done
          </button>
        </div>
      }
    >
      <div className="space-y-4">

        {/* 3-Pillar Architecture Summary */}
        <div className="dark-matte-card rounded-2xl p-4 text-white space-y-3 flex-shrink-0">
          <div>
            <div className="text-[11px] font-extrabold text-[#93C5FD] uppercase tracking-wider">
              Private Daily Money Companion
            </div>
            <p className="text-xs text-slate-200 leading-relaxed mt-1">
              Log in seconds with Speed Chips, Share to Expense (on-device OCR), Gmail Alert Sync, and Google Sheets export — with zero server tracking.
            </p>
          </div>
          <div className="grid grid-cols-3 gap-2 pt-2 border-t border-white/10">
            <div className="rounded-xl bg-white/[0.06] p-2 text-center">
              <ShieldCheck size={14} className="mx-auto text-emerald-400 mb-1" />
              <div className="text-[10px] font-bold text-white">On-Device</div>
              <div className="text-[9.5px] text-slate-400">Zero ad tracking</div>
            </div>
            <div className="rounded-xl bg-white/[0.06] p-2 text-center">
              <WifiOff size={14} className="mx-auto text-sky-400 mb-1" />
              <div className="text-[10px] font-bold text-white">Offline-First</div>
              <div className="text-[9.5px] text-slate-400">Auto cloud sync</div>
            </div>
            <div className="rounded-xl bg-white/[0.06] p-2 text-center">
              <Zap size={14} className="mx-auto text-amber-400 mb-1" />
              <div className="text-[10px] font-bold text-white">1-Tap Log</div>
              <div className="text-[9.5px] text-slate-400">Chips &amp; Share</div>
            </div>
          </div>
        </div>

        {/* Highlights */}
        <div className="space-y-2.5">
          {highlights.map((h, i) => {
            const Icon = h.icon;
            return (
              <div
                key={i}
                className="p-3 rounded-2xl bg-slate-50 dark:bg-white/5 border border-slate-100 dark:border-white/5 flex items-start gap-3"
              >
                <div className="w-8 h-8 rounded-xl bg-blue-100 dark:bg-blue-950/60 text-[#1D72B8] dark:text-[#60A5FA] flex items-center justify-center flex-shrink-0 mt-0.5">
                  <Icon size={15} />
                </div>
                <div className="flex-1 min-w-0 space-y-0.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                      {h.title}
                    </span>
                    <span className="text-[10px] font-bold text-slate-500 dark:text-slate-300 bg-white dark:bg-white/10 px-2 py-0.5 rounded-md border border-slate-200/80 dark:border-white/10 flex-shrink-0">
                      {h.tag}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                    {h.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </BottomSheet>
  );
}
