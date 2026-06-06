import React, { useState } from 'react';
import { WriteScreen } from './components/WriteScreen';
import { GrammarScreen } from './components/GrammarScreen';
import { HistoryScreen } from './components/HistoryScreen';
import { AppTab } from './types';

const PenIcon = ({ active }: { active: boolean }) => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill={active ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 20h9" />
    <path d="M16.5 3.5a2.121 2.121 0 013 3L7 19l-4 1 1-4L16.5 3.5z" />
  </svg>
);

const CheckCircleIcon = ({ active }: { active: boolean }) => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill={active ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M22 11.08V12a10 10 0 11-5.93-9.14" />
    <polyline points="22 4 12 14.01 9 11.01" />
  </svg>
);

const ClockIcon = ({ active }: { active: boolean }) => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill={active ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="10" />
    <polyline points="12 6 12 12 16 14" />
  </svg>
);

const TABS = [
  { id: AppTab.WRITE,   label: 'Write',   Icon: PenIcon },
  { id: AppTab.GRAMMAR, label: 'Grammar', Icon: CheckCircleIcon },
  { id: AppTab.HISTORY, label: 'History', Icon: ClockIcon },
];

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<AppTab>(AppTab.WRITE);

  return (
    <div className="flex flex-col h-screen bg-[#F7F7FA] max-w-lg mx-auto relative overflow-hidden">
      {/* Header */}
      <header className="bg-white border-b border-gray-100 px-5 pt-12 pb-4 shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center shadow-md shadow-indigo-200">
            <span className="text-white font-bold text-lg font-uyghur leading-none">ئۇ</span>
          </div>
          <div>
            <h1 className="text-lg font-bold text-gray-900 leading-none" dir="rtl">ئۇيغۇر AI</h1>
            <p className="text-xs text-gray-400 mt-0.5">Uyghur writing assistant</p>
          </div>
        </div>
      </header>

      {/* Screen content */}
      <main className="flex-1 overflow-hidden relative">
        <div className={`absolute inset-0 transition-opacity duration-200 ${activeTab === AppTab.WRITE ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`}>
          <WriteScreen />
        </div>
        <div className={`absolute inset-0 transition-opacity duration-200 ${activeTab === AppTab.GRAMMAR ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`}>
          <GrammarScreen />
        </div>
        <div className={`absolute inset-0 transition-opacity duration-200 ${activeTab === AppTab.HISTORY ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`}>
          <HistoryScreen />
        </div>
      </main>

      {/* Bottom tab bar */}
      <nav className="bg-white border-t border-gray-100 px-6 pt-3 pb-8 shrink-0 flex justify-around">
        {TABS.map(({ id, label, Icon }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              onClick={() => setActiveTab(id)}
              className="flex flex-col items-center gap-1 min-w-[64px] transition-all active:scale-95"
            >
              <div className={`p-2 rounded-2xl transition-colors ${isActive ? 'text-indigo-600' : 'text-gray-400'}`}>
                <Icon active={isActive} />
              </div>
              <span className={`text-[11px] font-semibold transition-colors ${isActive ? 'text-indigo-600' : 'text-gray-400'}`}>
                {label}
              </span>
            </button>
          );
        })}
      </nav>
    </div>
  );
};

export default App;
