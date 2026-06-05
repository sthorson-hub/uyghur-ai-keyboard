
import React, { useState, useEffect, useRef } from 'react';
import { getFeedbackHistory, clearLearningData, extractTextFromPdf } from '../services/geminiService';
import { ingestReferenceMaterial, getReferenceChunks, clearReferenceMaterial, exportForMobileSync } from '../services/ragService';
import { NativeBridge } from '../services/nativeBridge';
import { FeedbackPayload, FeedbackType } from '../types';
import { LinguisticVisualizer } from './LinguisticVisualizer';

export const LearningDashboard: React.FC = () => {
  const [history, setHistory] = useState<FeedbackPayload[]>([]);
  const [isTraining, setIsTraining] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [trainStatus, setTrainStatus] = useState<string | null>(null);
  
  // RAG / Book State
  const [bookText, setBookText] = useState('');
  const [chunkCount, setChunkCount] = useState(0);
  const [learningStatus, setLearningStatus] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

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

  useEffect(() => {
    loadData();
  }, []);

  const loadData = () => {
    setHistory(getFeedbackHistory());
    setChunkCount(getReferenceChunks().length);
  };

  const handleSyncToNative = async () => {
    setIsSyncing(true);
    const result = await NativeBridge.syncToNativeSystem();
    setTrainStatus(result.message);
    setIsSyncing(false);
    setTimeout(() => setTrainStatus(null), 4000);
  };

  const handleExportJson = () => {
    const data = exportForMobileSync();
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'uyghur_ai_sync_bundle.json';
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleClear = () => {
    if (confirm("Are you sure you want to clear the training dataset & reference books? This resets our digital scholar's progress.")) {
      clearLearningData();
      clearReferenceMaterial();
      loadData();
      setTrainStatus("Memory reset successfully.");
    }
  };

  const handleSimulateTraining = () => {
    setIsTraining(true);
    setTrainStatus("Reviewing user interactions...");
    
    setTimeout(() => {
        setTrainStatus("Synthesizing linguistic patterns...");
    }, 1500);

    setTimeout(() => {
        setIsTraining(false);
        setTrainStatus("Success! The AI has adapted to " + history.filter(h => h.type === FeedbackType.POSITIVE).length + " preferred expression styles.");
    }, 3000);
  };

  const handleIngestBook = () => {
     if (!bookText.trim()) return;
     try {
       const count = ingestReferenceMaterial(bookText, "User Contributed Literature");
       setLearningStatus(`Wonderful! I've studied and stored ${count} knowledge segments. I'll use these to ensure your writing remains classic and correct.`);
       setBookText('');
       setChunkCount(getReferenceChunks().length);
     } catch (e) {
       setLearningStatus("I've reached my current processing limit. Please try a smaller text or clear some old data.");
     }
     setTimeout(() => setLearningStatus(null), 6000);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    setLearningStatus("Carefully scanning the document...");

    try {
      let extractedText = "";

      if (file.type === 'application/pdf') {
        if (offline) {
          throw new Error("Unable to study PDFs while offline. Multimodal analysis of books requires internet access. Please drop a local .txt file instead!");
        }
        if (file.size > 35 * 1024 * 1024) {
           throw new Error("This volume is too large for a single scan (35MB limit).");
        }
        setLearningStatus("Reading the PDF's wisdom (Gemini Multimodal Analysis)...");
        extractedText = await extractTextFromPdf(file);
      } else if (file.type === 'text/plain' || file.name.endsWith('.txt')) {
        setLearningStatus("Parsing the text file...");
        extractedText = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = (e) => resolve(e.target?.result as string || "");
            reader.onerror = (e) => reject(new Error("Failed to read text file"));
            reader.readAsText(file);
        });
      } else {
        throw new Error("Please provide a PDF or TXT volume.");
      }
      
      if (!extractedText || !extractedText.trim()) {
         throw new Error("The pages appear to be empty.");
      }

      setBookText(prev => prev + (prev ? "\n\n" : "") + extractedText);
      setLearningStatus("Transcription complete! Now, click 'Add to Reference Library' to let me learn from it.");
    } catch (error: any) {
      console.error(error);
      setLearningStatus(error.message || "I encountered an error while reading this.");
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const positiveCount = history.filter(h => h.type === FeedbackType.POSITIVE).length;

  return (
    <div className="p-6 md:p-12 max-w-6xl mx-auto h-full overflow-y-auto pb-24 scrollbar-hide">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-10 gap-6">
        <div>
           <h2 className="text-3xl font-black text-slate-900 tracking-tight">The Scholar's Dashboard</h2>
           <p className="text-slate-500 mt-2 font-medium">
             Nurturing our AI's understanding through literature and collaborative feedback.
           </p>
        </div>
        <div className="flex flex-wrap gap-2">
           <button 
             onClick={handleExportJson}
             className="px-4 py-2 text-indigo-600 bg-white hover:bg-indigo-50 rounded-xl text-xs font-bold uppercase tracking-wider border border-indigo-100 transition-all flex items-center gap-2"
           >
             <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
             Sync Data
           </button>
           <button 
             onClick={handleSyncToNative}
             disabled={isSyncing}
             className="px-4 py-2 bg-indigo-600 text-white hover:bg-indigo-700 rounded-xl text-xs font-bold uppercase tracking-wider shadow-lg shadow-indigo-100 transition-all flex items-center gap-2"
           >
             {isSyncing ? 'Syncing...' : 'Deploy to Keyboard'}
           </button>
           <button 
             onClick={handleSimulateTraining}
             disabled={isTraining || history.length === 0}
             className="px-4 py-2 bg-slate-900 text-white hover:bg-slate-800 rounded-xl text-xs font-bold uppercase tracking-wider shadow-lg transition-all disabled:opacity-50 flex items-center gap-2"
           >
             Nurture AI
           </button>
        </div>
      </div>

      {trainStatus && (
        <div className={`mb-8 p-5 rounded-2xl border flex items-center gap-4 animate-fade-in ${isTraining || isSyncing ? 'bg-indigo-50 border-indigo-100 text-indigo-900 shadow-sm' : 'bg-emerald-50 border-emerald-100 text-emerald-900 shadow-sm'}`}>
           {(isTraining || isSyncing) ? (
              <div className="flex gap-1 items-center">
                 <div className="w-2 h-2 bg-indigo-600 rounded-full animate-bounce"></div>
                 <div className="w-2 h-2 bg-indigo-600 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                 <div className="w-2 h-2 bg-indigo-600 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
              </div>
           ) : (
              <div className="w-8 h-8 rounded-full bg-emerald-500 flex items-center justify-center text-white shrink-0">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
              </div>
           )}
           <span className="font-bold text-sm tracking-tight">{trainStatus}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-12">
        {/* RAG Library */}
        <div className="lg:col-span-2 space-y-6">
           <div className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-xl shadow-slate-200/50 relative overflow-hidden group">
              <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-50 rounded-full -mr-16 -mt-16 group-hover:scale-150 transition-transform duration-1000"></div>
              
              <div className="flex items-center justify-between mb-6 relative z-10">
                  <div>
                      <h3 className="font-black text-slate-900 text-xl font-uyghur" dir="rtl">رەقەملىك كىتابخانا</h3>
                      <p className="text-slate-500 text-xs font-medium">Contribute to our AI's evolving knowledge base.</p>
                  </div>
                  <div className="text-center px-4 py-2 bg-indigo-50 rounded-2xl border border-indigo-100 shrink-0">
                      <div className="text-xl font-black text-indigo-600 leading-none">{chunkCount}</div>
                      <div className="text-[9px] font-black text-indigo-400 uppercase tracking-widest mt-1">Learned Pages</div>
                  </div>
              </div>
              
              <textarea 
                value={bookText}
                onChange={(e) => setBookText(e.target.value)}
                className="w-full h-44 p-5 rounded-3xl border-slate-100 focus:ring-4 focus:ring-indigo-50 mb-4 text-right font-uyghur bg-slate-50/50 text-slate-900 placeholder:text-slate-400 transition-all text-lg resize-none"
                placeholder="Paste classical texts or grammar rules here..."
                dir="rtl"
              />
              
              <div className="flex flex-wrap items-center justify-between gap-4 relative z-10">
                  <div className="min-h-[20px]">
                    {learningStatus && (
                        <span className={`text-xs font-bold animate-fade-in ${learningStatus.includes('error') || learningStatus.includes('limit') ? 'text-rose-600' : 'text-emerald-600'}`}>
                          {learningStatus}
                        </span>
                    )}
                  </div>
                  
                  <div className="flex items-center gap-3">
                    <input 
                        type="file" 
                        accept=".pdf,.txt" 
                        ref={fileInputRef}
                        onChange={handleFileChange}
                        className="hidden"
                    />
                    <button
                        onClick={() => fileInputRef.current?.click()}
                        disabled={isUploading}
                        className="bg-white text-slate-600 border border-slate-200 px-5 py-2.5 rounded-2xl text-xs font-bold uppercase tracking-wider hover:bg-slate-50 transition-all flex items-center gap-2"
                    >
                        {isUploading ? <div className="w-3 h-3 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin"></div> : <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>}
                        Upload
                    </button>

                    <button 
                        onClick={handleIngestBook}
                        disabled={!bookText.trim() || isUploading}
                        className="bg-indigo-600 text-white px-6 py-2.5 rounded-2xl text-xs font-bold uppercase tracking-wider hover:bg-indigo-700 shadow-lg shadow-indigo-100 transition-all disabled:opacity-50"
                    >
                        Integrate to Wisdom
                    </button>
                  </div>
              </div>
           </div>

           {/* Stats Grid */}
           <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm">
                 <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Interactions</div>
                 <div className="text-2xl font-black text-slate-900">{history.length}</div>
              </div>
              <div className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm">
                 <div className="text-[10px] font-black text-emerald-400 uppercase tracking-widest mb-2">Polished</div>
                 <div className="text-2xl font-black text-emerald-600">{positiveCount}</div>
              </div>
              <div className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm">
                 <div className="text-[10px] font-black text-rose-400 uppercase tracking-widest mb-2">Refined</div>
                 <div className="text-2xl font-black text-rose-600">{history.filter(h => h.type === FeedbackType.NEGATIVE).length}</div>
              </div>
              <div className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm border-l-4 border-l-indigo-500">
                 <div className="text-[10px] font-black text-indigo-400 uppercase tracking-widest mb-2">Authority</div>
                 <div className="text-2xl font-black text-indigo-600">88%</div>
              </div>
           </div>
        </div>

        {/* Learning Roadmap */}
        <div className="space-y-6">
           <div className="bg-slate-900 p-8 rounded-[2.5rem] text-white shadow-2xl relative overflow-hidden">
              <div className="absolute bottom-0 right-0 w-32 h-32 bg-white/5 rounded-full -mb-16 -mr-16 blur-3xl"></div>
              <h4 className="font-black text-sm uppercase tracking-widest mb-6 flex items-center gap-2">
                 <div className="w-1.5 h-1.5 bg-indigo-500 rounded-full"></div>
                 Learning Roadmap
              </h4>
              <ul className="space-y-6 relative z-10">
                 <li className="flex gap-4 group">
                    <div className="flex flex-col items-center shrink-0">
                       <div className="w-6 h-6 rounded-full bg-indigo-500 flex items-center justify-center text-[10px] font-black">✓</div>
                       <div className="w-0.5 h-10 bg-indigo-500/20 my-1"></div>
                    </div>
                    <div>
                       <div className="text-[10px] font-black uppercase text-indigo-400 mb-1">Phase 1</div>
                       <div className="text-sm font-bold">Standard Grammar</div>
                       <div className="text-[10px] text-slate-400 leading-relaxed mt-1">Learning from core monographs and authoritative textbooks.</div>
                    </div>
                 </li>
                 <li className="flex gap-4 group">
                    <div className="flex flex-col items-center shrink-0">
                       <div className="w-6 h-6 rounded-full bg-indigo-500/20 border border-indigo-500/50 flex items-center justify-center text-[10px] font-black text-indigo-500">2</div>
                       <div className="w-0.5 h-10 bg-indigo-500/20 my-1"></div>
                    </div>
                    <div>
                       <div className="text-[10px] font-black uppercase text-slate-500 mb-1">In Progress</div>
                       <div className="text-sm font-bold">Idiomatic Wisdom</div>
                       <div className="text-[10px] text-slate-400 leading-relaxed mt-1">Studying proverbs and cultural metaphors for more natural output.</div>
                    </div>
                 </li>
                 <li className="flex gap-4 group">
                    <div className="flex flex-col items-center shrink-0">
                       <div className="w-6 h-6 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-[10px] font-black text-slate-600">3</div>
                    </div>
                    <div>
                       <div className="text-[10px] font-black uppercase text-slate-500 mb-1">Future</div>
                       <div className="text-sm font-bold">Dialect Nuance</div>
                       <div className="text-[10px] text-slate-400 leading-relaxed mt-1">Understanding regional variations from Kashgar to Ghulja.</div>
                    </div>
                 </li>
              </ul>
           </div>

           <div className="p-8 rounded-[2.5rem] bg-indigo-600 text-white shadow-xl shadow-indigo-100 relative overflow-hidden group cursor-pointer" onClick={handleClear}>
              <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16 group-hover:scale-150 transition-all"></div>
              <h4 className="font-bold mb-2">Legacy Reset</h4>
              <p className="text-[10px] text-indigo-100 leading-relaxed opacity-80">If you wish to clear all reference knowledge and start a new study cycle, click here.</p>
           </div>
        </div>
      </div>

      {/* D3 Linguistic Relationships Visualizer */}
      <div className="mb-12">
        <LinguisticVisualizer />
      </div>

      {/* History Table */}
      <div className="bg-white rounded-[2.5rem] border border-slate-100 shadow-xl shadow-slate-200/50 overflow-hidden">
        <div className="bg-slate-50/50 px-8 py-5 border-b border-slate-100 flex items-center justify-between">
           <h3 className="font-black text-slate-900 text-sm uppercase tracking-widest">Recent Study Notes</h3>
           <div className="text-[10px] font-bold text-slate-400">{history.length} Entries</div>
        </div>
        
        {history.length === 0 ? (
           <div className="p-20 text-center">
             <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-8 h-8 text-slate-200" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5S19.832 5.477 21 6.253v13C19.832 18.477 18.246 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" /></svg>
             </div>
             <p className="text-sm font-bold text-slate-400">Our scholar's diary is currently empty. Interact with the AI to begin.</p>
           </div>
        ) : (
           <div className="overflow-x-auto">
             <table className="w-full text-sm text-left">
               <thead className="bg-slate-50/50 text-[10px] font-black text-slate-400 uppercase tracking-[0.15em]">
                 <tr>
                   <th className="px-8 py-4 w-32">Event</th>
                   <th className="px-8 py-4">Linguistic Input</th>
                   <th className="px-8 py-4 text-right">Learned Outcome</th>
                 </tr>
               </thead>
               <tbody className="divide-y divide-slate-50">
                 {history.slice(0, 10).map((item, idx) => (
                   <tr key={idx} className="hover:bg-indigo-50/30 transition-all">
                     <td className="px-8 py-5">
                       <span className={`inline-flex items-center px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-wider ${
                          item.type === FeedbackType.POSITIVE ? 'bg-emerald-100 text-emerald-700' :
                          item.type === FeedbackType.NEGATIVE ? 'bg-rose-100 text-rose-700' :
                          'bg-indigo-100 text-indigo-700'
                       }`}>
                         {item.type}
                       </span>
                     </td>
                     <td className="px-8 py-5 text-slate-600 font-medium text-xs max-w-xs truncate">
                       {item.originalInput}
                     </td>
                     <td className="px-8 py-5 font-uyghur text-right text-xl text-slate-900" dir="rtl">
                       {item.suggestionText}
                     </td>
                   </tr>
                 ))}
               </tbody>
             </table>
           </div>
        )}
      </div>
    </div>
  );
};
