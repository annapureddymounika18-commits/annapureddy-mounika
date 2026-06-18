import React, { useState } from "react";
import { 
  Zap, ChevronLeft, ChevronRight, RotateCcw, 
  Search, Brain, Star, Bookmark, Loader2
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { auth, db } from "../lib/firebase";
import { collection, addDoc, serverTimestamp } from "firebase/firestore";
import { Card } from "../components/Card";
import { Flashcard } from "../types";
import { fetchWithRetry } from "../lib/api";

export default function Flashcards() {
  const [topic, setTopic] = useState("");
  const [loading, setLoading] = useState(false);
  const [cards, setCards] = useState<Flashcard[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);

  const [error, setError] = useState<string | null>(null);

  const generateCards = async () => {
    if (!topic.trim() || loading) return;
    setLoading(true);
    setCards([]);
    setError(null);
    try {
      const res = await fetchWithRetry("/api/ai/generate-flashcards", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topic }),
      }, 3, 5000);
      
      if (res.ok && res.headers.get("content-type")?.includes("application/json")) {
        const data = await res.json();
        setCards(data.flashcards || []);
        setCurrentIndex(0);
        setIsFlipped(false);
      } else {
        const contentType = res.headers.get("content-type");
        if (contentType && contentType.includes("application/json")) {
          const data = await res.json();
          setError(data.message || "Failed to generate cards.");
        } else {
          setError("Server reached limit. Please try again later.");
        }
      }
    } catch (err) {
      console.error(err);
      setError("Server busy, try again later.");
    } finally {
      setLoading(false);
    }
  };

  const handleBookmark = async () => {
    if (!auth.currentUser || !cards.length) return;
    try {
      await addDoc(collection(db, "bookmarks"), {
        userId: auth.currentUser.uid,
        type: "flashcard",
        title: topic,
        data: cards[currentIndex],
        timestamp: serverTimestamp(),
      });
      alert("Flashcard saved!");
    } catch (err) {
      console.error(err);
    }
  };

  if (!cards.length) {
    return (
      <div className="p-8 max-w-2xl mx-auto flex flex-col justify-center min-h-[80vh] space-y-10">
        <div className="text-center space-y-4">
          <div className="w-24 h-24 bg-purple-600/10 rounded-full flex items-center justify-center mx-auto mb-6 border border-purple-500/20">
            <Brain className="w-12 h-12 text-purple-400" />
          </div>
          <h1 className="text-4xl font-extrabold text-white tracking-tight">Active <span className="text-purple-400">Recall</span></h1>
          <p className="text-gray-400">Master terminology and formulas with AI flashcards.</p>
        </div>

        <Card variant="glass" className="w-full">
          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-xs font-bold text-gray-500 uppercase tracking-widest ml-1">Deck Topic</label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500" />
                <input
                  type="text"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder="e.g. Computer Networks concepts, ML formulas..."
                  className="w-full pl-11 pr-4 py-4 bg-white/5 border border-white/5 rounded-2xl focus:outline-none focus:ring-2 focus:ring-purple-500/50 text-white text-lg"
                />
              </div>
            </div>
            {error && (
              <p className="px-2 text-xs text-red-500 font-medium">⚠️ {error}</p>
            )}
            <button
              onClick={generateCards}
              disabled={loading || !topic.trim()}
              className="w-full py-4 bg-purple-600 hover:bg-purple-500 text-white font-bold rounded-2xl flex items-center justify-center gap-2 transition-all shadow-xl shadow-purple-500/20"
            >
              {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : (
                <>
                  <span>Generate Deck</span>
                  <Zap className="w-4 h-4 fill-white" />
                </>
              )}
            </button>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="p-8 max-w-4xl mx-auto space-y-8">
      <div className="flex items-center justify-between">
        <button 
          onClick={() => setCards([])}
          className="flex items-center gap-2 text-sm text-gray-400 hover:text-white transition-colors"
        >
          <ChevronLeft className="w-4 h-4" />
          Change Topic
        </button>
        <div className="text-center">
          <h2 className="font-bold text-white text-xl">{topic} Deck</h2>
          <p className="text-[10px] text-gray-500 font-bold uppercase tracking-widest mt-1">Card {currentIndex + 1} of {cards.length}</p>
        </div>
        <button onClick={handleBookmark} className="p-2.5 rounded-xl bg-white/5 border border-white/10 text-gray-400 hover:text-yellow-400 transition-colors">
          <Bookmark className="w-5 h-5" />
        </button>
      </div>

      <div className="flex flex-col items-center">
        <div 
          className="w-full max-w-xl aspect-[3/2] perspective-[1000px] cursor-pointer group"
          onClick={() => setIsFlipped(!isFlipped)}
        >
          <motion.div
            animate={{ rotateY: isFlipped ? 180 : 0 }}
            transition={{ type: "spring", damping: 20, stiffness: 100 }}
            className="w-full h-full relative preserve-3d transition-shadow duration-500 group-hover:shadow-2xl group-hover:shadow-purple-500/10"
          >
            {/* Front */}
            <div className="absolute inset-0 backface-hidden">
              <Card variant="solid" className="w-full h-full flex flex-col items-center justify-center text-center p-12 border-purple-500/20 bg-gradient-to-br from-indigo-900/10 to-purple-900/10">
                <span className="text-[10px] absolute top-6 font-bold tracking-[0.2em] uppercase text-purple-400/50">Question</span>
                <h3 className="text-3xl font-extrabold text-white leading-tight">{cards[currentIndex].front}</h3>
                <p className="mt-8 text-xs text-gray-500 font-bold uppercase tracking-widest animate-pulse">Tap to Reveal Answer</p>
              </Card>
            </div>

            {/* Back */}
            <div className="absolute inset-0 backface-hidden rotate-y-180">
              <Card variant="solid" className="w-full h-full flex flex-col items-center justify-center text-center p-12 border-indigo-500/20 bg-[#0a0a0c]">
                <span className="text-[10px] absolute top-6 font-bold tracking-[0.2em] uppercase text-indigo-400/50">Answer</span>
                <p className="text-xl text-gray-300 leading-relaxed font-medium">{cards[currentIndex].back}</p>
                <p className="mt-8 text-xs text-gray-500 font-bold uppercase tracking-widest">Tap to see Question</p>
              </Card>
            </div>
          </motion.div>
        </div>

        <div className="mt-12 flex items-center justify-center gap-6">
          <button
            onClick={(e) => { e.stopPropagation(); setCurrentIndex(i => Math.max(0, i - 1)); setIsFlipped(false); }}
            disabled={currentIndex === 0}
            className="p-4 bg-white/5 border border-white/10 rounded-full text-white hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
          >
            <ChevronLeft className="w-6 h-6" />
          </button>
          
          <button
            onClick={(e) => { e.stopPropagation(); setIsFlipped(false); }}
            className="px-8 py-3 bg-white/5 border border-white/10 rounded-xl text-gray-400 hover:text-white transition-all font-bold text-sm"
          >
            Reset Orientation
          </button>

          <button
            onClick={(e) => { e.stopPropagation(); setCurrentIndex(i => Math.min(cards.length - 1, i + 1)); setIsFlipped(false); }}
            disabled={currentIndex === cards.length - 1}
            className="p-4 bg-white/5 border border-white/10 rounded-full text-white hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
          >
            <ChevronRight className="w-6 h-6" />
          </button>
        </div>
      </div>
    </div>
  );
}
