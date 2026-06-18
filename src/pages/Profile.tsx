import React, { useState, useEffect } from "react";
import { 
  User, Mail, Calendar, Trophy, 
  Flame, Clock, Target, Shield, 
  Settings, LogOut, Camera, Edit2,
  LineChart, BookOpen, Brain, CreditCard
} from "lucide-react";
import { motion } from "motion/react";
import { doc, getDoc, updateDoc } from "firebase/firestore";
import { auth, db } from "../lib/firebase";
import { Card } from "../components/Card";

export default function Profile({ user }: { user: any }) {
  const [editing, setEditing] = useState(false);
  const [displayName, setDisplayName] = useState(user.displayName || "");
  const [loading, setLoading] = useState(false);

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await updateDoc(doc(db, "users", user.uid), { displayName });
      setEditing(false);
      alert("Profile updated!");
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-8 max-w-5xl mx-auto space-y-10">
      <header className="relative py-12 rounded-3xl overflow-hidden border border-white/5">
        <div className="absolute inset-0 bg-gradient-to-br from-indigo-600/20 via-transparent to-purple-600/20" />
        <div className="relative flex flex-col items-center text-center px-6">
          <div className="relative mb-6">
            <div className="w-32 h-32 rounded-3xl bg-indigo-600 flex items-center justify-center text-white text-5xl font-black shadow-2xl shadow-indigo-600/30">
              {user.displayName?.[0]?.toUpperCase() || user.email[0].toUpperCase()}
            </div>
            <button className="absolute -right-3 -bottom-3 p-3 bg-white/10 backdrop-blur-xl border border-white/20 rounded-2xl text-white hover:bg-white/20 transition-all">
              <Camera className="w-5 h-5" />
            </button>
          </div>
          <h1 className="text-3xl font-extrabold text-white tracking-tight">{user.displayName || 'Scholar'}</h1>
          <p className="text-gray-400 font-medium flex items-center gap-2 mt-2">
            <Mail className="w-4 h-4" />
            {user.email}
          </p>
          <div className="flex items-center gap-2 mt-4 px-4 py-1.5 bg-indigo-600/10 border border-indigo-600/20 rounded-full text-indigo-400 text-xs font-bold uppercase tracking-widest">
            <Shield className="w-4 h-4 fill-indigo-400/20" />
            Elite Student Plan
          </div>
        </div>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className="md:col-span-1 space-y-6">
          <section className="space-y-4">
            <h2 className="text-sm font-black text-gray-500 uppercase tracking-widest ml-1">Learning Stats</h2>
            <Card variant="glass" className="space-y-6">
              {[
                { label: "Study Streak", value: "7 Days", icon: Flame, color: "text-orange-500" },
                { label: "Knowledge Rank", value: "Expert", icon: Trophy, color: "text-yellow-500" },
                { label: "Total Questions", value: "1,240", icon: Target, color: "text-indigo-500" },
                { label: "Hours Active", value: "48.2", icon: Clock, color: "text-green-500" },
              ].map((stat, i) => (
                <div key={i} className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <stat.icon className={`w-4 h-4 ${stat.color}`} />
                    <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">{stat.label}</span>
                  </div>
                  <span className="text-sm font-black text-white">{stat.value}</span>
                </div>
              ))}
            </Card>
          </section>

          <section className="space-y-4">
            <h2 className="text-sm font-black text-gray-500 uppercase tracking-widest ml-1">Daily Discipline</h2>
            <Card variant="solid" className="border-indigo-600/20">
              <div className="h-32 flex items-end justify-between gap-1">
                {[45, 80, 60, 90, 40, 100, 70].map((h, i) => (
                  <motion.div 
                    key={i}
                    initial={{ height: 0 }}
                    animate={{ height: `${h}%` }}
                    className="w-full bg-indigo-500/30 border border-indigo-500/20 rounded-t-sm"
                  />
                ))}
              </div>
              <div className="flex justify-between mt-2 text-[8px] font-bold text-gray-600 uppercase tracking-widest px-1">
                <span>Mon</span>
                <span>Sun</span>
              </div>
            </Card>
          </section>
        </div>

        <div className="md:col-span-2 space-y-6">
          <section className="space-y-4">
            <h2 className="text-sm font-black text-gray-500 uppercase tracking-widest ml-1">Profile Control</h2>
            <Card variant="glass" padding="lg">
              <form onSubmit={handleUpdate} className="space-y-6">
                <div className="space-y-2">
                  <label className="text-xs font-bold text-gray-400 uppercase tracking-widest ml-1">Full Identity Name</label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500" />
                    <input
                      type="text"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      className="w-full pl-11 pr-4 py-3.5 bg-white/5 border border-white/5 rounded-2xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50 text-white font-medium"
                    />
                  </div>
                </div>
                
                <div className="flex items-center justify-between pt-4">
                  <p className="text-xs text-gray-500 max-w-[200px]">Update your public name used for rankings and community.</p>
                  <button
                    type="submit"
                    disabled={loading}
                    className="px-8 py-3 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-black uppercase tracking-[0.2em] rounded-xl transition-all shadow-lg shadow-indigo-500/20"
                  >
                    {loading ? <Loader2 className="w-4 h-4 animate-spin mx-auto" /> : "Sync Changes"}
                  </button>
                </div>
              </form>
            </Card>
          </section>

          <section className="space-y-4">
            <h2 className="text-sm font-black text-gray-500 uppercase tracking-widest ml-1">Security & Access</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[
                { title: "Subscriptions", desc: "Manage monthly billing", icon: CreditCard, color: "text-blue-400" },
                { title: "Connected Devices", desc: "View active sessions", icon: Shield, color: "text-red-400" },
                { title: "Export Data", desc: "Download study logs", icon: BookOpen, color: "text-indigo-400" },
                { title: "Preference Labs", desc: "Experimental UI features", icon: Settings, color: "text-green-400" },
              ].map((item, i) => (
                <Card key={i} variant="outline" padding="md" className="cursor-pointer hover:border-white/20 transition-all group">
                  <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-lg bg-white/5 group-hover:scale-110 transition-transform ${item.color}`}>
                      <item.icon className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-xs font-bold text-white group-hover:text-indigo-400 transition-colors uppercase tracking-widest">{item.title}</h3>
                      <p className="text-[10px] text-gray-500 mt-0.5">{item.desc}</p>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

const Loader2 = ({ className }: { className?: string }) => (
  <svg className={className} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 12a9 9 0 1 1-6.219-8.56" />
  </svg>
);
