import React from 'react';
import { Sparkles, CheckCircle2, ShieldCheck, HeartPulse, HardDrive, Laptop } from 'lucide-react';

export const AboutPanel: React.FC = () => {
  return (
    <div className="space-y-6 max-w-4xl mx-auto animate-fadeIn">
      {/* Decorative Brand Header */}
      <div className="relative overflow-hidden bg-gradient-to-br from-zinc-900 to-black border border-white/5 rounded-3xl p-8 lg:p-10 space-y-6">
        {/* Glow Effects */}
        <div className="absolute -top-32 -right-32 w-80 h-80 bg-amber-500/10 blur-[100px] rounded-full"></div>
        <div className="absolute -bottom-32 -left-32 w-80 h-80 bg-rose-500/5 blur-[100px] rounded-full"></div>

        <div className="space-y-2 relative z-10">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/20 text-[10px] uppercase font-mono tracking-widest text-amber-400 font-bold">
            <HeartPulse className="w-3.5 h-3.5" />
            Designed for Academic & Career Resilience
          </div>
          <h2 className="text-3xl font-light text-white tracking-tight">
            Last-Minute <span className="font-semibold text-amber-400">Life Saver</span>
          </h2>
          <p className="text-sm text-slate-400 leading-relaxed font-light max-w-2xl">
            A real-time cognitive companion crafted to rescue high-stress individuals facing crushing deadlines. Rather than generating simple, static checklists, our core engine uses custom-tailored scheduling parameters to secure safe resting slots and build focused study environments.
          </p>
        </div>
      </div>

      {/* Bento Grid Features */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-[#0b0b11] border border-white/5 rounded-3xl p-6 space-y-3">
          <div className="w-8 h-8 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
            <Sparkles className="w-4.5 h-4.5" />
          </div>
          <h3 className="text-sm font-semibold text-white">Task Priority Calculation</h3>
          <p className="text-xs text-slate-400 font-light leading-relaxed">
            Standard task lists treat all items as uniform cards. Lifesaver's Task Priority List introduces real-time calculated priority indexing based on dynamic remaining-time calculations to prevent late submission disasters.
          </p>
        </div>

        <div className="bg-[#0b0b11] border border-white/5 rounded-3xl p-6 space-y-3">
          <div className="w-8 h-8 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
            <ShieldCheck className="w-4.5 h-4.5" />
          </div>
          <h3 className="text-sm font-semibold text-white">Routine-Interwoven Calibrations</h3>
          <p className="text-xs text-slate-400 font-light leading-relaxed">
            Avoid extreme cram sessions. The applet automatically checks your routine constraints (meals, sleep, travel buffers) and spaces tasks gracefully to maintain healthy heart and mind habits.
          </p>
        </div>
      </div>

      {/* Technical Specifications Card */}
      <div className="bg-black/20 border border-white/5 rounded-3xl p-6 space-y-4">
        <h3 className="text-xs font-semibold uppercase tracking-widest text-slate-400 flex items-center gap-2">
          <Laptop className="w-4 h-4 text-amber-500" />
          Technical Architecture Specs
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="p-4 bg-zinc-900/50 rounded-2xl border border-white/5">
            <span className="text-[10px] font-mono text-slate-500 uppercase tracking-wider block mb-1">Framework</span>
            <span className="text-xs font-semibold text-slate-200">React 18 + Vite</span>
          </div>
          <div className="p-4 bg-zinc-900/50 rounded-2xl border border-white/5">
            <span className="text-[10px] font-mono text-slate-500 uppercase tracking-wider block mb-1">Styling</span>
            <span className="text-xs font-semibold text-slate-200">Tailwind CSS</span>
          </div>
          <div className="p-4 bg-zinc-900/50 rounded-2xl border border-white/5">
            <span className="text-[10px] font-mono text-slate-500 uppercase tracking-wider block mb-1">Language</span>
            <span className="text-xs font-semibold text-slate-200">TypeScript 5</span>
          </div>
          <div className="p-4 bg-zinc-900/50 rounded-2xl border border-white/5">
            <span className="text-[10px] font-mono text-slate-500 uppercase tracking-wider block mb-1">AI Orchestration</span>
            <span className="text-xs font-semibold text-slate-200">Google Gemini</span>
          </div>
        </div>
      </div>

      {/* Development & Design Philosophy */}
      <div className="bg-[#0b0b11] border border-white/5 rounded-3xl p-6 space-y-3">
        <h3 className="text-xs font-semibold uppercase tracking-widest text-slate-400">Craftsmanship & Focus</h3>
        <p className="text-xs text-slate-400 leading-relaxed font-light">
          This system was built with zero clutter, zero telemetry noise, and maximum aesthetic coherence. The interface draws inspiration from elegant off-white ambient themes, premium dark workspaces, and smooth responsive transitions.
        </p>
        <div className="flex flex-wrap gap-2 pt-2">
          {["Offline Persistence", "Responsive Touch Targets", "Atmospheric Amber Glows", "High-Contrast Colors"].map((tag, idx) => (
            <span key={idx} className="text-[9px] font-mono uppercase tracking-wider px-2.5 py-1 bg-white/5 border border-white/5 rounded text-slate-400">
              {tag}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
};
