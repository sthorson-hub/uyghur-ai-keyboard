
import React, { useState, useEffect } from 'react';
import { ArchitectureView } from './components/ArchitectureView';
import { UyghurEditor } from './components/UyghurEditor';
import { LearningDashboard } from './components/LearningDashboard';
import { AppTab } from './types';
import { NativeBridge } from './services/nativeBridge';

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<AppTab>(AppTab.EDITOR);
  const [isExtension, setIsExtension] = useState(false);

  useEffect(() => {
    // Detect if we are running inside the iOS/Android Keyboard Extension
    setIsExtension(NativeBridge.isExtensionMode());
  }, []);

  const getTabClass = (tab: AppTab) => 
    `px-5 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-all ${
      activeTab === tab
        ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-100'
        : 'text-slate-500 hover:text-slate-900'
    }`;

  // If in Extension Mode, only show the Editor/Keyboard without any navigation
  if (isExtension) {
    return (
      <div className="h-screen bg-slate-200">
        <UyghurEditor />
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen bg-[#FDFDFF]">
      {/* Premium Header */}
      <nav className="bg-white/80 backdrop-blur-md border-b border-slate-100 px-6 py-4 flex items-center justify-between shrink-0 z-50">
        <div className="flex items-center gap-4">
          <div className="w-11 h-11 bg-gradient-to-br from-indigo-600 to-violet-600 rounded-2xl flex items-center justify-center text-white font-black text-2xl shadow-xl shadow-indigo-100 transform rotate-3 font-uyghur">
            ئۇ
          </div>
          <div className="text-left">
            <h1 className="text-xl font-bold text-slate-900 tracking-tight leading-none mb-1 font-uyghur" dir="rtl">
              ئۇيغۇر AI
            </h1>
            <div className="flex items-center gap-2">
               <span className="flex w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
               <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Scholar Edition RC1</p>
            </div>
          </div>
        </div>

        <div className="hidden lg:flex items-center bg-slate-100/50 p-1.5 rounded-2xl border border-slate-100">
          <button onClick={() => setActiveTab(AppTab.EDITOR)} className={getTabClass(AppTab.EDITOR)}>Editor</button>
          <button onClick={() => setActiveTab(AppTab.LEARNING)} className={getTabClass(AppTab.LEARNING)}>Knowledge Base</button>
          <button onClick={() => setActiveTab(AppTab.ARCHITECTURE)} className={getTabClass(AppTab.ARCHITECTURE)}>Deployment</button>
          <button onClick={() => setActiveTab(AppTab.ABOUT)} className={getTabClass(AppTab.ABOUT)}>About MVP</button>
        </div>

        <div className="lg:hidden">
          <select 
            value={activeTab} 
            onChange={(e) => setActiveTab(e.target.value as AppTab)}
            className="bg-slate-100 border-none rounded-xl text-xs font-bold p-2 text-slate-700 focus:ring-2 focus:ring-indigo-500"
          >
            <option value={AppTab.EDITOR}>Editor & Preview</option>
            <option value={AppTab.LEARNING}>Knowledge Base</option>
            <option value={AppTab.ARCHITECTURE}>Deployment Guide</option>
            <option value={AppTab.ABOUT}>About MVP</option>
          </select>
        </div>
      </nav>

      {/* Main Container */}
      <main className="flex-1 overflow-hidden relative">
        <div className={`h-full transition-all duration-500 ease-in-out ${activeTab === AppTab.EDITOR ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0 pointer-events-none absolute'}`}>
           {activeTab === AppTab.EDITOR && <UyghurEditor />}
        </div>
        
        <div className={`h-full transition-all duration-500 ease-in-out ${activeTab === AppTab.LEARNING ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0 pointer-events-none absolute'}`}>
           {activeTab === AppTab.LEARNING && <LearningDashboard />}
        </div>

        <div className={`h-full transition-all duration-500 ease-in-out ${activeTab === AppTab.ARCHITECTURE ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0 pointer-events-none absolute'}`}>
           {activeTab === AppTab.ARCHITECTURE && <ArchitectureView />}
        </div>
        
        <div className={`h-full transition-all duration-500 ease-in-out ${activeTab === AppTab.ABOUT ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0 pointer-events-none absolute'}`}>
           {activeTab === AppTab.ABOUT && (
             <div className="p-8 md:p-16 max-w-5xl mx-auto overflow-y-auto h-full scrollbar-hide pb-32">
                <div className="bg-indigo-600 rounded-[3rem] p-10 md:p-16 text-white mb-12 shadow-2xl shadow-indigo-200 relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -mr-32 -mt-32 blur-3xl"></div>
                    <h2 className="text-4xl md:text-6xl font-black mb-6 leading-tight font-uyghur" dir="rtl">تىل — مىللەتنىڭ روھى، بىز ئۇنى بىرلىكتە كۈچلەندۈرىمىز.</h2>
                    <p className="text-lg md:text-xl text-indigo-100 max-w-3xl font-medium leading-relaxed font-uyghur mb-8" dir="rtl">
                      ئۇيغۇر AI پەقەت بىر كۇنۇپكا تاختىسىلا ئەمەس، ئۇ بىر تىرىك تىل خەزىنىسى. بىز ھازىر كلاسسىك ئەدەبىيات، گرامماتىكا كىتابلىرى ۋە سىزنىڭ كۈندىلىك پاراڭلىرىڭىزدىن ئۆگىنىۋاتىمىز. مەقسىتىمىز تىلىمىزنى رەقەملىك دۇنيادا ئەڭ گۈزەل ۋە توغرا شەكىلدە ياشىتىش.
                    </p>
                    <div className="flex flex-wrap gap-4">
                        <div className="bg-white/10 backdrop-blur-md px-4 py-2 rounded-2xl border border-white/20">
                            <span className="text-[10px] font-black uppercase tracking-widest opacity-60 block">Current Library</span>
                            <span className="text-sm font-bold">12+ Grammar Monographs</span>
                        </div>
                        <div className="bg-white/10 backdrop-blur-md px-4 py-2 rounded-2xl border border-white/20">
                            <span className="text-[10px] font-black uppercase tracking-widest opacity-60 block">Learning Style</span>
                            <span className="text-sm font-bold">Human-in-the-Loop RLHF</span>
                        </div>
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-12">
                   <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm">
                      <h3 className="text-xl font-black text-slate-900 mb-4 font-uyghur" dir="rtl">ئۈزلۈكسىز ئۆگىنىش مۇساپىسى</h3>
                      <p className="text-slate-600 leading-relaxed font-uyghur mb-4" dir="rtl">بىز پەقەت سىستېما تەمىنلىگەن سانلىق مەلۇماتقىلا تايانمايمىز. ھەر قېتىم سىز بىر تەكلىپنى جەزملىگىنىڭىزدە ياكى تۈزەتكىنىڭىزدە، بىزنىڭ سۈنئىي ئىدراكىمىز ئۇيغۇر تىلىنىڭ نازۇك تەرەپلىرىنى تېخىمۇ چوڭقۇر چۈشىنىدۇ.</p>
                      <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                          <p className="text-xs italic text-slate-500">"We don't just process text; we nurture the digital legacy of the Uyghur language through shared human intelligence."</p>
                      </div>
                   </div>
                   <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm">
                      <h3 className="text-xl font-black text-slate-900 mb-4 font-uyghur" dir="rtl">كەلگۈسى پىلانلىرىمىز</h3>
                      <ul className="space-y-4">
                         <li className="flex items-start gap-4 text-sm text-slate-600 font-uyghur" dir="rtl">
                            <div className="w-6 h-6 rounded-lg bg-indigo-100 text-indigo-600 flex items-center justify-center shrink-0 font-sans font-bold text-[10px]">01</div>
                            <p>يۇرتلار ئارا شىۋە پەرقىنى تونۇش ۋە جەزملەشنى كۈچلەندۈرۈش.</p>
                         </li>
                         <li className="flex items-start gap-4 text-sm text-slate-600 font-uyghur" dir="rtl">
                            <div className="w-6 h-6 rounded-lg bg-indigo-100 text-indigo-600 flex items-center justify-center shrink-0 font-sans font-bold text-[10px]">02</div>
                            <p>تېخىمۇ كۆپ تارىخىي كىتابلارنى سىستېمىغا كىرگۈزۈپ، سۆزلۈك خەزىنىسىنى كېڭەيتىش.</p>
                         </li>
                         <li className="flex items-start gap-4 text-sm text-slate-600 font-uyghur" dir="rtl">
                            <div className="w-6 h-6 rounded-lg bg-indigo-100 text-indigo-600 flex items-center justify-center shrink-0 font-sans font-bold text-[10px]">03</div>
                            <p>يەرلىك تەلەپپۇزلارنى ئاۋاز بىلەن تونۇش ئارقىلىق تېخىمۇ تەبىئىي بېسىش تەجرىبىسى يارىتىش.</p>
                         </li>
                      </ul>
                   </div>
                </div>
             </div>
           )}
        </div>
      </main>
    </div>
  );
};

export default App;