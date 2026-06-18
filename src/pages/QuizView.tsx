import React, { useState, useEffect } from "react";
import { 
  Trophy, ArrowRight, Timer, CheckCircle, 
  XCircle, RotateCcw, HelpCircle, 
  ChevronRight, Brain, Zap, Loader2, Award
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { db, auth } from "../lib/firebase";
import { collection, addDoc, serverTimestamp } from "firebase/firestore";
import { Card } from "../components/Card";
import confetti from "canvas-confetti";
import { QuizQuestion } from "../types";
import { fetchWithRetry } from "../lib/api";

export default function QuizView() {
  const [topic, setTopic] = useState("");
  const [loading, setLoading] = useState(false);
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [showResult, setShowResult] = useState(false);
  const [isFinished, setIsFinished] = useState(false);
  const [startTime, setStartTime] = useState<number>(0);
  const [timeSpent, setTimeSpent] = useState(0);

  const [error, setError] = useState<string | null>(null);

  const startQuiz = async () => {
    if (!topic.trim() || loading) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetchWithRetry("/api/ai/generate-quiz", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topic, count: 10 }),
      }, 3, 5000);
      
      if (res.ok && res.headers.get("content-type")?.includes("application/json")) {
        const data = await res.json();
        setQuestions(data.questions || []);
        setCurrentIndex(0);
        setScore(0);
        setIsFinished(false);
        setShowResult(false);
        setStartTime(Date.now());
      } else {
        const contentType = res.headers.get("content-type");
        if (contentType && contentType.includes("application/json")) {
          const data = await res.json();
          setError(data.message || "Failed to generate quiz.");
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

  const handleOptionSelect = (option: string) => {
    if (showResult) return;
    setSelectedOption(option);
    setShowResult(true);

    if (option === questions[currentIndex].correctAnswer) {
      setScore(s => s + 1);
    }
  };

  const nextQuestion = () => {
    setSelectedOption(null);
    setShowResult(false);
    if (currentIndex < questions.length - 1) {
      setCurrentIndex(currentIndex + 1);
    } else {
      finishQuiz();
    }
  };

  const finishQuiz = async () => {
    setIsFinished(true);
    const duration = Math.floor((Date.now() - startTime) / 1000);
    setTimeSpent(duration);

    if (score >= questions.length * 0.7) {
      confetti({
        particleCount: 150,
        spread: 70,
        origin: { y: 0.6 },
        colors: ["#6366f1", "#a855f7", "#ec4899"]
      });
    }

    if (auth.currentUser) {
      await addDoc(collection(db, "quiz_results"), {
        userId: auth.currentUser.uid,
        quizTitle: topic,
        score,
        total: questions.length,
        duration,
        timestamp: serverTimestamp(),
      });
    }
  };

  if (!questions.length) {
    return (
      <div className="p-8 max-w-2xl mx-auto min-h-[80vh] flex flex-col items-center justify-center space-y-8">
        <div className="text-center space-y-4">
          <div className="w-20 h-20 bg-indigo-600/10 rounded-3xl flex items-center justify-center mx-auto mb-6 border border-indigo-500/20">
            <Trophy className="w-10 h-10 text-indigo-400" />
          </div>
          <h1 className="text-4xl font-extrabold text-white tracking-tight">AI Quiz <span className="text-indigo-400">Generator</span></h1>
          <p className="text-gray-400">Challenge your knowledge and identify weak areas.</p>
        </div>

        <Card variant="glass" className="w-full">
          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-xs font-bold text-gray-500 uppercase tracking-widest ml-1">Subject or Topic</label>
              <input
                type="text"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="e.g. Operating Systems, TCP/IP..."
                className="w-full px-4 py-3 bg-white/5 border border-white/5 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50 text-white placeholder-gray-600"
              />
            </div>
            <button
              onClick={startQuiz}
              disabled={loading || !topic.trim()}
              className="w-full py-4 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl flex items-center justify-center gap-2 transition-all shadow-lg shadow-indigo-500/20 disabled:opacity-50"
            >
              {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : (
                <>
                  <span>Launch Arena</span>
                  <Zap className="w-4 h-4 fill-white" />
                </>
              )}
            </button>
            {error && (
              <p className="px-1 text-xs text-red-500 font-medium text-center">⚠️ {error}</p>
            )}
          </div>
        </Card>

        <div className="grid grid-cols-2 gap-4 w-full">
          {[
            { label: "Mixed AI", topic: "Artificial Intelligence" },
            { label: "Data Structures", topic: "Data Structures & Algorithms" }
          ].map((item, i) => (
            <button
              key={i}
              onClick={() => { setTopic(item.topic); startQuiz(); }}
              className="px-4 py-3 bg-white/5 border border-white/5 rounded-xl text-xs font-bold text-gray-400 hover:text-white hover:border-indigo-500/30 transition-all"
            >
              Quick Start: {item.label}
            </button>
          ))}
        </div>
      </div>
    );
  }

  if (isFinished) {
    const percentage = Math.round((score / questions.length) * 100);
    return (
      <div className="p-8 max-w-2xl mx-auto flex flex-col items-center justify-center min-h-[80vh]">
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="text-center space-y-6 w-full"
        >
          <div className="relative inline-block">
            <svg className="w-32 h-32 transform -rotate-90">
              <circle cx="64" cy="64" r="58" stroke="currentColor" strokeWidth="8" fill="transparent" className="text-white/5" />
              <circle 
                cx="64" cy="64" r="58" stroke="currentColor" strokeWidth="8" fill="transparent" 
                strokeDasharray={364.42}
                strokeDashoffset={364.42 - (364.42 * percentage) / 100}
                className="text-indigo-500 transition-all duration-1000 ease-out" 
              />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="text-3xl font-bold text-white">{percentage}%</span>
            </div>
          </div>

          <h2 className="text-4xl font-extrabold text-white">Quiz Completed!</h2>
          <p className="text-gray-400">Great effort mastering <span className="text-indigo-400 font-bold">{topic}</span></p>

          <div className="grid grid-cols-2 gap-4">
            <Card variant="glass" padding="sm" className="text-center">
              <p className="text-[10px] uppercase font-bold text-gray-500 mb-1">Score</p>
              <p className="text-2xl font-bold text-white">{score} / {questions.length}</p>
            </Card>
            <Card variant="glass" padding="sm" className="text-center">
              <p className="text-[10px] uppercase font-bold text-gray-500 mb-1">Time</p>
              <p className="text-2xl font-bold text-white">{timeSpent}s</p>
            </Card>
          </div>

          <div className="flex gap-4">
            <button
              onClick={() => setQuestions([])}
              className="flex-1 py-4 bg-white/5 hover:bg-white/10 text-white font-bold rounded-xl flex items-center justify-center gap-2 border border-white/10"
            >
              <RotateCcw className="w-4 h-4" />
              Reset Topic
            </button>
            <button
              onClick={startQuiz}
              className="flex-1 py-4 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl flex items-center justify-center gap-2 shadow-lg shadow-indigo-500/20"
            >
              Retry Quiz
            </button>
          </div>
        </motion.div>
      </div>
    );
  }

  const q = questions[currentIndex];

  return (
    <div className="p-8 max-w-3xl mx-auto space-y-8">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button onClick={() => setQuestions([])} className="p-2 bg-white/5 rounded-lg text-gray-400 hover:text-white">
            <RotateCcw className="w-4 h-4" />
          </button>
          <div>
            <h2 className="font-bold text-white leading-tight">{topic} Quiz</h2>
            <p className="text-[10px] text-gray-500 font-bold uppercase tracking-widest">Question {currentIndex + 1} of {questions.length}</p>
          </div>
        </div>
        <div className="flex items-center gap-2 px-3 py-1.5 bg-indigo-600/10 rounded-lg text-indigo-400 border border-indigo-500/20">
          <Award className="w-4 h-4" />
          <span className="text-sm font-bold">{score} Points</span>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="w-full h-1.5 bg-white/5 rounded-full overflow-hidden">
        <motion.div 
          className="h-full bg-indigo-500" 
          initial={{ width: 0 }}
          animate={{ width: `${((currentIndex + 1) / questions.length) * 100}%` }}
        />
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={currentIndex}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -20 }}
          className="space-y-6"
        >
          <Card padding="lg" variant="solid" className="border-indigo-500/20">
            <h3 className="text-2xl font-bold text-white leading-relaxed mb-8">{q.question}</h3>
            
            <div className="grid grid-cols-1 gap-3">
              {q.options.map((opt, i) => {
                const isCorrect = opt === q.correctAnswer;
                const isSelected = opt === selectedOption;
                
                let btnClass = "bg-white/5 border-white/5 text-gray-300";
                if (showResult) {
                  if (isCorrect) btnClass = "bg-green-500/20 border-green-500/50 text-green-400";
                  else if (isSelected) btnClass = "bg-red-500/20 border-red-500/50 text-red-400";
                  else btnClass = "opacity-40 grayscale";
                } else {
                  btnClass = "hover:bg-indigo-500/10 hover:border-indigo-500/30 transition-all";
                }

                return (
                  <button
                    key={i}
                    onClick={() => handleOptionSelect(opt)}
                    disabled={showResult}
                    className={`w-full p-5 rounded-2xl border text-left font-medium flex items-center justify-between group ${btnClass}`}
                  >
                    <span>{opt}</span>
                    {showResult && isCorrect && <CheckCircle className="w-5 h-5 text-green-400 shrink-0" />}
                    {showResult && isSelected && !isCorrect && <XCircle className="w-5 h-5 text-red-400 shrink-0" />}
                  </button>
                );
              })}
            </div>
          </Card>

          {showResult && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-6"
            >
              <Card variant="glass" className="border-indigo-500/20 bg-indigo-500/5">
                <div className="flex gap-4">
                  <HelpCircle className="w-6 h-6 text-indigo-400 shrink-0" />
                  <div>
                    <h4 className="font-bold text-white mb-1">Explanation</h4>
                    <p className="text-sm text-gray-400 leading-relaxed">{q.explanation}</p>
                  </div>
                </div>
              </Card>

              <button
                onClick={nextQuestion}
                className="w-full py-4 bg-white text-indigo-600 font-extrabold rounded-2xl flex items-center justify-center gap-2 hover:bg-gray-100 transition-all shadow-xl shadow-white/5"
              >
                <span>{currentIndex === questions.length - 1 ? "Finish Series" : "Next Challenge"}</span>
                <ChevronRight className="w-5 h-5" />
              </button>
            </motion.div>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
