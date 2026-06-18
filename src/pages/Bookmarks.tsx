import React, { useState, useEffect } from "react";
import { 
  Bookmark, Trash2, BookOpen, Trophy, 
  Zap, FileText, ExternalLink, Calendar,
  ArrowRight, Search, Loader2
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { db, auth } from "../lib/firebase";
import { collection, query, where, getDocs, deleteDoc, doc, orderBy } from "firebase/firestore";
import { Card } from "../components/Card";
import { Link } from "react-router-dom";

export default function Bookmarks() {
  const [bookmarks, setBookmarks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>("all");

  useEffect(() => {
    const fetchBookmarks = async () => {
      if (!auth.currentUser) return;
      try {
        const q = query(
          collection(db, "bookmarks"),
          where("userId", "==", auth.currentUser.uid),
          orderBy("timestamp", "desc")
        );
        const snapshot = await getDocs(q);
        setBookmarks(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      } catch (err) {
        console.error("Bookmark fetch error:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchBookmarks();
  }, []);

  const handleDelete = async (id: string) => {
    try {
      await deleteDoc(doc(db, "bookmarks", id));
      setBookmarks(bookmarks.filter(b => b.id !== id));
    } catch (err) {
      console.error(err);
    }
  };

  const filtered = filter === "all" ? bookmarks : bookmarks.filter(b => b.type === filter);

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Loader2 className="w-8 h-8 text-indigo-500 animate-spin" />
      </div>
    );
  }

  return (
    <div className="p-8 max-w-6xl mx-auto space-y-10">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-6 border-b border-white/5">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-indigo-400 font-bold text-xs uppercase tracking-[0.2em] mb-2">
            <Bookmark className="w-4 h-4 fill-indigo-400" />
            Knowledge Vault
          </div>
          <h1 className="text-4xl font-extrabold text-white tracking-tight">Saved <span className="text-indigo-400">Library</span></h1>
          <p className="text-gray-400">Your curated collection of important study resources.</p>
        </div>
        
        <div className="flex gap-2 p-1 bg-white/5 rounded-xl border border-white/5">
          {["all", "note", "quiz", "flashcard"].map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition-all uppercase tracking-widest ${
                filter === f ? "bg-indigo-600 text-white shadow-lg shadow-indigo-500/20" : "text-gray-500 hover:text-white"
              }`}
            >
              {f === "all" ? "Everything" : f + "s"}
            </button>
          ))}
        </div>
      </header>

      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-32 text-center space-y-4 opacity-50">
          <div className="w-20 h-20 bg-white/5 rounded-full flex items-center justify-center border border-white/10">
            <Bookmark className="w-8 h-8 text-gray-500" />
          </div>
          <div className="space-y-1">
            <h3 className="text-xl font-bold text-white">Your vault is empty</h3>
            <p className="text-sm text-gray-400 max-w-xs">Topics you bookmark during search or study sessions will appear here.</p>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <AnimatePresence>
            {filtered.map((bm, i) => {
              const types = {
                note: { icon: BookOpen, color: "text-indigo-400", bg: "bg-indigo-400/10" },
                quiz: { icon: Trophy, color: "text-yellow-400", bg: "bg-yellow-400/10" },
                flashcard: { icon: Zap, color: "text-purple-400", bg: "bg-purple-400/10" },
                pyq: { icon: FileText, color: "text-blue-400", bg: "bg-blue-400/10" }
              };
              const { icon: Icon, color, bg } = types[bm.type as keyof typeof types];

              return (
                <motion.div
                  key={bm.id}
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ delay: i * 0.05 }}
                >
                  <Card variant="glass" padding="none" className="h-full flex flex-col group overflow-hidden">
                    <div className="p-6 flex-1 space-y-4">
                      <div className="flex items-center justify-between">
                        <div className={`p-2.5 rounded-lg ${bg}`}>
                          <Icon className={`w-5 h-5 ${color}`} />
                        </div>
                        <span className="text-[10px] font-bold text-gray-600 uppercase tracking-widest">
                          {new Date(bm.timestamp?.toDate()).toLocaleDateString()}
                        </span>
                      </div>
                      <div>
                        <h3 className="text-lg font-extrabold text-white group-hover:text-indigo-400 transition-colors leading-tight mb-2">
                          {bm.title}
                        </h3>
                        <p className="text-xs text-gray-500 font-bold uppercase tracking-[0.1em]">{bm.type}</p>
                      </div>
                    </div>
                    <div className="p-4 bg-white/5 border-t border-white/5 flex items-center justify-between">
                      <Link 
                        to={`/search?topic=${bm.title}`} 
                        className="text-[10px] font-black uppercase tracking-widest text-indigo-400 hover:text-indigo-300 flex items-center gap-1 group/btn"
                      >
                        Launch Intel
                        <ArrowRight className="w-3 h-3 group-hover/btn:translate-x-1 transition-transform" />
                      </Link>
                      <button 
                        onClick={() => handleDelete(bm.id)}
                        className="p-1.5 text-gray-600 hover:text-red-400 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </Card>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}
