import React, { useState } from 'react';

const CodeSnippet = ({ title, code }: { title: string; code: string }) => (
  <div className="mb-6">
    <div className="flex justify-between items-center mb-2">
      <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{title}</span>
      <button 
        onClick={() => navigator.clipboard.writeText(code)}
        className="text-[10px] text-indigo-600 font-bold hover:underline"
      >
        COPY SNIPPET
      </button>
    </div>
    <pre className="bg-slate-900 p-4 rounded-xl text-emerald-400 font-mono text-[10px] overflow-x-auto border border-slate-800">
      {code}
    </pre>
  </div>
);

export const ArchitectureView: React.FC = () => {
  const [platform, setPlatform] = useState<'ios' | 'android'>('ios');
  const [activeView, setActiveView] = useState<'build' | 'test'>('build');
  const [buildStep, setBuildStep] = useState(0);

  const startBuild = () => {
    setBuildStep(1);
    const intervals = [800, 2000, 3500];
    intervals.forEach((t, i) => {
      setTimeout(() => setBuildStep(i + 2), t);
    });
  };

  return (
    <div className="p-4 md:p-12 max-w-6xl mx-auto h-full overflow-y-auto pb-32 scrollbar-hide">
      <div className="mb-10 flex flex-col md:flex-row justify-between items-end gap-6">
        <div className="text-left">
          <div className="inline-block px-3 py-1 bg-indigo-100 text-indigo-700 rounded-full text-[10px] font-black uppercase tracking-widest mb-4">
            Production Deployment Center
          </div>
          <h2 className="text-3xl font-black text-slate-900 tracking-tight">Deployment & Testing</h2>
        </div>
        
        <div className="flex flex-col gap-4 items-end">
          <div className="flex bg-slate-100 p-1 rounded-2xl border border-slate-200">
            <button 
              onClick={() => setActiveView('build')}
              className={`px-6 py-2 rounded-xl text-xs font-bold transition-all ${activeView === 'build' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500'}`}
            >
              Build Pipeline
            </button>
            <button 
              onClick={() => setActiveView('test')}
              className={`px-6 py-2 rounded-xl text-xs font-bold transition-all ${activeView === 'test' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500'}`}
            >
              Test Environment
            </button>
          </div>

          <div className="flex bg-slate-200 p-1 rounded-2xl">
            <button 
              onClick={() => setPlatform('ios')}
              className={`px-6 py-2 rounded-xl text-xs font-bold transition-all ${platform === 'ios' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500'}`}
            >
              Apple iOS
            </button>
            <button 
              onClick={() => setPlatform('android')}
              className={`px-6 py-2 rounded-xl text-xs font-bold transition-all ${platform === 'android' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500'}`}
            >
              Google Android
            </button>
          </div>
        </div>
      </div>

      {activeView === 'build' ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6">
            {/* Step 1: Terminal */}
            <div className="bg-slate-900 rounded-3xl overflow-hidden shadow-2xl border border-slate-800">
               <div className="bg-slate-800/50 px-5 py-3 flex items-center justify-between border-b border-slate-800">
                  <div className="flex gap-2">
                    <div className="w-3 h-3 rounded-full bg-[#FF5F56]"></div>
                    <div className="w-3 h-3 rounded-full bg-[#FFBD2E]"></div>
                    <div className="w-3 h-3 rounded-full bg-[#27C93F]"></div>
                  </div>
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Local Machine — Terminal</span>
                  <button 
                    onClick={startBuild}
                    disabled={buildStep > 0}
                    className="bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-700 text-white text-[10px] font-bold px-3 py-1 rounded-md"
                  >
                    {buildStep === 0 ? 'START BUILD' : 'BUILDING...'}
                  </button>
               </div>
               <div className="p-8 font-mono text-[11px] min-h-[180px]">
                  {buildStep >= 1 && <div className="text-blue-400 mb-1">$ npx cap build {platform} --prod</div>}
                  {buildStep >= 2 && <div className="text-slate-400 mb-1">[info] Bundling React assets into native public folder...</div>}
                  {buildStep >= 3 && <div className="text-emerald-400 mb-1">[success] Assets ready. Open {platform === 'ios' ? 'Xcode' : 'Android Studio'} to finalize extension.</div>}
                  {buildStep === 0 && <div className="text-slate-600 italic">// Waiting for build trigger...</div>}
               </div>
            </div>

            {/* Step 2: Native Config Snippets */}
            <div className="bg-white p-8 rounded-[2.5rem] border border-slate-200 shadow-sm">
              <h3 className="font-black text-slate-900 mb-6 flex items-center gap-3">
                 <span className="w-6 h-6 rounded-full bg-indigo-600 text-white flex items-center justify-center text-[10px]">2</span>
                 Native Configuration Snippets
              </h3>
              
              {platform === 'ios' ? (
                <>
                  <CodeSnippet 
                    title="Keyboard Target Info.plist (Requests Open Access)"
                    code={`<key>NSExtension</key>\n<dict>\n  <key>NSExtensionAttributes</key>\n  <dict>\n    <key>RequestsOpenAccess</key>\n    <true/>\n    <key>PrimaryLanguage</key>\n    <string>ug-AR</string>\n  </dict>\n  <key>NSExtensionPointIdentifier</key>\n  <string>com.apple.keyboard-service</string>\n</dict>`}
                  />
                  <CodeSnippet 
                    title="App Group Entitlement (Shared Knowledge Base)"
                    code={`<key>com.apple.security.application-groups</key>\n<array>\n  <string>group.com.uyghur.ai</string>\n</array>`}
                  />
                </>
              ) : (
                <>
                  <CodeSnippet 
                    title="AndroidManifest.xml (IME Service)"
                    code={`<service android:name=".UyghurIME"\n  android:permission="android.permission.BIND_INPUT_METHOD">\n  <intent-filter>\n    <action android:name="android.view.InputMethod" />\n  </intent-filter>\n  <meta-data android:name="android.view.im" android:resource="@xml/method" />\n</service>`}
                  />
                </>
              )}
            </div>
          </div>

          {/* Deployment Steps Sidebar */}
          <div className="space-y-6">
            <div className="bg-indigo-600 p-8 rounded-[2.5rem] text-white shadow-xl shadow-indigo-100">
               <h4 className="font-black text-xs uppercase tracking-widest mb-6 opacity-60">Distribution Rules</h4>
               <ul className="space-y-4">
                  <li className="flex gap-3">
                     <div className="w-5 h-5 bg-white/20 rounded-full flex items-center justify-center shrink-0 text-[10px] font-bold">1</div>
                     <p className="text-xs font-medium">Log in to {platform === 'ios' ? 'App Store Connect' : 'Play Console'}</p>
                  </li>
                  <li className="flex gap-3">
                     <div className="w-5 h-5 bg-white/20 rounded-full flex items-center justify-center shrink-0 text-[10px] font-bold">2</div>
                     <p className="text-xs font-medium">Go to Availability & Pricing</p>
                  </li>
                  <li className="flex gap-3">
                     <div className="w-5 h-5 bg-white/20 rounded-full flex items-center justify-center shrink-0 text-[10px] font-bold text-red-300">!</div>
                     <p className="text-xs font-bold text-red-100">Deselect "China" from the distribution list.</p>
                  </li>
               </ul>
            </div>

            <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
               <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">Gemini API Security</h4>
               <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 text-[10px] text-slate-500 leading-relaxed italic">
                 "Your API key is injected via environment variables. For production native extensions, ensure you use 'RequestsOpenAccess' on iOS to allow the extension to reach the Google Cloud endpoints."
               </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="bg-white p-10 rounded-[3rem] border border-slate-200 shadow-sm">
            <div className="flex items-center gap-4 mb-8">
              <div className="w-12 h-12 bg-emerald-100 text-emerald-600 rounded-2xl flex items-center justify-center">
                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="14" height="20" x="5" y="2" rx="2" ry="2"/><path d="M12 18h.01"/></svg>
              </div>
              <div>
                <h3 className="text-xl font-black text-slate-900">Instant PWA Testing</h3>
                <p className="text-xs text-slate-500 font-bold uppercase tracking-widest">No App Store Required</p>
              </div>
            </div>
            
            <p className="text-slate-600 mb-8 leading-relaxed">
              The fastest way to test the Uyghur AI interface on a real device is to use the Progressive Web App (PWA) mode. This allows you to "install" the app directly from your browser.
            </p>

            <div className="space-y-4 mb-8">
              <div className="flex items-center gap-4 p-4 bg-slate-50 rounded-2xl border border-slate-100">
                <div className="w-8 h-8 bg-white rounded-xl flex items-center justify-center text-xs font-bold shadow-sm">1</div>
                <p className="text-sm text-slate-700 font-medium">Open Safari (iOS) or Chrome (Android)</p>
              </div>
              <div className="flex items-center gap-4 p-4 bg-slate-50 rounded-2xl border border-slate-100">
                <div className="w-8 h-8 bg-white rounded-xl flex items-center justify-center text-xs font-bold shadow-sm">2</div>
                <p className="text-sm text-slate-700 font-medium">Navigate to the <b>App URL</b> provided in AI Studio</p>
              </div>
              <div className="flex items-center gap-4 p-4 bg-slate-50 rounded-2xl border border-slate-100">
                <div className="w-8 h-8 bg-white rounded-xl flex items-center justify-center text-xs font-bold shadow-sm">3</div>
                <p className="text-sm text-slate-700 font-medium">Tap <b>"Add to Home Screen"</b> in the share menu</p>
              </div>
            </div>

            <div className="p-6 bg-indigo-50 rounded-3xl border border-indigo-100 flex items-center justify-between">
               <div className="text-indigo-600 font-bold text-sm">Scan to Open App</div>
               <div className="w-20 h-20 bg-white p-2 rounded-xl shadow-sm flex items-center justify-center">
                  {/* Simulated QR Code */}
                  <div className="grid grid-cols-4 gap-1 w-full h-full opacity-20">
                    {[...Array(16)].map((_, i) => <div key={i} className="bg-indigo-600 rounded-sm"></div>)}
                  </div>
               </div>
            </div>
          </div>

          <div className="bg-slate-900 p-10 rounded-[3rem] text-white shadow-2xl">
            <div className="flex items-center gap-4 mb-8">
              <div className="w-12 h-12 bg-indigo-500/20 text-indigo-400 rounded-2xl flex items-center justify-center border border-indigo-500/30">
                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="3" y2="15"/></svg>
              </div>
              <div>
                <h3 className="text-xl font-black">Native Beta Testing</h3>
                <p className="text-xs text-indigo-400 font-bold uppercase tracking-widest">Firebase App Distribution</p>
              </div>
            </div>

            <p className="text-slate-400 mb-8 leading-relaxed">
              To test the actual <b>Keyboard Extension</b>, you must distribute a native build. We recommend Firebase App Distribution for this stage.
            </p>

            <div className="space-y-6">
              <div className="relative pl-8 border-l border-slate-800">
                <div className="absolute left-[-5px] top-0 w-2 h-2 rounded-full bg-indigo-500"></div>
                <h4 className="text-sm font-bold mb-1">Export Project</h4>
                <p className="text-xs text-slate-500">Use the "Export to ZIP" menu in AI Studio and open on your local machine.</p>
              </div>
              <div className="relative pl-8 border-l border-slate-800">
                <div className="absolute left-[-5px] top-0 w-2 h-2 rounded-full bg-indigo-500"></div>
                <h4 className="text-sm font-bold mb-1">Build Native Binaries</h4>
                <p className="text-xs text-slate-500">Run <code className="bg-slate-800 px-1 rounded text-indigo-300">npx cap sync</code> then build the IPA (iOS) or APK (Android).</p>
              </div>
              <div className="relative pl-8 border-l border-slate-800">
                <div className="absolute left-[-5px] top-0 w-2 h-2 rounded-full bg-indigo-500"></div>
                <h4 className="text-sm font-bold mb-1">Upload to Firebase</h4>
                <p className="text-xs text-slate-500">Upload your build to the Firebase Console under "App Distribution".</p>
              </div>
              <div className="relative pl-8 border-l border-slate-800">
                <div className="absolute left-[-5px] top-0 w-2 h-2 rounded-full bg-indigo-500"></div>
                <h4 className="text-sm font-bold mb-1">Invite Testers</h4>
                <p className="text-xs text-slate-500">Testers will receive an email with instructions to install the <b>App Tester</b> app.</p>
              </div>
            </div>

            <div className="mt-10 p-4 bg-indigo-600/20 rounded-2xl border border-indigo-500/30 text-[10px] text-indigo-300 leading-relaxed">
              <b>PRO TIP:</b> Use <b>TestFlight</b> for iOS if you want to test the Keyboard Extension's performance in high-memory apps like Instagram or WhatsApp.
            </div>
          </div>
        </div>
      )}
    </div>
  );
};