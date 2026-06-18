import React, { useState, useEffect } from "react";
import { 
  Plus, Search, Trophy, History, Star, 
  Flame, Clock, Calendar, Zap, BookOpen,
  ArrowRight, Brain, Lightbulb, Target, FileText, Terminal
} from "lucide-react";
import { motion } from "motion/react";
import { collection, query, where, getDocs, limit, orderBy } from "firebase/firestore";
import { db, handleFirestoreError, OperationType } from "../lib/firebase";
import { Card } from "../components/Card";
import { Link } from "react-router-dom";
import { fetchWithRetry } from "../lib/api";

export default function Dashboard({ user }: { user: any }) {
  const [history, setHistory] = useState<any[]>([]);
  const [dailyChallenge, setDailyChallenge] = useState<any>(null);
  const [challengeError, setChallengeError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const q = query(
          collection(db, "study_history"),
          where("userId", "==", user.uid),
          limit(5)
        );
        const snapshot = await getDocs(q);
        setHistory(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      } catch (err) {
        console.error("Study history load error:", err);
      }

      try {
        const challengeRes = await fetchWithRetry("/api/ai/daily-challenge", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ subject: "General CS" })
        }, 3, 5000);
        
        if (challengeRes.ok && challengeRes.headers.get("content-type")?.includes("application/json")) {
          const data = await challengeRes.json();
          setDailyChallenge(data);
        } else {
          setChallengeError("AI service temporarily busy.");
        }
      } catch (err) {
        console.error("Daily challenge fetch error:", err);
        setChallengeError("Server busy, try again later.");
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [user.uid]);

  const stats = [
    { label: "Study Streak", value: "7 Days", icon: Flame, color: "text-orange-500", bg: "bg-orange-500/10" },
    { label: "Quizzes Taken", value: "24", icon: Trophy, color: "text-cyan-400", bg: "bg-cyan-400/10" },
    { label: "Time Studied", value: "14.5h", icon: Clock, color: "text-cyan-400", bg: "bg-cyan-400/10" },
    { label: "Topic Mastery", value: "82%", icon: Target, color: "text-green-500", bg: "bg-green-500/10" },
  ];

  return (
    <div className="p-8 pb-12 max-w-7xl mx-auto space-y-8">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white">
            Scholar <span className="text-cyan-400">{user.displayName || 'Discovery'}</span>
          </h1>
          <p className="text-slate-400 mt-1">Select your learning module</p>
        </div>
        <div className="flex items-center gap-3">
          <Link 
            to="/search" 
            className="flex items-center gap-2 px-5 py-2.5 bg-cyan-600 hover:bg-cyan-500 text-black rounded-xl font-bold transition-all shadow-lg shadow-cyan-500/20"
          >
            <Plus className="w-4 h-4" />
            <span>New Concept</span>
          </Link>
        </div>
      </header>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
          >
            <Card variant="glass" padding="md" className="h-full border-white/10">
              <div className="flex items-center gap-4">
                <div className={`p-3 rounded-xl ${stat.bg}`}>
                  <stat.icon className={`w-6 h-6 ${stat.color}`} />
                </div>
                <div>
                  <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">{stat.label}</p>
                  <p className="text-2xl font-bold text-white">{stat.value}</p>
                </div>
              </div>
            </Card>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main Content Area */}
        <div className="lg:col-span-2 space-y-8">
          <section>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-white flex items-center gap-2">
                <History className="w-5 h-5 text-cyan-400" />
                Audit Trail
              </h2>
              <Link to="/history" className="text-[10px] font-bold text-cyan-400 uppercase tracking-widest hover:underline">View Global History</Link>
            </div>
            <div className="space-y-3">
              {history.length > 0 ? (
                history.map((item, i) => (
                  <Card key={i} variant="outline" padding="sm" className="flex items-center justify-between group border-white/10">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-lg bg-white/5 flex items-center justify-center text-cyan-400 group-hover:bg-cyan-500/10 transition-colors">
                        <BookOpen className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="font-bold text-sm text-white">{item.topic}</h3>
                        <p className="text-[10px] text-slate-500 uppercase font-bold tracking-widest">{item.type}</p>
                      </div>
                    </div>
                    <Link to={`/search?topic=${item.topic}`} className="p-2 text-slate-500 hover:text-white transition-colors">
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                  </Card>
                ))
              ) : (
                <Card variant="glass" className="text-center py-10 opacity-30 border-dashed">
                  <p className="text-sm font-medium">Ready for your first module?</p>
                </Card>
              )}
            </div>
          </section>

          <section>
            <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
              <Zap className="w-5 h-5 text-cyan-400" />
              Core Modules
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[
                { title: "Quiz Mode", desc: "Interactive verification of knowledge", icon: Trophy, to: "/quiz", color: "text-cyan-400" },
                { title: "Flashcards", desc: "Spaced repetition recall engine", icon: Brain, to: "/flashcards", color: "text-purple-400" },
                { title: "PYQ Analyzer", desc: "Historical exam pattern discovery", icon: FileText, to: "/pyq", color: "text-blue-400" },
                { title: "Code Lab", desc: "Live logic execution sandbox", icon: Terminal, to: "/compiler", color: "text-green-400" },
              ].map((tool, i) => (
                <Link key={i} to={tool.to}>
                  <Card variant="glass" className="h-full hover:border-cyan-500/40 transition-all group border-white/10">
                    <tool.icon className={`w-8 h-8 mb-3 ${tool.color}`} />
                    <h3 className="font-bold text-white mb-1 group-hover:text-cyan-400 transition-colors">{tool.title}</h3>
                    <p className="text-xs text-slate-500 leading-relaxed">{tool.desc}</p>
                  </Card>
                </Link>
              ))}
            </div>
          </section>
        </div>

        {/* Sidebar Widgets */}
        <div className="space-y-8">
          <section>
            <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
              <Star className="w-5 h-5 text-cyan-400" />
              Pulse Challenge
            </h2>
            <Card variant="glass" className="border-cyan-500/20 bg-cyan-500/[0.02]">
              {dailyChallenge ? (
                <div className="space-y-4">
                  <div className="flex items-center gap-2 text-[10px] font-bold text-cyan-400 uppercase tracking-widest bg-cyan-400/10 w-fit px-2 py-0.5 rounded">
                    <Zap className="w-3 h-3" />
                    Complexity: High
                  </div>
                  <p className="text-white font-medium leading-relaxed">{dailyChallenge.question}</p>
                  <div className="space-y-2">
                    {(dailyChallenge.options || []).map((opt: string, i: number) => (
                      <button key={i} className="w-full text-left p-3 rounded-xl bg-white/5 border border-white/10 text-xs hover:bg-white/10 transition-colors text-slate-400">
                        {opt}
                      </button>
                    ))}
                  </div>
                </div>
              ) : challengeError ? (
                <div className="flex flex-col items-center text-center py-6 opacity-50">
                  <AlertCircle className="w-6 h-6 text-red-500 mb-2" />
                  <p className="text-[10px] uppercase font-bold text-slate-500 tracking-tighter">{challengeError}</p>
                </div>
              ) : (
                <div className="flex flex-col items-center text-center py-6 opacity-30">
                  <Loader2 className="w-6 h-6 animate-spin mb-2" />
                  <p className="text-xs">Fetching logic...</p>
                </div>
              )}
            </Card>
          </section>

          <section>
            <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
              <Lightbulb className="w-5 h-5 text-cyan-400" />
              AI Insight
            </h2>
            <Card variant="glass" className="border-white/10">
              <p className="text-sm text-slate-400 italic leading-relaxed">
                "Apply the 80/20 rule: focus on the topics that appear most frequently in PYQ analysis to maximize exam results."
              </p>
            </Card>
          </section>
        </div>
      </div>
    </div>
  );
}

const AlertCircle = ({ className }: { className?: string }) => (
  <svg className={className} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="10" />
    <line x1="12" y1="8" x2="12" y2="12" />
    <line x1="12" y1="16" x2="12.01" y2="16" />
  </svg>
);

const Loader2 = ({ className }: { className?: string }) => (
  <svg className={className} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 12a9 9 0 1 1-6.219-8.56" />
  </svg>
);
