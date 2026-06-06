import React, { useState } from 'react';
import { generateUyghurSuggestions } from '../services/geminiService';
import { AiMode, Suggestion } from '../types';

const CheckIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="20 6 9 17 4 12" />
  </svg>
);

const CopyIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
    <path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1" />
  </svg>
);

export const GrammarScreen: React.FC = () => {
  const [input, setInput] = useState('');
  const [results, setResults] = useState<Suggestion[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);

  const handleCheck = async () => {
    if (!input.trim()) return;
    setLoading(true);
    setError(null);
    setResults([]);
    try {
      const suggestions = await generateUyghurSuggestions(input, AiMode.CORRECT);
      setResults(suggestions);
    } catch {
      setError('Could not check grammar. Please check your connection.');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async (text: string, id: string) => {
    await navigator.clipboard.writeText(text);
    setCopied(id);
    setTimeout(() => setCopied(null), 2000);
  };

  return (
    <div className="flex flex-col h-full bg-[#F7F7FA] px-4 pt-4 pb-8 overflow-y-auto">
      {/* Input */}
      <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-4 mb-4">
        <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-2">Your text</p>
        <textarea
          value={input}
          onChange={(e) => { setInput(e.target.value); setResults([]); }}
          placeholder="ئۇيغۇرچە مەتىن كىرگۈزۈڭ…"
          dir="rtl"
          rows={4}
          className="w-full resize-none border-none outline-none bg-transparent text-2xl font-uyghur text-right text-gray-900 placeholder-gray-300 leading-relaxed"
        />
        <button
          onClick={handleCheck}
          disabled={loading || !input.trim()}
          className="mt-3 w-full py-3 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white font-semibold rounded-2xl transition-all active:scale-[0.98] shadow-sm shadow-indigo-200 flex items-center justify-center gap-2"
        >
          {loading ? (
            <>
              <div className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
              Checking…
            </>
          ) : (
            <>
              <CheckIcon />
              Check Grammar
            </>
          )}
        </button>
      </div>

      {/* Error */}
      {error && (
        <div className="bg-red-50 border border-red-100 rounded-2xl px-4 py-3 text-sm text-red-500 mb-4">
          {error}
        </div>
      )}

      {/* Results */}
      {results.length > 0 && (
        <>
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-2 px-1">
            Corrected versions
          </p>
          <div className="space-y-2">
            {results.map((r) => (
              <div
                key={r.id}
                className="bg-white border border-gray-100 rounded-2xl px-4 py-4 shadow-sm"
              >
                <div className="flex items-start justify-between gap-3">
                  <button
                    onClick={() => handleCopy(r.text, r.id)}
                    className={`p-2 rounded-xl transition-all shrink-0 mt-0.5 ${
                      copied === r.id
                        ? 'bg-green-100 text-green-600'
                        : 'bg-gray-100 text-gray-400 hover:bg-indigo-100 hover:text-indigo-600'
                    }`}
                  >
                    {copied === r.id ? <CheckIcon /> : <CopyIcon />}
                  </button>
                  <p dir="rtl" className="text-xl font-uyghur text-gray-900 leading-relaxed text-right flex-1">
                    {r.text}
                  </p>
                </div>
                {r.explanation && (
                  <p className="text-xs text-gray-400 mt-2.5 pt-2.5 border-t border-gray-100">
                    {r.explanation}
                  </p>
                )}
              </div>
            ))}
          </div>
        </>
      )}

      {/* Empty state */}
      {!loading && results.length === 0 && !error && (
        <div className="flex flex-col items-center justify-center py-16 opacity-40 select-none">
          <div className="w-16 h-16 rounded-3xl bg-green-100 flex items-center justify-center mb-4 text-2xl">
            ✓
          </div>
          <p className="text-sm text-gray-500 text-center font-medium">
            Paste your Uyghur text above<br />and tap Check Grammar
          </p>
        </div>
      )}
    </div>
  );
};
