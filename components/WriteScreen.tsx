import React, { useState, useEffect, useRef } from 'react';
import { generateUyghurSuggestions, submitFeedback } from '../services/geminiService';
import { Suggestion, AiMode, FeedbackType, HistoryEntry } from '../types';

const HISTORY_KEY = 'uyghur_ai_history_v1';

function saveToHistory(text: string) {
  if (!text.trim()) return;
  try {
    const stored = localStorage.getItem(HISTORY_KEY);
    const history: HistoryEntry[] = stored ? JSON.parse(stored) : [];
    const entry: HistoryEntry = { id: Date.now().toString(), text: text.trim(), timestamp: Date.now() };
    const updated = [entry, ...history].slice(0, 50);
    localStorage.setItem(HISTORY_KEY, JSON.stringify(updated));
  } catch {}
}

const SparkIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M13 10V3L4 14h7v7l9-11h-7z" />
  </svg>
);

const MicIcon = ({ active }: { active: boolean }) => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill={active ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 1a3 3 0 00-3 3v8a3 3 0 006 0V4a3 3 0 00-3-3z" />
    <path d="M19 10v2a7 7 0 01-14 0v-2" />
    <line x1="12" y1="19" x2="12" y2="23" />
    <line x1="8" y1="23" x2="16" y2="23" />
  </svg>
);

export const WriteScreen: React.FC = () => {
  const [input, setInput] = useState('');
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [mode, setMode] = useState<AiMode>(AiMode.COMPLETE);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2500);
  };

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = textareaRef.current.scrollHeight + 'px';
    }
  }, [input]);

  // Debounced auto-suggest
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (input.trim().length < 3) {
      setSuggestions([]);
      return;
    }
    debounceRef.current = setTimeout(() => {
      fetchSuggestions(input);
    }, 1200);
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
  }, [input, mode]);

  const fetchSuggestions = async (text: string) => {
    setLoading(true);
    setError(null);
    try {
      const results = await generateUyghurSuggestions(text, mode);
      setSuggestions(results);
    } catch {
      setError('Could not load suggestions. Check your connection.');
    } finally {
      setLoading(false);
    }
  };

  const applySuggestion = (sug: Suggestion) => {
    const newText = mode === AiMode.COMPLETE ? input + ' ' + sug.text : sug.text;
    setInput(newText);
    setSuggestions([]);
    submitFeedback({ suggestionId: sug.id, suggestionText: sug.text, originalInput: input, type: FeedbackType.USED, timestamp: Date.now() });
    textareaRef.current?.focus();
  };

  const handleSave = () => {
    if (!input.trim()) return;
    saveToHistory(input);
    showToast('Saved!');
  };

  const handleClear = () => {
    setInput('');
    setSuggestions([]);
    setError(null);
  };

  const isTranslate = mode === AiMode.TRANSLATE;

  return (
    <div className="flex flex-col h-full bg-[#F7F7FA]">
      {/* Toast */}
      {toast && (
        <div className="fixed top-6 left-1/2 -translate-x-1/2 z-50 bg-gray-900 text-white text-sm px-5 py-2.5 rounded-full shadow-xl animate-fade-in">
          {toast}
        </div>
      )}

      <div className="flex-1 overflow-y-auto px-4 pt-4 pb-40">
        {/* Mode pills */}
        <div className="flex gap-2 mb-4">
          {([AiMode.COMPLETE, AiMode.TRANSLATE] as AiMode[]).map((m) => (
            <button
              key={m}
              onClick={() => { setMode(m); setSuggestions([]); }}
              className={`px-4 py-1.5 rounded-full text-sm font-semibold transition-all ${
                mode === m
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'bg-white text-gray-500 border border-gray-200'
              }`}
            >
              {m === AiMode.COMPLETE ? 'Autocomplete' : 'Translate'}
            </button>
          ))}
        </div>

        {/* Input card */}
        <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-4 mb-4">
          <textarea
            ref={textareaRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={isTranslate ? 'Enter English text to translate…' : 'ئۇيغۇرچە يېزىڭ…'}
            dir={isTranslate ? 'ltr' : 'rtl'}
            rows={3}
            className={`w-full resize-none border-none outline-none bg-transparent text-gray-900 placeholder-gray-300 leading-relaxed ${
              isTranslate ? 'text-base font-sans text-left' : 'text-2xl font-uyghur text-right'
            }`}
            style={{ minHeight: 80 }}
          />
          {input.length > 0 && (
            <div className="flex justify-between items-center mt-3 pt-3 border-t border-gray-100">
              <button onClick={handleClear} className="text-xs text-gray-400 hover:text-gray-600 transition-colors">
                Clear
              </button>
              <button onClick={handleSave} className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 transition-colors">
                Save to History
              </button>
            </div>
          )}
        </div>

        {/* Suggestions */}
        {(loading || suggestions.length > 0 || error) && (
          <div className="mb-4">
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-2 px-1">
              {mode === AiMode.COMPLETE ? 'Suggestions' : 'Translations'}
            </p>

            {error && (
              <div className="bg-red-50 border border-red-100 rounded-2xl px-4 py-3 text-sm text-red-500">
                {error}
              </div>
            )}

            {loading && (
              <div className="space-y-2">
                {[1, 2, 3].map(i => (
                  <div key={i} className="h-14 bg-white rounded-2xl border border-gray-100 animate-pulse" />
                ))}
              </div>
            )}

            {!loading && suggestions.map((sug) => (
              <button
                key={sug.id}
                onClick={() => applySuggestion(sug)}
                className="w-full text-right mb-2 bg-white border border-gray-100 rounded-2xl px-4 py-3.5 shadow-sm hover:border-indigo-300 hover:bg-indigo-50/40 active:scale-[0.98] transition-all group"
              >
                <p dir="rtl" className="text-xl font-uyghur text-gray-900 leading-relaxed mb-1">
                  {sug.text}
                </p>
                {sug.explanation && (
                  <p className="text-xs text-gray-400 text-left group-hover:text-indigo-400 transition-colors line-clamp-1">
                    {sug.explanation}
                  </p>
                )}
              </button>
            ))}
          </div>
        )}

        {/* Empty state */}
        {!loading && suggestions.length === 0 && !error && input.trim().length < 3 && (
          <div className="flex flex-col items-center justify-center py-16 opacity-40 select-none">
            <div className="w-16 h-16 rounded-3xl bg-indigo-100 flex items-center justify-center mb-4">
              <SparkIcon />
            </div>
            <p className="text-sm text-gray-500 text-center font-medium">
              Start typing in Uyghur<br />and AI suggestions will appear
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
