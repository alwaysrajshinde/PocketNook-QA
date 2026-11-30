import React from 'react';
import { Home, ReceiptText, Plus, BarChart2, MoreHorizontal } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

export default function Navbar({ activeTab, onTabChange, onOpenAddExpense }) {
  const { t } = useLanguage();

  const leftTabs = [
    { id: 'home', label: t('home', 'Home'), icon: Home },
    { id: 'transactions', label: t('transactions', 'Transactions'), icon: ReceiptText }
  ];

  const rightTabs = [
    { id: 'reports', label: t('reports', 'Analytics'), icon: BarChart2 },
    { id: 'settings', label: t('more', 'More'), icon: MoreHorizontal }
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-[#111B2E]/95 backdrop-blur-md border-t border-slate-200/80 dark:border-white/10 max-w-lg mx-auto shadow-[0_-4px_20px_-4px_rgba(15,23,42,0.06)] lg:hidden transition-colors pb-safe">
      <div className="flex items-center justify-between py-2 px-3 relative">
        {/* Left Tabs */}
        <div className="flex items-center justify-around flex-1">
          {leftTabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => onTabChange(tab.id)}
                className={`flex flex-col items-center justify-center flex-1 py-1 transition-colors group min-h-[46px] cursor-pointer ${
                  isActive
                    ? 'text-blue-600 dark:text-blue-400'
                    : 'text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300'
                }`}
              >
                <div className="relative p-1 rounded-xl transition-transform">
                  <Icon size={20} strokeWidth={isActive ? 2.4 : 1.8} />
                </div>
                <span className={`text-[10px] sm:text-[11px] mt-0.5 tracking-tight truncate max-w-full px-0.5 ${
                  isActive ? 'font-bold text-blue-600 dark:text-blue-400' : 'font-medium text-slate-500 dark:text-slate-400'
                }`}>
                  {tab.label}
                </span>
              </button>
            );
          })}
        </div>

        {/* Center Elevated Deep Navy Floating Add Button (FAB) */}
        <div className="flex-shrink-0 px-1 sm:px-2 -mt-6">
          <button
            type="button"
            onClick={onOpenAddExpense}
            aria-label="Quick Add Expense"
            className="w-13 h-13 rounded-full bg-[#132242] hover:bg-[#1E3A8A] dark:bg-blue-600 dark:hover:bg-blue-500 text-white flex items-center justify-center shadow-lg shadow-slate-900/25 ring-4 ring-white dark:ring-[#111B2E] active:scale-90 transition-all cursor-pointer"
          >
            <Plus size={24} strokeWidth={2.5} />
          </button>
        </div>

        {/* Right Tabs */}
        <div className="flex items-center justify-around flex-1">
          {rightTabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => onTabChange(tab.id)}
                className={`flex flex-col items-center justify-center flex-1 py-1 transition-colors group min-h-[46px] cursor-pointer ${
                  isActive
                    ? 'text-blue-600 dark:text-blue-400'
                    : 'text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300'
                }`}
              >
                <div className="relative p-1 rounded-xl transition-transform">
                  <Icon size={20} strokeWidth={isActive ? 2.4 : 1.8} />
                </div>
                <span className={`text-[10px] sm:text-[11px] mt-0.5 tracking-tight truncate max-w-full px-0.5 ${
                  isActive ? 'font-bold text-blue-600 dark:text-blue-400' : 'font-medium text-slate-500 dark:text-slate-400'
                }`}>
                  {tab.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
