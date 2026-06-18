import React, { useState, useEffect } from "react";
import { 
  Search, BookOpen, Star, Share2, 
  ChevronRight, Mic, Download, Copy,
  CheckCircle2, FileText, HelpCircle, GraduationCap,
  History, ArrowLeft, Loader2, Bookmark, Flame, Brain
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { db, auth } from "../lib/firebase";
import { collection, addDoc, serverTimestamp } from "firebase/firestore";
import { Card } from "../components/Card";
import ReactMarkdown from "react-markdown";
import { useSearchParams } from "react-router-dom";
import { StudyMaterial } from "../types";
import { fetchWithRetry } from "../lib/api";

export default function TopicSearch() {
  const [searchParams] = useSearchParams();
  const [topic, setTopic] = useState(searchParams.get("topic") || "");
  const [loading, setLoading] = useState(false);
  const [material, setMaterial] = useState<StudyMaterial | null>(null);
  const [activeTab, setActiveTab] = useState<"overview" | "notes" | "exam">("overview");
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [speech, setSpeech] = useState<SpeechSynthesisUtterance | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSearch = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!topic.trim() || loading) return;

    if (topic.trim().length < 2) {
      setError("Please enter a more specific topic (at least 2 characters).");
      return;
    }

    setLoading(true);
    setMaterial(null);
    setError(null);

    try {
      const res = await fetchWithRetry("/api/ai/topic-search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topic }),
      }, 3, 5000);
      
      if (res.ok && res.headers.get("content-type")?.includes("application/json")) {
        const data = await res.json();
        
        if (!data || !data.explanation) {
          setError("Format Error: The logic engine returned an incomplete block. Please try scanning again.");
          return;
        }

        setMaterial(data);
        // Save to history
        if (auth.currentUser) {
          await addDoc(collection(db, "study_history"), {
            userId: auth.currentUser.uid,
            topic: topic,
            type: "search",
            timestamp: serverTimestamp(),
          });
        }
      } else {
        const contentType = res.headers.get("content-type");
        if (contentType && contentType.includes("application/json")) {
          const data = await res.json();
          setError(data.message || "Failed to generate material.");
        } else {
          setError("Server busy after multiple attempts. Please try again later.");
        }
      }
    } catch (err) {
      console.error(err);
      setError("AI engine is currently overloaded. Please try again in a few minutes.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (searchParams.get("topic")) {
      handleSearch();
    }
  }, []);

  const handleBookmark = async () => {
    if (!material || !auth.currentUser) return;
    try {
      await addDoc(collection(db, "bookmarks"), {
        userId: auth.currentUser.uid,
        type: "note",
        title: topic,
        data: material,
        timestamp: serverTimestamp(),
      });
      alert("Added to Bookmarks!");
    } catch (err) {
      console.error(err);
    }
  };

  const speak = (text: string) => {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 0.9;
    utterance.onend = () => setIsSpeaking(false);
    setSpeech(utterance);
    setIsSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  const stopSpeak = () => {
    window.speechSynthesis.cancel();
    setIsSpeaking(false);
  };

  const tabs = [
    { id: "overview", label: "Overview", icon: BookOpen },
    { id: "notes", label: "Detailed Notes", icon: FileText },
    { id: "exam", label: "Exam Focus", icon: GraduationCap },
  ];

  return (
    <div className="p-8 max-w-5xl mx-auto space-y-8">
      <header className="text-center max-w-2xl mx-auto space-y-4">
        <h1 className="text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
          Discovery <span className="text-cyan-400">Core</span>
        </h1>
        <p className="text-slate-400 text-lg">Instant, AI-curated modules for technical subjects.</p>
        
        <form onSubmit={handleSearch} className="relative group max-w-xl mx-auto mt-8">
          <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none">
            <Search className="w-5 h-5 text-slate-500 group-focus-within:text-cyan-400 transition-colors" />
          </div>
          <input
            type="text"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="Search topic (e.g. Normalization, Dijkstra...)"
            className="w-full pl-12 pr-32 py-4 bg-white/5 border border-white/10 rounded-2xl focus:outline-none focus:ring-1 focus:ring-cyan-500 text-white text-lg transition-all shadow-inner"
          />
          <button
            type="submit"
            disabled={loading}
            className="absolute right-2 top-2 bottom-2 px-6 bg-cyan-600 hover:bg-cyan-500 text-black rounded-xl font-bold flex items-center gap-2 transition-all disabled:opacity-50"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <span>Scan</span>}
          </button>
        </form>
      </header>

      {error && (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="p-4 bg-red-500/10 border border-red-500/20 rounded-2xl flex items-center gap-3 text-red-400"
        >
          <div className="w-10 h-10 bg-red-500/20 rounded-xl flex items-center justify-center shrink-0">
            <HelpCircle className="w-5 h-5" />
          </div>
          <div>
            <p className="font-bold text-sm">System Conflict</p>
            <p className="text-xs opacity-70">{error}</p>
          </div>
        </motion.div>
      )}

      {loading && (
        <div className="py-20 flex flex-col items-center">
          <motion.div
            animate={{ scale: [1, 1.2, 1], rotate: 360 }}
            transition={{ duration: 2, repeat: Infinity }}
            className="w-16 h-16 border-4 border-cyan-500 border-t-transparent rounded-full mb-6"
          />
          <h2 className="text-xl font-bold text-white mb-2 tracking-tight">AI Engine Busy...</h2>
          <p className="text-slate-500 text-sm max-w-xs text-center leading-relaxed">
            Generating logic blocks. We automatically retry if the server is crowded.
          </p>
          <div className="mt-8 flex gap-1">
            {[0, 1, 2].map((i) => (
              <motion.div
                key={i}
                animate={{ opacity: [0.3, 1, 0.3], scale: [1, 1.2, 1] }}
                transition={{ duration: 1.5, repeat: Infinity, delay: i * 0.2 }}
                className="w-2 h-2 bg-cyan-500 rounded-full"
              />
            ))}
          </div>
        </div>
      )}

      {material && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-6"
        >
          {/* Action Bar */}
          <div className="flex flex-wrap items-center justify-between gap-4 py-4 border-b border-white/10 sticky top-0 bg-[#020617] z-10">
            <div className="flex gap-2 p-1 bg-white/5 rounded-xl border border-white/10">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-widest transition-all ${
                    activeTab === tab.id 
                      ? "bg-cyan-600 text-black shadow-lg shadow-cyan-500/20" 
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  <tab.icon className="w-4 h-4" />
                  <span>{tab.label}</span>
                </button>
              ))}
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={() => isSpeaking ? stopSpeak() : speak(material.summary)}
                className={`p-2.5 rounded-xl border transition-all ${
                  isSpeaking ? "bg-red-500/10 text-red-500 border-red-500/20" : "bg-white/5 text-slate-400 hover:text-white border-white/10"
                }`}
                title="Voice Explanation"
              >
                <Mic className={`w-5 h-5 ${isSpeaking ? "animate-pulse" : ""}`} />
              </button>
              <button
                onClick={handleBookmark}
                className="p-2.5 rounded-xl bg-white/5 border border-white/10 text-slate-400 hover:text-cyan-400 transition-all"
                title="Bookmark"
              >
                <Bookmark className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Content */}
          <div className="space-y-8">
            <AnimatePresence mode="wait">
              {activeTab === "overview" && (
                <motion.div
                  key="overview"
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  className="space-y-8"
                >
                  <Card variant="solid" padding="lg" className="border-l-4 border-l-cyan-500 relative overflow-hidden group">
                    <div className="absolute top-0 right-0 p-8 opacity-[0.03] group-hover:scale-110 transition-transform">
                      <GraduationCap className="w-32 h-32" />
                    </div>
                    <div className="flex items-center justify-between mb-4">
                      <span className="text-[10px] font-bold text-cyan-400 uppercase tracking-tighter">Topic Summary</span>
                      <div className="flex space-x-2">
                        <span className="text-[10px] bg-white/10 px-2 py-0.5 rounded uppercase font-bold text-slate-400">Exam Priority: High</span>
                      </div>
                    </div>
                    <h2 className="text-2xl font-bold text-white mb-4">{topic}</h2>
                    <p className="text-slate-400 leading-relaxed text-sm">{material.explanation}</p>
                  </Card>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <section className="space-y-4">
                      <h3 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-cyan-400" />
                        Key Objectives
                      </h3>
                      <div className="space-y-2">
                        {(material.importantPoints || []).map((point, i) => (
                          <div key={i} className="flex gap-3 p-4 bg-white/5 border border-white/5 rounded-xl text-slate-400 text-xs">
                            <span className="text-cyan-400 font-bold">•</span>
                            {point}
                          </div>
                        ))}
                      </div>
                    </section>

                    <section className="space-y-4">
                      <h3 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest flex items-center gap-2">
                        <Star className="w-4 h-4 text-cyan-400" />
                        Formula Matrix
                      </h3>
                      <div className="space-y-2">
                        {(material.keyFormulas || []).map((formula, i) => (
                          <div key={i} className="p-4 bg-cyan-500/5 border border-cyan-500/10 rounded-xl font-mono text-cyan-400 text-center text-sm">
                            {formula}
                          </div>
                        ))}
                      </div>
                    </section>
                  </div>

                  <Card variant="glass" padding="md" className="border-cyan-500/10">
                    <h3 className="text-[10px] uppercase font-bold text-slate-500 mb-2 flex items-center gap-2 tracking-widest">
                      <Download className="w-3 h-3 text-cyan-400" />
                      Global Summary
                    </h3>
                    <p className="text-xs text-slate-400 leading-relaxed truncate-2">{material.summary}</p>
                  </Card>
                </motion.div>
              )}

              {activeTab === "notes" && (
                <motion.div
                  key="notes"
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  className="prose prose-invert max-w-none prose-indigo prose-sm sm:prose-base"
                >
                  <Card variant="solid" padding="lg">
                    <ReactMarkdown>{material.detailedNotes}</ReactMarkdown>
                  </Card>
                </motion.div>
              )}

              {activeTab === "exam" && (
                <motion.div
                  key="exam"
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  className="space-y-8"
                >
                  <section className="space-y-4">
                    <h2 className="text-2xl font-bold text-white flex items-center gap-3">
                      <History className="w-6 h-6 text-indigo-400" />
                      Previous Year Spotlight
                    </h2>
                    <div className="grid grid-cols-1 gap-3">
                      {(material.previousYearQuestions || []).map((q, i) => (
                        <div key={i} className="p-4 bg-white/5 border border-white/5 rounded-xl flex gap-4 items-start group hover:bg-white/10 transition-all">
                          <span className="w-6 h-6 bg-indigo-500/10 text-indigo-400 rounded flex items-center justify-center text-[10px] font-bold shrink-0">PYQ</span>
                          <p className="text-gray-300 text-sm leading-relaxed">{q}</p>
                        </div>
                      ))}
                    </div>
                  </section>

                  <section className="space-y-4">
                    <h2 className="text-2xl font-bold text-white flex items-center gap-3">
                      <HelpCircle className="w-6 h-6 text-purple-400" />
                      Interview Mastery
                    </h2>
                    <div className="space-y-4">
                      {(material.interviewQuestions || []).map((item, i) => (
                        <Card key={i} variant="outline" padding="md" className="space-y-3">
                          <p className="font-bold text-white flex gap-2">
                            <span className="text-indigo-400">Q:</span> {item.q}
                          </p>
                          <p className="text-sm text-gray-400 leading-relaxed pl-6">
                            <span className="text-green-400 font-bold">A:</span> {item.a}
                          </p>
                        </Card>
                      ))}
                    </div>
                  </section>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.div>
      )}

      {!material && !loading && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-12">
          {[
            { topic: "B-Trees in DBMS", icon: BookOpen },
            { topic: "K-Means Clustering", icon: Brain },
            { topic: "Dijkstra's Algorithm", icon: GraduationCap }
          ].map((item, i) => (
            <button
              key={i}
              onClick={() => { setTopic(item.topic); handleSearch(); }}
              className="p-6 bg-white/[0.03] border border-white/5 rounded-2xl hover:bg-white/5 hover:border-indigo-500/30 text-left transition-all group"
            >
              <item.icon className="w-8 h-8 text-gray-500 mb-4 group-hover:text-indigo-400 transition-colors" />
              <h3 className="text-white font-bold mb-1">Try Searching</h3>
              <p className="text-xs text-gray-500 font-mono">"{item.topic}"</p>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
