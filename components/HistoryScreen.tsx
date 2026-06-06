import React, { useState, useEffect } from 'react';
import { HistoryEntry } from '../types';

const HISTORY_KEY = 'uyghur_ai_history_v1';

const TrashIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="3 6 5 6 21 6" />
    <path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6" />
    <path d="M10 11v6M14 11v6" />
    <path d="M9 6V4a1 1 0 011-1h4a1 1 0 011 1v2" />
  </svg>
);

const CopyIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
    <path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1" />
  </svg>
);

export const HistoryScreen: React.FC = () => {
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [copied, setCopied] = useState<string | null>(null);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(HISTORY_KEY);
      setHistory(stored ? JSON.parse(stored) : []);
    } catch {}
  }, []);

  const deleteEntry = (id: string) => {
    const updated = history.filter(h => h.id !== id);
    setHistory(updated);
    localStorage.setItem(HISTORY_KEY, JSON.stringify(updated));
  };

  const clearAll = () => {
    setHistory([]);
    localStorage.removeItem(HISTORY_KEY);
  };

  const handleCopy = async (text: string, id: string) => {
    await navigator.clipboard.writeText(text);
    setCopied(id);
    setTimeout(() => setCopied(null), 2000);
  };

  const formatDate = (ts: number) => {
    const d = new Date(ts);
    const now = new Date();
    const diffDays = Math.floor((now.getTime() - d.getTime()) / 86400000);
    if (diffDays === 0) return 'Today ' + d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    if (diffDays === 1) return 'Yesterday';
    return d.toLocaleDateString([], { month: 'short', day: 'numeric' });
  };

  return (
    <div className="flex flex-col h-full bg-[#F7F7FA] overflow-y-auto px-4 pt-4 pb-8">
      {history.length > 0 && (
        <div className="flex justify-between items-center mb-4 px-1">
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest">
            {history.length} saved {history.length === 1 ? 'text' : 'texts'}
          </p>
          <button onClick={clearAll} className="text-xs text-red-400 hover:text-red-600 font-medium transition-colors">
            Clear all
          </button>
        </div>
      )}

      {history.length === 0 && (
        <div className="flex flex-col items-center justify-center py-20 opacity-40 select-none">
          <div className="w-16 h-16 rounded-3xl bg-gray-200 flex items-center justify-center mb-4 text-2xl">
            📝
          </div>
          <p className="text-sm text-gray-500 text-center font-medium">
            No saved texts yet.<br />Save from the Write tab.
          </p>
        </div>
      )}

      <div className="space-y-2">
        {history.map((entry) => (
          <div key={entry.id} className="bg-white border border-gray-100 rounded-2xl px-4 py-4 shadow-sm">
            <p dir="rtl" className="text-xl font-uyghur text-gray-900 leading-relaxed text-right mb-2">
              {entry.text}
            </p>
            <div className="flex items-center justify-between pt-2 border-t border-gray-100">
              <span className="text-xs text-gray-400">{formatDate(entry.timestamp)}</span>
              <div className="flex gap-2">
                <button
                  onClick={() => handleCopy(entry.text, entry.id)}
                  className={`p-1.5 rounded-lg transition-all ${
                    copied === entry.id
                      ? 'text-green-500'
                      : 'text-gray-400 hover:text-indigo-600'
                  }`}
                >
                  <CopyIcon />
                </button>
                <button
                  onClick={() => deleteEntry(entry.id)}
                  className="p-1.5 rounded-lg text-gray-400 hover:text-red-500 transition-colors"
                >
                  <TrashIcon />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
