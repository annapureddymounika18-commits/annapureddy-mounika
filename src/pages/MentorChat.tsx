import React, { useState, useRef, useEffect } from "react";
import { 
  MessageCircle, Send, Sparkles, User, 
  Brain, Bot, Loader2, ArrowLeft, 
  MessageSquare, Trash2, GraduationCap, ChevronRight
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { Card } from "../components/Card";
import ReactMarkdown from "react-markdown";
import { fetchWithRetry } from "../lib/api";

interface Message {
  id: string;
  type: "user" | "ai";
  text: string;
  timestamp: Date;
}

export default function MentorChat() {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "1",
      type: "ai",
      text: "Hello! I'm your mouNova AI Mentor. I specialize in technical subjects like DBMS, Machine Learning, and Network Analysis. How can I help you study today?",
      timestamp: new Date()
    }
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, loading]);

  const handleSend = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!input.trim() || loading) return;

    const userMsg: Message = {
      id: Date.now().toString(),
      type: "user",
      text: input,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMsg]);
    const currentInput = input;
    setInput("");
    setLoading(true);

    try {
      const res = await fetchWithRetry("/api/ai/mentor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          message: currentInput,
          context: messages.slice(-5) 
        }),
      }, 3, 5000);
      
      if (res.ok && res.headers.get("content-type")?.includes("application/json")) {
        const data = await res.json();
        const aiMsg: Message = {
          id: (Date.now() + 1).toString(),
          type: "ai",
          text: data.reply,
          timestamp: new Date()
        };
        setMessages(prev => [...prev, aiMsg]);
      } else {
        const aiMsg: Message = {
          id: (Date.now() + 1).toString(),
          type: "ai",
          text: "⚠️ **System Overload.** I'm receiving too many queries right now. Please try again in 30 seconds.",
          timestamp: new Date()
        };
        setMessages(prev => [...prev, aiMsg]);
      }
    } catch (err) {
      console.error(err);
      const errorMsg: Message = {
        id: (Date.now() + 1).toString(),
        type: "ai",
        text: "⚠️ **Server busy.** Try again later.",
        timestamp: new Date()
      };
      setMessages(prev => [...prev, errorMsg]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="h-[calc(100vh-2rem)] flex flex-col max-w-5xl mx-auto px-4 sm:px-8 py-6">
      <header className="flex items-center justify-between pb-4 border-b border-white/10">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-cyan-500 rounded-xl flex items-center justify-center shadow-xl shadow-cyan-500/20">
            <Bot className="w-6 h-6 text-black" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-white tracking-tight">AI Study <span className="text-cyan-400">Mentor</span></h1>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
              <span className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">Quantum Engine Online</span>
            </div>
          </div>
        </div>
        <button 
          onClick={() => setMessages([messages[0]])}
          className="p-2.5 rounded-xl bg-white/5 border border-white/10 text-slate-500 hover:text-white transition-colors"
          title="Clear Linear Thread"
        >
          <Trash2 className="w-5 h-5" />
        </button>
      </header>

      <div className="flex-1 overflow-hidden py-6 flex flex-col gap-4">
        <div 
          ref={scrollRef}
          className="flex-1 overflow-y-auto custom-scrollbar px-2 space-y-6"
        >
          {messages.map((msg) => (
            <motion.div
              key={msg.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className={`flex ${msg.type === "user" ? "justify-end" : "justify-start"}`}
            >
              <div className={`flex gap-3 max-w-[85%] ${msg.type === "user" ? "flex-row-reverse" : "flex-row"}`}>
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-1 ${
                  msg.type === "user" ? "bg-white/10 text-white" : "bg-indigo-600 text-white"
                }`}>
                  {msg.type === "user" ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
                </div>
                <div className={`p-4 rounded-2xl ${
                  msg.type === "user" ? "bg-cyan-600/20 border border-cyan-500/30 text-cyan-100" : "bg-slate-800 border border-white/5 text-slate-200"
                }`}>
                  <div className="prose prose-invert prose-xs sm:prose-sm prose-cyan">
                    <ReactMarkdown>{msg.text}</ReactMarkdown>
                  </div>
                  <div className="mt-2 text-[8px] opacity-40 font-bold uppercase tracking-tighter">
                    {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
          {loading && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex gap-3">
              <div className="w-8 h-8 rounded-lg bg-cyan-600 text-black flex items-center justify-center shrink-0">
                <Bot className="w-4 h-4" />
              </div>
              <div className="bg-cyan-600/10 border border-cyan-600/20 p-4 rounded-2xl flex items-center gap-1">
                <div className="w-1.5 h-1.5 bg-cyan-400 rounded-full animate-bounce [animation-delay:-0.3s]" />
                <div className="w-1.5 h-1.5 bg-cyan-400 rounded-full animate-bounce [animation-delay:-0.15s]" />
                <div className="w-1.5 h-1.5 bg-cyan-400 rounded-full animate-bounce" />
              </div>
            </motion.div>
          )}
        </div>

        <form 
          onSubmit={handleSend}
          className="relative px-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask a doubt..."
            className="w-full pl-6 pr-16 py-4 bg-white/5 border border-white/10 rounded-xl focus:outline-none focus:ring-1 focus:ring-cyan-500 text-white placeholder-slate-500 shadow-inner text-sm"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="absolute right-4 top-1/2 -translate-y-1/2 p-2 bg-cyan-600 hover:bg-cyan-500 text-black rounded-lg transition-all shadow-lg shadow-cyan-500/20 disabled:opacity-50"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
