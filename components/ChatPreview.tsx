
import React from 'react';
import { ChatMessage, SimulatedApp } from '../types';

interface ChatPreviewProps {
  messages: ChatMessage[];
  currentInput: string;
  onSend: () => void;
  onInputChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  appMode: SimulatedApp;
  onAiGenerate?: () => void;
  loading?: boolean;
}

export const ChatPreview: React.FC<ChatPreviewProps> = ({ 
  messages, 
  currentInput, 
  onSend, 
  onInputChange,
  appMode,
  onAiGenerate,
  loading = false
}) => {
  const messagesEndRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // App-specific Styles
  const getStyles = () => {
    switch (appMode) {
      case SimulatedApp.WHATSAPP:
        return {
          container: "bg-[#E5DDD5]", // WhatsApp default wallpaper color
          header: "bg-[#075E54] text-white",
          userBubble: "bg-[#DCF8C6] text-slate-900 rounded-tr-none shadow-sm",
          otherBubble: "bg-white text-slate-900 rounded-tl-none shadow-sm",
          sendButton: "bg-[#075E54] text-white",
          appName: "WhatsApp"
        };
      case SimulatedApp.WECHAT:
        return {
          container: "bg-[#EDEDED]",
          header: "bg-[#F5F5F5] text-slate-900 border-b border-slate-300",
          userBubble: "bg-[#95EC69] text-slate-900 rounded border border-[#8AD962]",
          otherBubble: "bg-white text-slate-900 rounded border border-slate-200",
          sendButton: "bg-[#2BA245] text-white",
          appName: "WeChat 微信"
        };
      case SimulatedApp.MESSENGER:
        return {
          container: "bg-white",
          header: "bg-white text-slate-900 border-b border-slate-100",
          userBubble: "bg-blue-500 text-white rounded-2xl",
          otherBubble: "bg-slate-200 text-slate-900 rounded-2xl",
          sendButton: "text-blue-500",
          appName: "Messenger"
        };
      case SimulatedApp.IMESSAGE:
      default:
        return {
          container: "bg-white",
          header: "bg-white/80 backdrop-blur-md text-slate-900 border-b border-slate-200",
          userBubble: "bg-blue-500 text-white rounded-2xl rounded-tr-none",
          otherBubble: "bg-slate-200 text-slate-900 rounded-2xl rounded-tl-none",
          sendButton: "bg-blue-500 text-white",
          appName: "iMessage"
        };
    }
  };

  const styles = getStyles();

  return (
    <div className={`flex flex-col h-[600px] w-full max-w-[380px] mx-auto rounded-[3rem] border-[8px] border-slate-800 overflow-hidden shadow-2xl relative`}>
      {/* Notch */}
      <div className="absolute top-0 left-1/2 transform -translate-x-1/2 w-1/3 h-6 bg-slate-800 rounded-b-xl z-20"></div>

      {/* Header */}
      <div className={`p-4 pt-10 flex items-center justify-between z-10 relative ${styles.header}`}>
        <div className="flex items-center gap-2">
           <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
           <div className="w-8 h-8 bg-slate-300 rounded-full overflow-hidden">
             <div className="w-full h-full bg-indigo-200 flex items-center justify-center text-xs font-bold text-indigo-700">DK</div>
           </div>
           <div className="flex flex-col">
             <span className="font-semibold text-sm leading-none">{styles.appName}</span>
             <span className="text-[10px] opacity-70">Online</span>
           </div>
        </div>
        <div className="flex gap-3">
          <svg className="w-5 h-5 opacity-70" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" /></svg>
        </div>
      </div>

      {/* Messages Area */}
      <div className={`flex-1 p-4 overflow-y-auto space-y-3 ${styles.container}`}>
        <div className="text-center text-[10px] text-slate-400 my-2 font-medium bg-slate-100/50 inline-block px-2 rounded-full mx-auto w-fit">Today 9:41 AM</div>
        
        {/* Pre-canned received message */}
        <div className="flex justify-start w-full">
           <div className={`py-2 px-3 max-w-[85%] text-sm font-uyghur ${styles.otherBubble}`} dir="rtl">
             ياخشىمۇسىز؟ بۈگۈن كەچتە نېمە قىلىسىز؟
             <div className="text-[9px] mt-1 text-left opacity-50 font-sans">9:41 AM</div>
           </div>
        </div>

        {messages.map((msg) => (
          <div key={msg.id} className={`flex ${msg.isUser ? 'justify-end' : 'justify-start'} w-full`}>
            <div 
              className={`py-2 px-3 max-w-[85%] text-sm font-uyghur ${
                msg.isUser ? styles.userBubble : styles.otherBubble
              }`}
              dir="rtl"
            >
              {msg.text}
              <div className="text-[9px] mt-1 text-right opacity-50 font-sans">
                {msg.timestamp}
              </div>
            </div>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className="p-3 bg-white border-t border-slate-200">
        <div className="flex items-end gap-2">
          <div className="flex-1 bg-slate-100 rounded-2xl px-3 py-2 border border-slate-200 min-h-[40px] flex items-center">
             <input
              type="text"
              value={currentInput}
              onChange={onInputChange}
              placeholder="Type in Uyghur..."
              className="w-full bg-transparent outline-none text-sm font-uyghur text-right placeholder:text-left placeholder:font-sans"
              dir={currentInput ? "rtl" : "ltr"}
              onKeyDown={(e) => e.key === 'Enter' && onSend()}
            />
          </div>
          <button 
            onClick={onSend}
            disabled={!currentInput.trim()}
            className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors shrink-0 ${
               !currentInput.trim() ? 'bg-slate-200 text-slate-400' : styles.sendButton
            }`}
          >
            <svg className="w-5 h-5 transform rotate-90 ml-0.5" fill="currentColor" viewBox="0 0 20 20"><path d="M10.894 2.553a1 1 0 00-1.788 0l-7 14a1 1 0 001.169 1.409l5-1.429A1 1 0 009 15.571V11a1 1 0 112 0v4.571a1 1 0 00.725.962l5 1.428a1 1 0 001.17-1.408l-7-14z" /></svg>
          </button>
        </div>
        
        {/* Keyboard Area Simulator */}
        <div className="mt-2 h-[180px] bg-slate-100 rounded-xl border border-slate-200 flex flex-col items-center justify-center relative overflow-hidden group">
           <div className="absolute inset-0 bg-gradient-to-b from-white to-slate-100 opacity-50"></div>
           
           {/* Generate Button in Simulation */}
           <button 
              onClick={onAiGenerate}
              disabled={loading || !currentInput.trim()}
              className="z-20 mb-3 bg-indigo-600 text-white px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest shadow-lg shadow-indigo-100 flex items-center gap-2 hover:bg-indigo-700 transition-all active:scale-95 disabled:opacity-30"
           >
              {loading ? (
                <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              ) : (
                <span className="animate-pulse">✨ AI Suggestions</span>
              )}
           </button>

           <div className="text-center z-10 opacity-40">
              <p className="text-[9px] font-bold text-slate-500 uppercase tracking-[0.2em] mb-1">Native Keyboard Service</p>
              <div className="flex gap-1 justify-center mt-1">
                 <div className="w-6 h-6 bg-slate-300 rounded shadow-sm"></div>
                 <div className="w-6 h-6 bg-slate-300 rounded shadow-sm"></div>
                 <div className="w-16 h-6 bg-slate-300 rounded shadow-sm"></div>
                 <div className="w-6 h-6 bg-slate-300 rounded shadow-sm"></div>
              </div>
           </div>
        </div>
      </div>
    </div>
  );
};
