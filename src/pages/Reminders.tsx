import React, { useState, useEffect } from "react";
import { 
  Bell, Plus, Calendar, Trash2, 
  AlertCircle, CheckCircle2, Clock, 
  Loader2, Sparkles, GraduationCap
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { db, auth } from "../lib/firebase";
import { collection, query, where, getDocs, addDoc, deleteDoc, doc, orderBy, serverTimestamp } from "firebase/firestore";
import { Card } from "../components/Card";

export default function Reminders() {
  const [reminders, setReminders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [newTitle, setNewTitle] = useState("");
  const [newDate, setNewDate] = useState("");
  const [isAdding, setIsAdding] = useState(false);

  useEffect(() => {
    const fetchReminders = async () => {
      if (!auth.currentUser) return;
      try {
        const q = query(
          collection(db, "reminders"),
          where("userId", "==", auth.currentUser.uid),
          orderBy("date", "asc")
        );
        const snapshot = await getDocs(q);
        setReminders(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchReminders();
  }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newDate || !auth.currentUser) return;
    
    setIsAdding(true);
    try {
      const docRef = await addDoc(collection(db, "reminders"), {
        userId: auth.currentUser.uid,
        title: newTitle,
        date: new Date(newDate),
        createdAt: serverTimestamp()
      });
      setReminders(prev => [{ id: docRef.id, title: newTitle, date: { toDate: () => new Date(newDate) } }, ...prev].sort((a,b) => a.date.toDate() - b.date.toDate()));
      setNewTitle("");
      setNewDate("");
    } catch (err) {
      console.error(err);
    } finally {
      setIsAdding(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteDoc(doc(db, "reminders", id));
      setReminders(reminders.filter(r => r.id !== id));
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="p-8 max-w-4xl mx-auto space-y-10">
      <header className="space-y-2">
        <div className="flex items-center gap-2 text-indigo-400 font-bold text-xs uppercase tracking-[0.2em] mb-2">
          <Bell className="w-4 h-4 fill-indigo-400" />
          Exam Countdown
        </div>
        <h1 className="text-4xl font-extrabold text-white tracking-tight">Timeline <span className="text-indigo-400">Tracker</span></h1>
        <p className="text-gray-400">Keep track of upcoming deadlines, mid-terms, and final exam dates.</p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-8 items-start">
        <Card variant="solid" className="lg:col-span-2 border-indigo-500/20 bg-indigo-500/5 h-fit sticky top-8">
          <h2 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
            <Plus className="w-5 h-5 text-indigo-400" />
            Add Event
          </h2>
          <form onSubmit={handleAdd} className="space-y-4">
            <div className="space-y-2">
              <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest ml-1">Event Name</label>
              <input
                type="text"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="e.g. DBMS Final Exam"
                className="w-full px-4 py-3 bg-white/5 border border-white/5 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50 text-white placeholder-gray-600"
                required
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest ml-1">Event Date</label>
              <input
                type="date"
                value={newDate}
                onChange={(e) => setNewDate(e.target.value)}
                className="w-full px-4 py-3 bg-white/5 border border-white/5 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50 text-white [color-scheme:dark]"
                required
              />
            </div>
            <button
              type="submit"
              disabled={isAdding}
              className="w-full py-3.5 bg-indigo-600 hover:bg-indigo-500 text-white font-extrabold rounded-xl transition-all shadow-lg shadow-indigo-500/20 flex items-center justify-center gap-2"
            >
              {isAdding ? <Loader2 className="w-4 h-4 animate-spin" /> : <>
                <Sparkles className="w-4 h-4" />
                <span>Track Event</span>
              </>}
            </button>
          </form>
        </Card>

        <div className="lg:col-span-3 space-y-4">
          <h2 className="text-xl font-bold text-white mb-4">Upcoming Schedule</h2>
          {loading ? (
            <div className="flex justify-center py-10"><Loader2 className="w-6 h-6 text-gray-600 animate-spin" /></div>
          ) : reminders.length === 0 ? (
            <div className="text-center py-20 opacity-30 select-none">
              <Calendar className="w-12 h-12 mx-auto mb-4" />
              <p className="text-sm font-medium">No active reminders. Stay relaxed!</p>
            </div>
          ) : (
            <div className="space-y-3">
              <AnimatePresence>
                {reminders.map((r, i) => {
                  const date = r.date.toDate();
                  const diff = Math.ceil((date.getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24));
                  const isSoon = diff <= 7 && diff >= 0;

                  return (
                    <motion.div
                      key={r.id}
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -20 }}
                      transition={{ delay: i * 0.05 }}
                    >
                      <Card variant="glass" padding="sm" className={`flex items-center justify-between border-l-4 ${isSoon ? 'border-l-red-500' : 'border-l-indigo-600/50'}`}>
                        <div className="flex items-center gap-4">
                          <div className={`p-2.5 rounded-lg ${isSoon ? 'bg-red-500/10 text-red-400' : 'bg-white/5 text-gray-400'}`}>
                            <GraduationCap className="w-5 h-5" />
                          </div>
                          <div>
                            <h3 className="font-bold text-white text-sm">{r.title}</h3>
                            <div className="flex items-center gap-2 mt-0.5">
                              <Calendar className="w-3 h-3 text-gray-500" />
                              <span className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">{date.toLocaleDateString()}</span>
                              {diff >= 0 && (
                                <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded ${isSoon ? 'bg-red-500/10 text-red-500' : 'bg-indigo-500/10 text-indigo-400'}`}>
                                  {diff === 0 ? 'Today' : `${diff} Days Left`}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                        <button 
                          onClick={() => handleDelete(r.id)}
                          className="p-2 text-gray-600 hover:text-red-400 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </Card>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
