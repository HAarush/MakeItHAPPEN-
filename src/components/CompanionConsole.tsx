import React from 'react';
import { Send } from 'lucide-react';
import { VoiceMessage } from '../types';

interface CompanionConsoleProps {
  voiceMessages: VoiceMessage[];
  isVoiceLoading: boolean;
  speechFeedback: string;
  isListening: boolean;
  toggleListening: () => void;
  voiceInput: string;
  setVoiceInput: (input: string) => void;
  sendChatMessage: (msg: string) => void;
}

export const CompanionConsole: React.FC<CompanionConsoleProps> = ({
  voiceMessages,
  isVoiceLoading,
  speechFeedback,
  isListening,
  toggleListening,
  voiceInput,
  setVoiceInput,
  sendChatMessage,
}) => {
  return (
    <div className="max-w-4xl mx-auto w-full space-y-6">
      {/* Voice Chat Panel rendered as a dedicated conversational desktop workspace */}
      <div className="bg-black/40 border border-white/5 rounded-3xl p-6 flex flex-col gap-4 min-h-[500px] shadow-2xl">
        <div className="flex justify-between items-center border-b border-white/5 pb-3">
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-400 uppercase tracking-widest font-semibold">AI Assistant Chat</span>
          </div>
          <span className="text-[10px] font-mono text-slate-500">AI Assistant Session</span>
        </div>

        {/* Message display - now much larger for full height workspace */}
        <div className="flex-1 space-y-3 max-h-[360px] overflow-y-auto pr-1">
          {voiceMessages.map((msg) => (
            <div key={msg.id} className={`flex gap-2 text-xs ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[85%] rounded-2xl px-4 py-2.5 leading-relaxed ${
                msg.sender === 'user'
                  ? 'bg-amber-500 text-black rounded-tr-sm font-medium'
                  : 'bg-white/5 border border-white/10 text-slate-200 rounded-tl-sm'
              }`}>
                <p>{msg.text}</p>
                <span className={`block text-[8px] font-mono mt-1 ${msg.sender === 'user' ? 'text-black/60' : 'text-slate-500'}`}>
                  {msg.timestamp}
                </span>
              </div>
            </div>
          ))}
          {isVoiceLoading && (
            <div className="text-xs text-slate-500 italic pl-2 flex items-center gap-1.5 animate-pulse">
              <div className="w-1.5 h-1.5 bg-amber-400 rounded-full animate-bounce"></div>
              Assistant is typing...
            </div>
          )}
        </div>

        {/* Input action group */}
        <div className="flex gap-2.5 mt-auto pt-3 border-t border-white/5">
          <input
            type="text"
            placeholder="Type your request: 'Schedule homework tomorrow at 4pm' or 'mark task completed'"
            value={voiceInput}
            onChange={(e) => setVoiceInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && sendChatMessage(voiceInput)}
            className="flex-1 bg-black/60 border border-white/5 rounded-xl px-4 py-3 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-amber-500/40"
          />
          <button
            onClick={() => sendChatMessage(voiceInput)}
            disabled={!voiceInput.trim()}
            className="p-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-semibold flex items-center justify-center disabled:opacity-40 transition-colors cursor-pointer"
          >
            <Send className="w-4.5 h-4.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
