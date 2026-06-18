import React, { useState, useEffect } from "react";
import { BrowserRouter, Routes, Route, Navigate, Link, useLocation } from "react-router-dom";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { auth, db, testFirestoreConnection } from "./lib/firebase";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { 
  Home, Search, Book, PenTool, Layout, FileText, 
  MessageSquare, History, Settings, LogOut, Code2, 
  Trophy, Bell, BookmarkIcon, GraduationCap, Menu, X, 
  BrainCircuit, Zap, Terminal, Mic2, MessageCircle,
  WifiOff, RefreshCcw
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

// Pages (will create these next)
import Dashboard from "./pages/Dashboard";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import TopicSearch from "./pages/TopicSearch";
import QuizView from "./pages/QuizView";
import Flashcards from "./pages/Flashcards";
import PYQPortal from "./pages/PYQPortal";
import CodeCompiler from "./pages/CodeCompiler";
import MentorChat from "./pages/MentorChat";
import Bookmarks from "./pages/Bookmarks";
import Reminders from "./pages/Reminders";
import Profile from "./pages/Profile";

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const SidebarLink = ({ to, icon: Icon, label, collapsed }: { to: string, icon: any, label: string, collapsed: boolean }) => {
  const location = useLocation();
  const isActive = location.pathname === to;

  return (
    <Link
      to={to}
      className={cn(
        "flex items-center gap-3 px-3 py-2 rounded-xl transition-all duration-200 group text-sm font-medium whitespace-nowrap",
        isActive 
          ? "bg-white/5 text-cyan-400" 
          : "text-slate-400 hover:text-white hover:bg-white/5"
      )}
    >
      <Icon className={cn("w-5 h-5 flex-shrink-0", isActive ? "text-cyan-400" : "group-hover:text-white")} />
      {!collapsed && <span>{label}</span>}
    </Link>
  );
};

const Navigation = ({ user, collapsed, setCollapsed }: { user: any, collapsed: boolean, setCollapsed: (v: boolean) => void }) => {
  const handleLogout = () => signOut(auth);

  return (
    <motion.aside
      initial={false}
      animate={{ width: collapsed ? 80 : 260 }}
      className="hidden md:flex flex-col h-screen border-r border-white/10 bg-[#09090b] sticky top-0 overflow-hidden"
    >
      <div className="p-6 flex items-center gap-3 border-b border-white/10 h-20">
        <div className="w-10 h-10 bg-cyan-500 rounded-xl flex items-center justify-center font-bold text-black text-xl">
          M
        </div>
        {!collapsed && <span className="font-bold text-lg tracking-tight text-white">mouNova AI</span>}
        <button 
          onClick={() => setCollapsed(!collapsed)}
          className="ml-auto p-1.5 rounded bg-white/5 text-slate-500 hover:text-white"
        >
          <Menu className="w-4 h-4" />
        </button>
      </div>

      <nav className="flex-1 p-4 space-y-1.5 overflow-y-auto custom-scrollbar">
        <div className="mb-4">
          {!collapsed && <p className="px-3 mb-2 text-[10px] font-bold text-slate-500 uppercase tracking-widest">Learning Core</p>}
          <SidebarLink to="/" icon={Home} label="Smart Dashboard" collapsed={collapsed} />
          <SidebarLink to="/profile" icon={GraduationCap} label="Academy Profile" collapsed={collapsed} />
        </div>

        <div className="mb-4">
          {!collapsed && <p className="px-3 mb-2 text-[10px] font-bold text-slate-500 uppercase tracking-widest">Tools</p>}
          <SidebarLink to="/search" icon={Search} label="Topic Search" collapsed={collapsed} />
          <SidebarLink to="/quiz" icon={Trophy} label="Quiz Generator" collapsed={collapsed} />
          <SidebarLink to="/flashcards" icon={Zap} label="Flashcard Engine" collapsed={collapsed} />
        </div>

        <div className="mb-4">
          {!collapsed && <p className="px-3 mb-2 text-[10px] font-bold text-slate-500 uppercase tracking-widest">Resources</p>}
          <SidebarLink to="/pyq" icon={FileText} label="PYQ Analyzer" collapsed={collapsed} />
          <SidebarLink to="/compiler" icon={Terminal} label="Code Compiler" collapsed={collapsed} />
          <SidebarLink to="/mentor" icon={MessageCircle} label="AI Study Mentor" collapsed={collapsed} />
        </div>

        <div>
          {!collapsed && <p className="px-3 mb-2 text-[10px] font-bold text-slate-500 uppercase tracking-widest">Saved</p>}
          <SidebarLink to="/bookmarks" icon={BookmarkIcon} label="Bookmarks" collapsed={collapsed} />
          <SidebarLink to="/reminders" icon={Bell} label="Exam Reminders" collapsed={collapsed} />
        </div>
      </nav>

      <div className="p-4 border-t border-white/10 space-y-2 bg-[#09090b]">
        {user && !collapsed && (
          <div className="flex items-center gap-3 px-3 py-2 mb-2">
            <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-cyan-500 to-blue-600 flex items-center justify-center text-white font-bold text-sm">
              {user.email?.[0].toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold text-white truncate">{user.displayName || 'Scholar'}</p>
              <p className="text-[10px] text-slate-500 truncate">{user.email}</p>
            </div>
          </div>
        )}
        <button
          onClick={handleLogout}
          className={cn(
            "flex items-center gap-3 w-full px-3 py-2 text-slate-400 hover:text-red-400 hover:bg-red-400/5 rounded-xl transition-all text-sm font-medium",
            collapsed && "justify-center"
          )}
        >
          <LogOut className="w-5 h-5 flex-shrink-0" />
          {!collapsed && <span>Sign Out</span>}
        </button>
      </div>
    </motion.aside>
  );
};

export default function App() {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [isOffline, setIsOffline] = useState(false);
  const [checkingConnection, setCheckingConnection] = useState(false);

  const checkConnection = async () => {
    setCheckingConnection(true);
    const connected = await testFirestoreConnection();
    setIsOffline(!connected);
    setCheckingConnection(false);
  };

  useEffect(() => {
    checkConnection();

    const unsubscribe = onAuthStateChanged(auth, async (u) => {
      if (u) {
        try {
          const userRef = doc(db, "users", u.uid);
          const userSnap = await getDoc(userRef);
          if (!userSnap.exists()) {
            await setDoc(userRef, {
              uid: u.uid,
              email: u.email,
              displayName: u.displayName || "",
              photoURL: u.photoURL || "",
              createdAt: new Date(),
              streak: 0,
              totalTimeSpent: 0,
              lastStudyDate: null
            });
          }
        } catch (e) {
          console.error("Failed to sync user data:", e);
          setIsOffline(true);
        }
        setUser(u);
      } else {
        setUser(null);
      }
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  if (loading) {
    return (
      <div className="h-screen w-full bg-[#09090b] flex flex-col items-center justify-center">
        <motion.div
          animate={{ scale: [1, 1.1, 1], rotate: 360 }}
          transition={{ duration: 2, repeat: Infinity }}
          className="w-12 h-12 border-4 border-cyan-500 border-t-transparent rounded-full mb-4"
        />
        <p className="text-cyan-400 font-medium animate-pulse uppercase tracking-widest text-xs">Initializing mouNova AI...</p>
      </div>
    );
  }

  return (
    <BrowserRouter>
      <div className="flex min-h-screen bg-[#020617] text-slate-200 selection:bg-cyan-500/30 selection:text-cyan-200">
        {user && (
          <Navigation 
            user={user} 
            collapsed={sidebarCollapsed} 
            setCollapsed={setSidebarCollapsed} 
          />
        )}
        
        <main className="flex-1 relative overflow-x-hidden">
          {isOffline && (
            <div className="absolute top-4 left-4 right-4 z-50">
              <motion.div
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-red-500/10 border border-red-500/20 backdrop-blur-md rounded-xl p-4 flex items-center justify-between shadow-2xl"
              >
                <div className="flex items-center gap-3 text-red-400">
                  <div className="w-10 h-10 bg-red-500/20 rounded-xl flex items-center justify-center">
                    <WifiOff className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold">Cloud Connection Lost</h4>
                    <p className="text-[10px] opacity-70">mouNova AI is currently unable to reach the study servers. Learning data will not sync.</p>
                  </div>
                </div>
                <button
                  onClick={checkConnection}
                  disabled={checkingConnection}
                  className="px-4 py-2 bg-red-500/20 hover:bg-red-500/30 text-red-400 rounded-lg text-xs font-bold flex items-center gap-2 transition-colors disabled:opacity-50"
                >
                  <RefreshCcw className={cn("w-3 h-3", checkingConnection && "animate-spin")} />
                  {checkingConnection ? 'Reconnecting...' : 'Try Again'}
                </button>
              </motion.div>
            </div>
          )}
          <Routes>
            <Route path="/" element={user ? <Dashboard user={user} /> : <Navigate to="/login" />} />
            <Route path="/login" element={!user ? <Login /> : <Navigate to="/" />} />
            <Route path="/signup" element={!user ? <Signup /> : <Navigate to="/" />} />
            <Route path="/search" element={user ? <TopicSearch /> : <Navigate to="/login" />} />
            <Route path="/quiz" element={user ? <QuizView /> : <Navigate to="/login" />} />
            <Route path="/flashcards" element={user ? <Flashcards /> : <Navigate to="/login" />} />
            <Route path="/pyq" element={user ? <PYQPortal /> : <Navigate to="/login" />} />
            <Route path="/compiler" element={user ? <CodeCompiler /> : <Navigate to="/login" />} />
            <Route path="/mentor" element={user ? <MentorChat /> : <Navigate to="/login" />} />
            <Route path="/bookmarks" element={user ? <Bookmarks /> : <Navigate to="/login" />} />
            <Route path="/reminders" element={user ? <Reminders /> : <Navigate to="/login" />} />
            <Route path="/profile" element={user ? <Profile user={user} /> : <Navigate to="/login" />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}
