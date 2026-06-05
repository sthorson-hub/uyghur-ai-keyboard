
import React, { useState, useEffect, useRef } from 'react';
import { generateUyghurSuggestions, transcribeAudio, submitFeedback } from '../services/geminiService';
import { getLocalPredictions } from '../services/localPredictionService';
import { Suggestion, AiMode, ChatMessage, FeedbackType, SimulatedApp } from '../types';
import { ChatPreview } from './ChatPreview';
import { VirtualKeyboard } from './VirtualKeyboard';

// Helper to convert Blob to Base64
function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const dataUrl = reader.result as string;
      const base64 = dataUrl.split(',')[1];
      resolve(base64);
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

export const UyghurEditor: React.FC = () => {
  const [offline, setOffline] = useState(() => typeof navigator !== 'undefined' ? !navigator.onLine : false);

  useEffect(() => {
    const handleOnline = () => setOffline(false);
    const handleOffline = () => setOffline(true);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const [input, setInput] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('uyghur_editor_draft_input') || '';
    }
    return '';
  });
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [quickPredictions, setQuickPredictions] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [mode, setMode] = useState<AiMode>(() => {
    if (typeof window !== 'undefined') {
      return (localStorage.getItem('uyghur_editor_ai_mode') as AiMode) || AiMode.COMPLETE;
    }
    return AiMode.COMPLETE;
  });
  const [error, setError] = useState<string | null>(null);
  const [showKeyboard, setShowKeyboard] = useState(false);
  
  // Track expanded explanations
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());
  
  // Feedback notification
  const [feedbackStatus, setFeedbackStatus] = useState<string | null>(null);

  // Voice input state
  const [isRecording, setIsRecording] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  
  // Chat state
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('uyghur_editor_chat_messages');
      return stored ? JSON.parse(stored) : [];
    }
    return [];
  });
  const [chatInput, setChatInput] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('uyghur_editor_draft_chat_input') || '';
    }
    return '';
  });
  const [appMode, setAppMode] = useState<SimulatedApp>(SimulatedApp.IMESSAGE);

  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Auto-Save hooks for Offline Resilience
  useEffect(() => {
    localStorage.setItem('uyghur_editor_draft_input', input);
  }, [input]);

  useEffect(() => {
    localStorage.setItem('uyghur_editor_draft_chat_input', chatInput);
  }, [chatInput]);

  useEffect(() => {
    localStorage.setItem('uyghur_editor_chat_messages', JSON.stringify(messages));
  }, [messages]);

  useEffect(() => {
    localStorage.setItem('uyghur_editor_ai_mode', mode);
  }, [mode]);
  
  // Ref to track latest input to avoid stale closures in transcription callbacks
  const latestInputRef = useRef('');
  useEffect(() => {
    latestInputRef.current = input || chatInput;
  }, [input, chatInput]);

  // Effect: Handle Cloud AI Debounce for Auto-complete
  useEffect(() => {
    const timer = setTimeout(() => {
      if (input.trim().length > 3 && mode === AiMode.COMPLETE && suggestions.length === 0) {
        handleGenerate();
      }
    }, 2000);
    return () => clearTimeout(timer);
  }, [input, mode]);

  // Effect: Handle Local Predictions (Zero Latency)
  useEffect(() => {
    if (mode === AiMode.COMPLETE) {
      const preds = getLocalPredictions(input);
      setQuickPredictions(preds);
    } else {
      setQuickPredictions([]);
    }
  }, [input, mode]);

  useEffect(() => {
    if (feedbackStatus) {
      const timer = setTimeout(() => setFeedbackStatus(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [feedbackStatus]);

  const handleGenerate = async () => {
    const targetInput = input || chatInput;
    if (!targetInput.trim()) return;
    
    setLoading(true);
    setError(null);
    setExpandedIds(new Set());
    try {
      const results = await generateUyghurSuggestions(targetInput, mode);
      setSuggestions(results);
    } catch (err) {
      setError("Failed to fetch suggestions. Check API Key.");
    } finally {
      setLoading(false);
    }
  };

  const applySuggestion = (suggestion: Suggestion) => {
    const isAppend = mode === AiMode.COMPLETE;
    if (isAppend) {
       setInput(prev => prev + " " + suggestion.text);
       setChatInput(prev => prev + " " + suggestion.text);
    } else {
       setInput(suggestion.text);
       setChatInput(suggestion.text);
    }
    handleFeedback(suggestion, FeedbackType.USED);
  };

  const handleFeedback = async (suggestion: Suggestion, type: FeedbackType, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setFeedbackStatus(type === FeedbackType.NEGATIVE ? "Adjusting grammar model..." : "Added to training dataset.");
    try {
      await submitFeedback({
        suggestionId: suggestion.id,
        suggestionText: suggestion.text,
        originalInput: input || chatInput,
        type: type,
        timestamp: Date.now()
      });
      if (type === FeedbackType.NEGATIVE) {
        setSuggestions(prev => prev.filter(s => s.id !== suggestion.id));
      }
    } catch (err) {
      console.error("Failed to send feedback", err);
    }
  };

  const handleCopy = async (text: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(text);
      setFeedbackStatus("Copied to clipboard!");
    } catch (err) {
      console.error("Failed to copy text: ", err);
      setFeedbackStatus("Failed to copy text.");
    }
  };

  const toggleExplanation = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setExpandedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleSendChat = () => {
    const textToSend = chatInput || input;
    if (!textToSend.trim()) return;
    const newMsg: ChatMessage = {
      id: Date.now().toString(),
      text: textToSend,
      isUser: true,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };
    setMessages([...messages, newMsg]);
    setChatInput('');
    setInput('');
    setSuggestions([]);
  };

  const toggleRecording = async () => {
    if (offline) {
      setError("Voice transcribing is unavailable offline. Please check your internet connection.");
      return;
    }
    if (isRecording) {
      mediaRecorderRef.current?.stop();
      setIsRecording(false);
      return;
    }
    try {
      setError(null);
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];
      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) audioChunksRef.current.push(event.data);
      };
      mediaRecorder.onstop = async () => {
        stream.getTracks().forEach(track => track.stop());
        const mimeType = mediaRecorder.mimeType || 'audio/webm';
        const audioBlob = new Blob(audioChunksRef.current, { type: mimeType });
        if (audioBlob.size === 0) return;
        setLoading(true);
        try {
          const base64Audio = await blobToBase64(audioBlob);
          const targetLang = mode === AiMode.TRANSLATE ? 'en' : 'ug';
          // Use latestInputRef.current to provide the most current context to the AI transcription
          const transcript = await transcribeAudio(base64Audio, mimeType, latestInputRef.current, targetLang);
          if (transcript && !transcript.startsWith('[')) {
            setInput(prev => prev + (prev ? ' ' : '') + transcript);
            setChatInput(prev => prev + (prev ? ' ' : '') + transcript);
          } else if (transcript.startsWith('[')) {
            setError(transcript);
          }
        } catch (err) {
          setError("Transcription failed.");
        } finally {
          setLoading(false);
        }
      };
      mediaRecorder.start();
      setIsRecording(true);
    } catch (err) {
      setError("Microphone access denied.");
    }
  };

  // Keyboard Handlers
  const handleKeyPress = (char: string) => {
    setInput(prev => prev + char);
    setChatInput(prev => prev + char);
  };
  const handleBackspace = () => {
    setInput(prev => prev.slice(0, -1));
    setChatInput(prev => prev.slice(0, -1));
  };
  const handleSpace = () => {
    setInput(prev => prev + ' ');
    setChatInput(prev => prev + ' ');
  };

  return (
    <div className="flex flex-col lg:flex-row gap-6 h-full p-4 md:p-6 lg:p-8 relative">
      {/* Feedback Toast */}
      {feedbackStatus && (
        <div className="fixed top-24 left-1/2 transform -translate-x-1/2 bg-slate-900 text-white px-6 py-3 rounded-full shadow-2xl text-sm z-[100] animate-bounce-short border border-slate-700">
          {feedbackStatus}
        </div>
      )}

      {/* LEFT: Editor & Controls */}
      <div className="flex-1 flex flex-col gap-4 overflow-hidden">
        <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-200">
           <div className="flex flex-wrap items-center justify-between mb-4">
             <div className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-xl">
                <button onClick={() => setMode(AiMode.COMPLETE)} className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${mode === AiMode.COMPLETE ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}>Autocomplete</button>
                <button onClick={() => setMode(AiMode.CORRECT)} className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${mode === AiMode.CORRECT ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}>Grammar</button>
                <button onClick={() => setMode(AiMode.TRANSLATE)} className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${mode === AiMode.TRANSLATE ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}>Translate</button>
             </div>
             <button 
                onClick={() => setShowKeyboard(!showKeyboard)}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-bold border transition-all ${showKeyboard ? 'bg-indigo-50 border-indigo-200 text-indigo-600' : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300'}`}
             >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" /></svg>
                {showKeyboard ? 'Hide Keyboard' : 'Show Keyboard'}
             </button>
           </div>
           
           <div className="relative">
             <textarea 
                ref={textareaRef}
                value={input}
                onChange={(e) => {
                  setInput(e.target.value);
                  setChatInput(e.target.value);
                }}
                placeholder={mode === AiMode.TRANSLATE ? "Enter English text..." : "ئۇيغۇرچە يېزىڭ (Type here)..."}
                className={`w-full h-40 p-5 rounded-2xl border-none ring-1 ring-slate-200 focus:ring-2 focus:ring-indigo-500 transition-all resize-none text-xl bg-slate-50/50 text-slate-900 placeholder:text-slate-400 ${mode === AiMode.TRANSLATE ? 'text-left font-sans' : 'text-right font-uyghur'}`}
                dir={mode === AiMode.TRANSLATE ? 'ltr' : 'rtl'}
             />
             
             {isRecording && (
               <div className="absolute inset-x-4 bottom-16 flex items-center justify-center pointer-events-none">
                  <div className="bg-white/90 backdrop-blur-md px-5 py-2.5 rounded-full border border-red-100 shadow-xl flex items-center gap-3 animate-pulse">
                     <div className="flex gap-1 h-4 items-center">
                        {[1, 2, 3, 4, 5, 6].map(i => (
                          <div key={i} className="w-1 bg-red-500 rounded-full animate-voice-bar" style={{ height: `${20 + Math.random() * 80}%`, animationDelay: `${i * 0.1}s` }} />
                        ))}
                     </div>
                     <span className="text-[10px] font-black text-red-600 uppercase tracking-widest">Recording...</span>
                  </div>
               </div>
             )}

             <div className="absolute bottom-4 left-4 flex items-center gap-2">
                <button 
                  onClick={handleGenerate} 
                  disabled={loading || !(input.trim() || chatInput.trim())} 
                  className="bg-indigo-600 text-white px-5 py-2 rounded-xl text-xs font-bold hover:bg-indigo-700 disabled:opacity-50 shadow-lg shadow-indigo-200 transition-all active:scale-95 flex items-center gap-2"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
                  {loading ? 'Thinking...' : 'Generate AI Suggestions'}
                </button>
                <button onClick={toggleRecording} disabled={loading && !isRecording} className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all ${isRecording ? 'bg-red-500 text-white shadow-lg shadow-red-200' : 'bg-slate-100 text-slate-600 border border-slate-200 hover:bg-slate-200'}`}>
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" /></svg>
                  {isRecording ? 'Stop' : 'Voice'}
                </button>
             </div>
             <div className="absolute bottom-4 right-4 flex items-center gap-2">
                {(input.trim() || chatInput.trim() || messages.length > 0) && (
                   <button 
                     onClick={() => {
                       if (confirm("Clear current text draft and chat history?")) {
                         setInput('');
                         setChatInput('');
                         setMessages([]);
                         setSuggestions([]);
                         setError(null);
                       }
                     }}
                     className="px-3 py-1.5 bg-slate-100/80 hover:bg-slate-200 text-slate-500 rounded-xl text-[10px] font-black uppercase tracking-wider border border-slate-200 transition-all flex items-center gap-1.5 shadow-sm active:scale-95"
                     title="Clear draft and reset chat"
                   >
                     <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                     Clear Draft
                   </button>
                )}
             </div>
           </div>
        </div>

        {/* Keyboard and Suggestions Area */}
        {offline && (
          <div className="bg-amber-50 border border-amber-200 px-4 py-3 rounded-2xl flex items-start gap-4 animate-fade-in text-slate-700 shadow-sm shrink-0">
            <span className="text-lg">⚠️</span>
            <div>
              <h4 className="text-xs font-black text-amber-800 uppercase tracking-wider">Offline Sync Active</h4>
              <p className="text-[10px] text-slate-600 leading-normal mt-0.5">
                No internet connection detected. Auto-suggest will use offline reference books (Knowledge Base chunks) and zero-latency local dictionary predictions.
              </p>
            </div>
          </div>
        )}
        <div className="flex-1 flex flex-col gap-4 overflow-hidden">
           {showKeyboard ? (
              <div className="animate-fade-in-up">
                 <VirtualKeyboard 
                    onKeyPress={handleKeyPress} 
                    onBackspace={handleBackspace} 
                    onSpace={handleSpace} 
                    onEnter={handleGenerate}
                    currentInput={input || chatInput}
                    onAiTrigger={handleGenerate}
                    onVoiceTrigger={toggleRecording}
                    isRecording={isRecording}
                    loading={loading}
                 />
              </div>
           ) : (
             <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 overflow-y-auto h-full">
                <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-4">Linguistic Insights</h3>
                {error && <div className="p-4 bg-red-50 text-red-600 rounded-xl text-xs border border-red-100 mb-4">{error}</div>}
                <div className="space-y-3">
                  {suggestions.length === 0 && !loading && (
                    <div className="text-center py-10 opacity-30 select-none">
                       <svg className="w-12 h-12 mx-auto mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
                       <p className="text-sm font-medium">Click 'Generate' to see scholar-refined suggestions</p>
                    </div>
                  )}
                  {loading && (
                    <div className="flex flex-col gap-3">
                       {[1, 2, 3].map(i => (
                         <div key={i} className="h-16 bg-slate-50 rounded-2xl animate-pulse"></div>
                       ))}
                    </div>
                  )}
                  {suggestions.map((sug) => (
                    <div key={sug.id} className="group relative p-4 rounded-2xl border border-slate-100 hover:border-indigo-200 hover:bg-indigo-50/30 transition-all cursor-pointer shadow-sm" onClick={() => applySuggestion(sug)}>
                      <div className="flex items-start justify-between gap-4">
                         <button onClick={(e) => toggleExplanation(sug.id, e)} className={`p-1.5 rounded-lg transition-colors shrink-0 ${expandedIds.has(sug.id) ? 'bg-indigo-100 text-indigo-600' : 'text-slate-300 hover:text-indigo-600'}`}>
                           <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                         </button>
                         <div className="text-xl text-slate-800 font-uyghur text-right flex-1 leading-relaxed" dir="rtl">{sug.text}</div>
                         <div className="flex flex-col gap-2 opacity-0 group-hover:opacity-100 transition-opacity pl-3 border-l border-slate-100 shrink-0">
                            <button onClick={(e) => handleCopy(sug.text, e)} className="p-2 bg-white hover:bg-slate-50 rounded-xl border border-slate-100 hover:border-slate-200 text-slate-400 hover:text-indigo-600 shadow-sm transition-all transform hover:scale-110 active:scale-95" title="Copy to clipboard">
                               <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3m2 4H10m0 0l3-3m-3 3l3 3" /></svg>
                            </button>
                            <button onClick={(e) => handleFeedback(sug, FeedbackType.POSITIVE, e)} className="p-2 bg-white hover:bg-green-50 rounded-xl border border-slate-100 hover:border-green-200 text-slate-400 hover:text-green-600 shadow-sm transition-all transform hover:scale-110 active:scale-95"><svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 10h4.764a2 2 0 011.789 2.894l-3.5 7A2 2 0 0115.263 21h-4.017c-.163 0-.326-.02-.485-.06L7 20m7-10V5a2 2 0 00-2-2h-.095c-.5 0-.905.405-.905.905 0 .714-.211 1.412-.608 2.006L7 11v9m7-10h-2M7 20H5a2 2 0 01-2-2v-6a2 2 0 012-2h2.5" /></svg></button>
                            <button onClick={(e) => handleFeedback(sug, FeedbackType.NEGATIVE, e)} className="p-2 bg-white hover:bg-red-50 rounded-xl border border-slate-100 hover:border-red-200 text-slate-400 hover:text-red-600 shadow-sm transition-all transform hover:scale-110 active:scale-95"><svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 14H5.236a2 2 0 01-1.789-2.894l3.5-7A2 2 0 018.736 3h4.018a2 2 0 01.485.06l3.76.94m-7 10v5a2 2 0 002 2h.095c.5 0 .905-.405.905-.905 0-.714.211-1.412.608-2.006L17 13V4m-7 10h2m5-10h2a2 2 0 012 2v6a2 2 0 01-2 2h-2.5" /></svg></button>
                         </div>
                      </div>
                      <div className={`grid transition-all duration-300 ease-in-out ${expandedIds.has(sug.id) ? 'grid-rows-[1fr] opacity-100 mt-4 pt-4 border-t border-slate-100' : 'grid-rows-[0fr] opacity-0'}`}><div className="overflow-hidden"><div className="text-xs text-slate-600 bg-slate-50 p-3 rounded-xl border border-slate-100 italic">{sug.explanation || "No specific context available."}</div></div></div>
                    </div>
                  ))}
                </div>
             </div>
           )}
        </div>
      </div>

      {/* RIGHT: Chat Simulation */}
      <div className="w-full lg:w-[380px] flex flex-col shrink-0">
         <div className="mb-4 bg-white p-3 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Native OS Simulator</span>
            <select value={appMode} onChange={(e) => setAppMode(e.target.value as SimulatedApp)} className="text-xs font-bold border-none rounded-lg py-1 pl-2 text-indigo-600 bg-indigo-50/50 outline-none">
               <option value={SimulatedApp.IMESSAGE}>iMessage</option>
               <option value={SimulatedApp.WHATSAPP}>WhatsApp</option>
               <option value={SimulatedApp.WECHAT}>WeChat</option>
               <option value={SimulatedApp.MESSENGER}>Messenger</option>
            </select>
         </div>
         <div className="flex-1 flex items-start justify-center">
           <ChatPreview 
             messages={messages} 
             currentInput={chatInput} 
             onSend={handleSendChat} 
             onInputChange={(e) => {
               setChatInput(e.target.value);
               setInput(e.target.value);
             }} 
             appMode={appMode} 
             onAiGenerate={handleGenerate}
             loading={loading}
           />
         </div>
      </div>
    </div>
  );
};
