import React, { useState } from "react";
import { 
  FileText, Search, Sparkles, AlertCircle, 
  Target, BarChart3, TrendingUp, HelpCircle,
  Loader2, Upload, ChevronRight, CheckCircle2
} from "lucide-react";
import { motion } from "motion/react";
import { Card } from "../components/Card";
import { PYQAnalysis } from "../types";
import { fetchWithRetry } from "../lib/api";

export default function PYQPortal() {
  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(false);
  const [analysis, setAnalysis] = useState<PYQAnalysis | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleAnalyze = async () => {
    if (!content.trim() || loading) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetchWithRetry("/api/ai/analyze-pyq", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ textContent: content }),
      }, 3, 5000);
      
      if (res.ok && res.headers.get("content-type")?.includes("application/json")) {
        const data = await res.json();
        setAnalysis(data);
      } else {
        const contentType = res.headers.get("content-type");
        if (contentType && contentType.includes("application/json")) {
          const data = await res.json();
          setError(data.message || "Failed to analyze paper.");
        } else {
          setError("Server reached limit. Please try again after some time.");
        }
      }
    } catch (err) {
      console.error(err);
      setError("Server busy, try again later.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-8 max-w-6xl mx-auto space-y-10">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-white/5">
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-indigo-400 font-bold text-xs uppercase tracking-[0.2em] mb-2">
            <Sparkles className="w-4 h-4" />
            Exam Intelligence
          </div>
          <h1 className="text-4xl font-extrabold text-white tracking-tight">PYQ <span className="text-indigo-400">Analyzer</span></h1>
          <p className="text-gray-400 max-w-lg">
            Paste your previous year questions or notes to identify repeating patterns and predict potential exam questions.
          </p>
        </div>
        <div className="flex bg-white/5 p-1 rounded-xl border border-white/10 shrink-0">
          <button className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-bold shadow-lg shadow-indigo-500/20">Analyze Text</button>
          <button className="px-4 py-2 text-gray-500 hover:text-white rounded-lg text-sm font-bold opacity-50 cursor-not-allowed">Upload PDF (Coming Soon)</button>
        </div>
      </header>

      {!analysis && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
          <Card variant="glass" padding="none" className="overflow-hidden h-fit sticky top-8">
            <div className="p-4 bg-white/5 flex items-center justify-between border-b border-white/5">
              <span className="text-xs font-bold text-gray-400 uppercase tracking-widest">Question Bank Input</span>
              <div className="flex gap-1.5">
                <div className="w-2 h-2 rounded-full bg-red-400/50" />
                <div className="w-2 h-2 rounded-full bg-yellow-400/50" />
                <div className="w-2 h-2 rounded-full bg-green-400/50" />
              </div>
            </div>
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Paste multiple questions here. For example:
1. Explain Normalization with examples (10 Marks, 2022)
2. What is B-Tree? (5 Marks, 2021)
3. Compare 3NF and BCNF (10 Marks, 2021)
..."
              className="w-full h-96 p-6 bg-transparent focus:outline-none text-gray-300 resize-none font-mono text-sm leading-relaxed custom-scrollbar"
            />
            <div className="p-4 bg-[#0a0a0c] flex justify-end gap-3 border-t border-white/5">
              <button 
                onClick={() => setContent("")}
                className="px-4 py-2 text-gray-500 hover:text-white text-xs font-bold uppercase tracking-widest transition-colors"
                disabled={loading}
              >
                Clear All
              </button>
              <button
                onClick={handleAnalyze}
                disabled={loading || !content.trim()}
                className="px-8 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold uppercase tracking-widest rounded-lg transition-all shadow-lg shadow-indigo-500/20 disabled:opacity-50 flex items-center gap-2"
              >
                {loading ? <Loader2 className="w-3 h-3 animate-spin" /> : <span>Start Analysis</span>}
              </button>
            </div>
            {error && (
              <div className="p-4 bg-red-500/5 border-t border-white/5 flex items-center gap-2 text-[10px] text-red-500 font-bold uppercase">
                <AlertCircle className="w-3 h-3" />
                {error}
              </div>
            )}
          </Card>

          <div className="space-y-6">
            <Card variant="solid" className="border-indigo-500/10">
              <BarChart3 className="w-10 h-10 text-indigo-400 mb-4" />
              <h3 className="text-xl font-bold text-white mb-2">Topic Weightage</h3>
              <p className="text-sm text-gray-400 leading-relaxed">
                Our AI analyzes the frequency and marks distribution to tell you which topics deserve 80% of your focus.
              </p>
            </Card>
            <Card variant="solid" className="border-purple-500/10">
              <TrendingUp className="w-10 h-10 text-purple-400 mb-4" />
              <h3 className="text-xl font-bold text-white mb-2">Pattern Prediction</h3>
              <p className="text-sm text-gray-400 leading-relaxed">
                By seeing what was asked in the last 5 years, we can predict the next logical question the examiner might set.
              </p>
            </Card>
            <Card variant="solid" className="border-green-500/10">
              <Target className="w-10 h-10 text-green-400 mb-4" />
              <h3 className="text-xl font-bold text-white mb-2">Repeated Concepts</h3>
              <p className="text-sm text-gray-400 leading-relaxed">
                Identify "Gold Topics" that appear almost every year with slight variations.
              </p>
            </Card>
          </div>
        </div>
      )}

      {analysis && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-8"
        >
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card className="md:col-span-2 space-y-6">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-bold text-white flex items-center gap-2">
                  <BarChart3 className="w-5 h-5 text-indigo-400" />
                  Topic Distribution Analysis
                </h2>
                <button onClick={() => setAnalysis(null)} className="text-xs font-bold text-indigo-400 hover:underline">New Analysis</button>
              </div>
              <div className="space-y-4">
                {(analysis.topicWeightage || []).map((item, i) => (
                  <div key={i} className="space-y-1.5">
                    <div className="flex justify-between text-xs font-bold text-gray-400 uppercase tracking-widest">
                      <span>{item.topic}</span>
                      <span className="text-indigo-400">{item.weight}%</span>
                    </div>
                    <div className="w-full h-2 bg-white/5 rounded-full overflow-hidden">
                      <motion.div 
                        initial={{ width: 0 }}
                        animate={{ width: `${item.weight}%` }}
                        className="h-full bg-indigo-500"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </Card>

            <Card className="bg-indigo-600/5 border-indigo-600/20 space-y-4">
              <h2 className="text-xl font-bold text-white flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-indigo-400" />
                Predicted Next
              </h2>
              <div className="space-y-2">
                {(analysis.predictedQuestions || []).map((q, i) => (
                  <div key={i} className="p-3 bg-white/5 border border-white/5 rounded-xl text-xs text-gray-300 leading-relaxed flex gap-3">
                    <span className="shrink-0 text-indigo-400 font-bold">{i+1}.</span>
                    {q}
                  </div>
                ))}
              </div>
              <p className="text-[10px] text-indigo-400/60 font-medium italic">*Predictions based on historical trends and complexity offsets.</p>
            </Card>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <section className="space-y-4">
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-green-400" />
                Repeated Concept Alerts
              </h3>
              <div className="space-y-3">
                {(analysis.frequentlyAskedTopics || []).map((topic, i) => (
                  <div key={i} className="flex items-center justify-between p-4 bg-white/5 rounded-xl border border-white/5 hover:border-green-500/20 transition-all">
                    <span className="text-sm font-medium text-gray-300">{topic}</span>
                    <span className="px-2 py-0.5 bg-green-500/10 text-green-400 text-[10px] font-bold uppercase rounded">High Frequency</span>
                  </div>
                ))}
              </div>
            </section>

            <section className="space-y-4">
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <AlertCircle className="w-5 h-5 text-red-400" />
                Examination Difficulty Shift
              </h3>
              <Card variant="outline" className="border-red-500/10 bg-red-500/[0.02]">
                <p className="text-sm text-gray-400 leading-relaxed">
                  {analysis.difficultyAnalysis}
                </p>
              </Card>
            </section>
          </div>

          <section className="space-y-4">
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <Target className="w-5 h-5 text-purple-400" />
              Must-Prepare List
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {(analysis.repeatedQuestions || []).map((q, i) => (
                <Card key={i} variant="glass" padding="md" className="flex gap-4 group">
                  <div className="w-8 h-8 rounded-lg bg-purple-500/10 text-purple-400 flex items-center justify-center font-bold text-xs shrink-0">{i+1}</div>
                  <p className="text-sm text-gray-300 group-hover:text-white transition-colors">{q}</p>
                </Card>
              ))}
            </div>
          </section>
        </motion.div>
      )}
    </div>
  );
}
