import React from 'react';
import { getLocalPredictions } from '../services/localPredictionService';

interface VirtualKeyboardProps {
  onKeyPress: (char: string) => void;
  onBackspace: () => void;
  onSpace: () => void;
  onEnter: () => void;
  currentInput?: string;
  onAiTrigger?: () => void;
  onVoiceTrigger?: () => void;
  isRecording?: boolean;
  loading?: boolean;
}

const KEYS = [
  ['ق', 'ۋ', 'ې', 'ر', 'ت', 'ي', 'ۇ', 'ڭ', 'و', 'پ'],
  ['ا', 'س', 'د', 'ف', 'گ', 'ھ', 'ج', 'ك', 'ل'],
  ['ز', 'خ', 'چ', 'ش', 'ب', 'ن', 'م']
];

const SPECIAL_KEYS = ['ئ', 'ە', 'ى', 'غ', 'ژ'];

export const VirtualKeyboard: React.FC<VirtualKeyboardProps> = ({ 
  onKeyPress, 
  onBackspace,
  onSpace,
  onEnter,
  currentInput = "",
  onAiTrigger,
  onVoiceTrigger,
  isRecording = false,
  loading = false
}) => {
  const localPredictions = getLocalPredictions(currentInput);

  return (
    <div className="bg-slate-300 p-2 rounded-2xl select-none shadow-xl border-t-2 border-slate-400/50 backdrop-blur-sm">
      {/* Suggestion Strip */}
      <div className="flex justify-center gap-1 mb-2 h-10 bg-slate-200/50 rounded-xl overflow-hidden px-1 items-center">
         {localPredictions.length === 0 ? (
           <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Scholar's Palette</span>
         ) : (
           localPredictions.map((pred, i) => (
             <button 
               key={i} 
               onClick={() => {
                  const words = currentInput.trimEnd().split(/\s+/);
                  words.pop();
                  onKeyPress(pred + ' ');
               }}
               className="flex-1 h-8 bg-white hover:bg-slate-50 text-indigo-700 font-uyghur text-sm rounded-lg shadow-sm transition-all transform hover:scale-95 active:scale-90"
             >
               {pred}
             </button>
           ))
         )}
      </div>

      <div className="flex flex-col gap-1.5 max-w-2xl mx-auto">
        {/* Special Chars Row */}
        <div className="flex justify-center gap-1.5">
          {SPECIAL_KEYS.map((char) => (
             <button key={char} onClick={() => onKeyPress(char)} className="h-10 w-8 md:w-11 bg-slate-100 hover:bg-white active:bg-slate-400 rounded-lg shadow-sm text-slate-800 font-uyghur text-lg flex items-center justify-center transition-colors">
               {char}
             </button>
          ))}
          
          {/* Voice Input Button */}
          <button 
            onClick={onVoiceTrigger}
            className={`h-10 w-10 flex items-center justify-center rounded-lg shadow-md transition-all active:scale-90 ${
              isRecording 
              ? 'bg-red-500 text-white animate-pulse' 
              : 'bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
            </svg>
          </button>

          {/* AI Sparkle Button in Keyboard */}
          <button 
            onClick={onAiTrigger} 
            disabled={loading || isRecording}
            className="h-10 w-10 bg-indigo-600 text-white rounded-lg shadow-md flex items-center justify-center transition-all hover:bg-indigo-700 active:scale-90 disabled:opacity-50"
          >
            {loading ? (
              <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
            ) : (
              <span className="text-sm">✨</span>
            )}
          </button>
        </div>

        {/* Main Rows */}
        {KEYS.map((row, rowIndex) => (
          <div key={rowIndex} className="flex justify-center gap-1">
            {row.map((char) => (
              <button key={char} onClick={() => onKeyPress(char)} className="h-11 w-8 md:w-12 bg-white hover:bg-slate-50 active:bg-slate-300 rounded-lg shadow-sm text-slate-900 font-uyghur text-xl flex items-center justify-center transition-all">
                {char}
              </button>
            ))}
          </div>
        ))}

        {/* Action Row */}
        <div className="flex justify-center gap-1.5 mt-1">
           <button onClick={onSpace} className="h-11 flex-1 max-w-[240px] bg-white hover:bg-slate-50 active:bg-slate-300 rounded-lg shadow-sm text-slate-500 text-[10px] font-black uppercase tracking-widest flex items-center justify-center">space</button>
           <button onClick={onBackspace} className="h-11 w-14 bg-slate-400/50 hover:bg-slate-400 active:bg-slate-500 rounded-lg shadow-sm text-slate-700 flex items-center justify-center">
             <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2M3 12l6.414 6.414a2 2 0 001.414.586H19a2 2 0 002-2V7a2 2 0 00-2-2H10.828a2 2 0 00-1.414.586L3 12z" /></svg>
           </button>
           <button onClick={onEnter} className="h-11 w-14 bg-emerald-500 hover:bg-emerald-600 active:bg-emerald-700 rounded-lg shadow-sm text-white flex items-center justify-center">
             <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" /></svg>
           </button>
        </div>
      </div>
    </div>
  );
};