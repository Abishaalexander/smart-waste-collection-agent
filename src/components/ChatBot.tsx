import React, { useState, useRef, useEffect } from "react";
import { Message } from "../types";
import { Send, Bot, User, Trash2, HelpCircle, Loader2 } from "lucide-react";

interface ChatBotProps {
  messages: Message[];
  loading: boolean;
  onSendMessage: (text: string) => void;
  onClearHistory: () => void;
}

export default function ChatBot({ 
  messages, 
  loading, 
  onSendMessage, 
  onClearHistory 
}: ChatBotProps) {
  const [input, setInput] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);

  const presetQuestions = [
    { text: "Which bins need immediate collection?", label: "Immediate Collection" },
    { text: "Show overflow bins.", label: "Overflow Bins" },
    { text: "How many bins are nearly full?", label: "Nearly Full" },
    { text: "Which area has the highest waste level?", label: "Highest Level" },
    { text: "Give today's waste collection summary.", label: "Today's Summary" }
  ];

  // Auto scroll on new messages
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || loading) return;
    onSendMessage(input);
    setInput("");
  };

  const handlePresetClick = (qText: string) => {
    if (loading) return;
    onSendMessage(qText);
  };

  // Safe markdown helper to render basic styling inline
  // (bolding, bullets, lists, icons)
  const renderMessageContent = (text: string) => {
    return text.split("\n").map((line, index) => {
      // Bold syntax helper **text**
      let renderedLine = line;
      const boldRegex = /\*\*(.*?)\*\*/g;
      const parts = [];
      let lastIdx = 0;
      let match;
      
      while ((match = boldRegex.exec(line)) !== null) {
        if (match.index > lastIdx) {
          parts.push(line.substring(lastIdx, match.index));
        }
        parts.push(<strong key={match.index} className="font-bold text-gray-900">{match[1]}</strong>);
        lastIdx = boldRegex.lastIndex;
      }
      if (lastIdx < line.length) {
        parts.push(line.substring(lastIdx));
      }

      const isBullet = line.startsWith("- ") || line.startsWith("* ");
      const isHeader = line.startsWith("### ");

      if (isHeader) {
        return (
          <h5 key={index} className="text-sm font-bold text-emerald-900 mt-3 mb-1">
            {line.replace("### ", "")}
          </h5>
        );
      }

      if (isBullet) {
        return (
          <div key={index} className="flex items-start gap-2 ml-4 my-1.5">
            <span className="h-1.5 w-1.5 bg-emerald-600 rounded-full mt-2 shrink-0" />
            <span className="text-gray-700 text-sm">{parts.length > 0 ? parts : line.replace(/^[-*]\s+/, "")}</span>
          </div>
        );
      }

      return (
        <p key={index} className="text-gray-700 text-sm leading-relaxed my-1">
          {parts.length > 0 ? parts : line}
        </p>
      );
    });
  };

  return (
    <div className="flex flex-col h-[600px] md:h-[650px] bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      {/* Chat header - Sleek Interface style */}
      <div className="bg-white px-5 py-4 flex items-center justify-between border-b border-slate-100">
        <div className="flex items-center gap-2.5">
          <div className="w-6 h-6 bg-emerald-100 text-emerald-700 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0">
            AI
          </div>
          <div>
            <span className="text-xs font-bold uppercase text-slate-500 tracking-wider block">Gemini Assistant</span>
            <span className="text-[9px] text-slate-400 font-mono">Live Telemetry Context</span>
          </div>
        </div>
        
        <button
          onClick={onClearHistory}
          title="Reset conversation log"
          className="text-[10px] text-emerald-600 hover:underline font-bold transition-all cursor-pointer uppercase tracking-wider"
        >
          Clear Chat
        </button>
      </div>

      {/* Messages area */}
      <div 
        ref={scrollRef}
        className="flex-1 overflow-y-auto p-5 bg-slate-50/50 space-y-4 scroll-smooth"
      >
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex items-start gap-2.5 max-w-[85%] ${
              msg.sender === "user" ? "ml-auto flex-row-reverse" : "mr-auto"
            }`}
          >
            {/* Avatar */}
            {msg.sender === "agent" && (
              <div className="w-6 h-6 bg-emerald-100 text-emerald-700 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0">
                AI
              </div>
            )}

            {/* Bubble */}
            <div className={`rounded-2xl p-3.5 border text-xs leading-relaxed ${
              msg.sender === "user" 
                ? "bg-slate-100 text-slate-800 border-slate-200 rounded-tr-none shadow-3xs" 
                : "bg-emerald-50 text-emerald-950 border border-emerald-100 rounded-tl-none shadow-3xs"
            }`}>
              {msg.sender === "user" ? (
                <p className="font-medium">{msg.text}</p>
              ) : (
                <div className="space-y-1">
                  {renderMessageContent(msg.text)}
                </div>
              )}
              <span className={`block text-[8px] mt-1 text-right font-mono font-medium ${
                msg.sender === "user" ? "text-slate-400" : "text-emerald-600/75"
              }`}>
                {msg.timestamp}
              </span>
            </div>
          </div>
        ))}

        {/* Typing loading state */}
        {loading && (
          <div className="flex items-start gap-2.5 max-w-[85%] mr-auto animate-pulse">
            <div className="w-6 h-6 bg-emerald-100 text-emerald-700 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0">
              AI
            </div>
            <div className="rounded-2xl p-3.5 bg-emerald-50/80 border border-emerald-100/50 rounded-tl-none shadow-3xs flex items-center gap-2">
              <Loader2 className="h-3.5 w-3.5 text-emerald-600 animate-spin" />
              <span className="text-[11px] text-emerald-800 font-medium">Gemini is querying sensors...</span>
            </div>
          </div>
        )}
      </div>

      {/* Preset fast questions */}
      <div className="px-5 py-3 bg-white border-t border-slate-100">
        <div className="flex items-center gap-1 text-[10px] text-slate-400 font-bold uppercase tracking-wider mb-2">
          <HelpCircle className="h-3 w-3 text-slate-400" />
          <span>Quick queries:</span>
        </div>
        <div className="flex flex-wrap gap-1.5 max-h-20 overflow-y-auto pb-1">
          {presetQuestions.map((pq, i) => (
            <button
              key={i}
              onClick={() => handlePresetClick(pq.text)}
              disabled={loading}
              className="text-[10px] font-bold px-2.5 py-1.5 bg-slate-50 hover:bg-emerald-50 text-slate-600 hover:text-emerald-700 border border-slate-200 hover:border-emerald-200 rounded-lg transition-all cursor-pointer disabled:opacity-50 uppercase tracking-wider"
            >
              {pq.label}
            </button>
          ))}
        </div>
      </div>

      {/* Input Form */}
      <form onSubmit={handleSubmit} className="p-3 border-t border-slate-100 bg-slate-50 flex gap-2">
        <div className="relative flex-1 flex items-center">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type your question..."
            disabled={loading}
            className="w-full pl-4 pr-12 py-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none bg-white placeholder-slate-400 text-slate-800 disabled:opacity-60"
          />
          <button
            type="submit"
            disabled={!input.trim() || loading}
            className="absolute right-2 bg-emerald-600 hover:bg-emerald-700 text-white p-1.5 rounded-lg disabled:bg-slate-300 disabled:cursor-not-allowed cursor-pointer transition-all shrink-0"
          >
            <Send className="h-3.5 w-3.5" />
          </button>
        </div>
      </form>
    </div>
  );
}
