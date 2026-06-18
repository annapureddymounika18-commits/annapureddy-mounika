import React, { useState, useEffect } from "react";
import { 
  Play, Terminal, Code2, Copy, 
  Trash2, Download, Settings, ChevronDown,
  Cpu, Zap, CheckCircle2, AlertCircle, Loader2,
  Database, Braces, Hash
} from "lucide-react";
import { motion } from "motion/react";
import { Card } from "../components/Card";
import Editor from "react-simple-code-editor";
import { highlight, languages } from "prismjs";
import "prismjs/components/prism-python";
import "prismjs/components/prism-sql";
import "prismjs/components/prism-clike";
import "prismjs/components/prism-javascript";
import "prismjs/themes/prism-tomorrow.css";

const languages_list = [
  { id: "python", name: "Python", icon: Hash, prism: languages.python },
  { id: "sql", name: "SQL", icon: Database, prism: languages.sql },
  { id: "cpp", name: "C++", icon: Braces, prism: languages.clike },
  { id: "java", name: "Java", icon: Braces, prism: languages.clike },
  { id: "c", name: "C", icon: Braces, prism: languages.clike },
];

export default function CodeCompiler() {
  const [lang, setLang] = useState(languages_list[0]);
  const [code, setCode] = useState("def solve():\n    print(\"Mastering mouNova AI...\")\n\nsolve()");
  const [output, setOutput] = useState("");
  const [running, setRunning] = useState(false);
  const [history, setHistory] = useState<any[]>([]);

  const handleRun = () => {
    setRunning(true);
    setOutput("");
    
    // Simulating execution
    setTimeout(() => {
      if (lang.id === "python") {
        setOutput("> Mastering mouNova AI...\n\n[Execution Success]\nProcess finished with exit code 0");
      } else if (lang.id === "sql") {
        setOutput("Rows affected: 0\nNo results returned for empty database.");
      } else {
        setOutput(`[Compiling ${lang.name}...]\nDone.\nOutput: Hello from mouNova AI!`);
      }
      setHistory(h => [{ lang: lang.name, timestamp: new Date(), status: "success" }, ...h]);
      setRunning(false);
    }, 1500);
  };

  return (
    <div className="p-8 max-w-7xl mx-auto h-[calc(100vh-2rem)] flex flex-col gap-6">
      <header className="flex items-center justify-between border-b border-white/5 pb-4">
        <div className="flex items-center gap-4">
          <div className="w-10 h-10 bg-indigo-600/10 rounded-xl flex items-center justify-center border border-indigo-500/20">
            <Terminal className="w-6 h-6 text-indigo-400" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white tracking-tight">Code <span className="text-indigo-400">Lab</span></h1>
            <p className="text-xs text-gray-400 font-medium">Cloud Environment Sandbox</p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 bg-white/5 p-1 rounded-xl border border-white/5">
            {languages_list.map((l) => (
              <button
                key={l.id}
                onClick={() => {
                  setLang(l);
                  if (l.id === 'sql') setCode("SELECT * FROM students WHERE grade = 'A';");
                  else if (l.id === 'python') setCode("def solve():\n    print(\"Hello World\")\n\nsolve()");
                  else setCode("// Write your " + l.name + " code here\n#include <iostream>\nint main() {\n    return 0;\n}");
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all uppercase tracking-wider ${
                  lang.id === l.id ? "bg-indigo-600 text-white shadow-lg" : "text-gray-500 hover:text-white"
                }`}
              >
                {l.name}
              </button>
            ))}
          </div>

          <button
            onClick={handleRun}
            disabled={running}
            className="flex items-center gap-2 px-6 py-2.5 bg-green-600 hover:bg-green-500 text-white rounded-xl font-bold transition-all shadow-lg shadow-green-500/20 disabled:opacity-50"
          >
            {running ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4 fill-white" />}
            <span>{running ? "Executing" : "Run Code"}</span>
          </button>
        </div>
      </header>

      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 flex flex-col gap-4">
          <Card variant="glass" padding="none" className="flex-1 flex flex-col border-white/10 group min-h-[400px]">
            <div className="p-3 bg-white/5 flex items-center justify-between border-b border-white/5">
              <div className="flex items-center gap-2">
                <lang.icon className="w-4 h-4 text-indigo-400" />
                <span className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">{lang.name} Editor</span>
              </div>
              <div className="flex gap-2">
                <button className="p-1.5 hover:bg-white/5 rounded transition-colors text-gray-500 hover:text-white" title="Copy">
                  <Copy className="w-3.5 h-3.5" />
                </button>
                <button className="p-1.5 hover:bg-white/5 rounded transition-colors text-gray-500 hover:text-white" title="Download">
                  <Download className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
            <div className="flex-1 overflow-auto custom-scrollbar bg-[#050507]">
              <Editor
                value={code}
                onValueChange={code => setCode(code)}
                highlight={code => highlight(code, lang.prism, lang.id)}
                padding={24}
                className="font-mono text-sm leading-relaxed min-h-full"
                style={{
                  fontFamily: '"JetBrains Mono", "Fira Code", monospace',
                  color: "#cbd5e1"
                }}
              />
            </div>
            <div className="p-2 border-t border-white/5 bg-[#0a0a0c] flex items-center justify-between">
              <span className="text-[10px] text-gray-600 font-bold ml-2">UTF-8 • Line 1, Col 1</span>
              <div className="flex items-center gap-3 text-[10px] text-indigo-400/50 uppercase font-black tracking-widest mr-2">
                <Zap className="w-3 h-3" />
                mouNova AI VM Ready
              </div>
            </div>
          </Card>
        </div>

        <div className="flex flex-col gap-6 h-full">
          <Card variant="solid" padding="none" className="flex-1 flex flex-col border-white/10 bg-[#020203]">
            <div className="p-3 bg-white/5 flex items-center justify-between border-b border-white/5">
              <div className="flex items-center gap-2">
                <Terminal className="w-3.5 h-3.5 text-green-400" />
                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Compiler Output</span>
              </div>
              <button 
                onClick={() => setOutput("")}
                className="p-1.5 hover:bg-white/5 rounded transition-colors text-gray-500 hover:text-white" 
                title="Clear Terminal"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="flex-1 p-5 font-mono text-xs leading-relaxed overflow-auto custom-scrollbar">
              {output ? (
                <pre className="text-gray-300">{output}</pre>
              ) : (
                <div className="h-full flex flex-col items-center justify-center text-center opacity-30 select-none">
                  <Cpu className="w-12 h-12 mb-4" />
                  <p>Awaiting execution results...</p>
                </div>
              )}
            </div>
          </Card>

          <Card variant="glass" padding="md" className="h-48 flex flex-col border-white/10">
            <h3 className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-4 flex items-center gap-2">
              <History className="w-4 h-4" />
              Runtime History
            </h3>
            <div className="flex-1 overflow-auto custom-scrollbar space-y-2">
              {history.length > 0 ? history.map((item, i) => (
                <div key={i} className="flex items-center justify-between p-2 rounded bg-white/5 text-[10px]">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-3 h-3 text-green-500" />
                    <span className="text-gray-300 font-bold">{item.lang}</span>
                  </div>
                  <span className="text-gray-600">{new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                </div>
              )) : (
                <p className="text-[10px] text-gray-600 text-center mt-4 italic">No history yet.</p>
              )}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

const History = ({ className }: { className?: string }) => (
  <svg className={className} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
    <path d="M3 3v5h5" />
    <path d="M12 7v5l4 2" />
  </svg>
);
