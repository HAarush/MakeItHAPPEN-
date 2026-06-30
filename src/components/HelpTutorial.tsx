import React, { useState } from 'react';
import { Compass, Calendar, Sparkles, Mic, Sliders, CheckCircle, BookOpen, Clock, AlertCircle } from 'lucide-react';

interface HelpTutorialProps {
  setMainTab: (tab: 'focus' | 'calendar' | 'copilot' | 'assistant' | 'settings' | 'help' | 'about') => void;
}

export const HelpTutorial: React.FC<HelpTutorialProps> = ({ setMainTab }) => {
  const [activeStep, setActiveStep] = useState<number>(0);

  const steps = [
    {
      title: "1. Add Tasks to your 'Task Priority List'",
      icon: Compass,
      desc: "Begin by inputting your upcoming assignments, exams, or projects. Give each item an estimated duration (hours needed) and set an exact date/time deadline. This forms the bedrock of your schedule.",
      tips: [
        "Be realistic about the hours required for complex work.",
        "Categorize your tasks (Coding, Exam Prep, Writing, Math) to unlock tailored AI outline toolkits."
      ]
    },
    {
      title: "2. Trigger AI Prioritization",
      icon: Sparkles,
      desc: "Click the 'AI PRIORITIZE' button on the board. The local assistant will instantly analyze the remaining time, calculate precise priority scores, highlight tasks in critical 'panic windows' (under 18 hours), and order them optimally.",
      tips: [
        "Re-run indexing whenever you add new tasks or as deadlines draw closer.",
        "Tasks in the red panic zone will pulse to emphasize their urgency."
      ]
    },
    {
      title: "3. Configure Your Daily Routine",
      icon: Sliders,
      desc: "Navigate to the Settings or Calendar view to enter your routine guidelines: wake up/sleep times, workspace hours, transit duration, and scheduled meals.",
      tips: [
        "The routine dictates safe buffers where the app will never schedule academic tasks.",
        "Transit times and meal blocks are blocked automatically to prevent cram burnout."
      ]
    },
    {
      title: "4. Compute Your Routine Flow",
      icon: Calendar,
      desc: "Go to the Calendar tab and click 'Compute Routine Flow'. The system will generate an optimal day-by-day hourly schedule, weaving study blocks for your urgent tasks into your free slots.",
      tips: [
        "The calendar updates instantly when you modify routine limits.",
        "Hover over slots to verify which priority task is assigned to that hour."
      ]
    },
    {
      title: "5. Initiate High-Focus Pomodoro Blocks",
      icon: Clock,
      desc: "Select a task on the Priority List, click 'Start Focus Session', and let the ticking dynamic Pomodoro widget keep you grounded. Choose calming notification sounds to stay in the zone.",
      tips: [
        "Completing a task triggers celebration confetti and clears the focus timer automatically.",
        "You can toggle your active focus task at any time."
      ]
    },
    {
      title: "6. Consult Your Companion Chat",
      icon: Mic,
      desc: "Need immediate study outlines, extension email drafts, or a motivational chat? Hop over to the Companion Chat to talk to the local AI or generate quick templates based on your target work.",
      tips: [
        "Click the quick helper buttons in the action zone to get tailored layouts for your task's category.",
        "Click the microphone to record brief summaries or voice logs of your session."
      ]
    }
  ];

  return (
    <div className="space-y-6 max-w-4xl mx-auto animate-fadeIn">
      {/* Header card */}
      <div className="bg-gradient-to-r from-amber-500/10 to-transparent border border-amber-500/20 rounded-3xl p-6 lg:p-8 space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-amber-500/20 border border-amber-500/30 flex items-center justify-center text-amber-400">
            <BookOpen className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-white tracking-tight">Step-by-Step Interactive Tutorial</h2>
            <p className="text-xs text-slate-400 font-light">Learn how to leverage Last-Minute Life Saver to destroy procrastination and hit tight deadlines.</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
        {/* Progress List Sidebar */}
        <div className="md:col-span-5 space-y-2">
          <h3 className="text-[10px] font-mono uppercase tracking-widest text-slate-500 mb-3 px-1 font-bold">Tutorial Milestones</h3>
          {steps.map((step, idx) => {
            const Icon = step.icon;
            const isActive = activeStep === idx;
            return (
              <button
                key={idx}
                onClick={() => setActiveStep(idx)}
                className={`w-full text-left p-3.5 rounded-2xl border transition-all cursor-pointer flex items-center gap-3.5 ${
                  isActive
                    ? 'bg-amber-500/10 border-amber-500/30 text-amber-400 shadow-md'
                    : 'bg-white/[0.02] border-white/5 hover:bg-white/[0.04] text-slate-400 hover:text-slate-200'
                }`}
              >
                <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 border ${
                  isActive ? 'bg-amber-500/20 border-amber-500/30 text-amber-400' : 'bg-zinc-900 border-white/10 text-slate-500'
                }`}>
                  <Icon className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold tracking-tight truncate">{step.title}</p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Dynamic Detail Card */}
        <div className="md:col-span-7 bg-[#0b0b11] border border-white/5 rounded-3xl p-6 space-y-6">
          <div className="flex items-center justify-between">
            <span className="text-[9px] font-mono uppercase tracking-widest text-amber-400 bg-amber-500/10 border border-amber-500/20 px-2.5 py-0.5 rounded-full font-bold">
              Step {activeStep + 1} of {steps.length}
            </span>
            <div className="flex gap-1">
              <button
                disabled={activeStep === 0}
                onClick={() => setActiveStep(prev => prev - 1)}
                className="px-2.5 py-1 rounded bg-white/5 hover:bg-white/10 text-[10px] text-slate-300 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer font-mono"
              >
                Prev
              </button>
              <button
                disabled={activeStep === steps.length - 1}
                onClick={() => setActiveStep(prev => prev + 1)}
                className="px-2.5 py-1 rounded bg-white/5 hover:bg-white/10 text-[10px] text-slate-300 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer font-mono"
              >
                Next
              </button>
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="text-sm font-semibold text-white tracking-tight">
              {steps[activeStep].title}
            </h3>
            <p className="text-xs text-slate-300 leading-relaxed font-light">
              {steps[activeStep].desc}
            </p>
          </div>

          <div className="space-y-3 pt-3 border-t border-white/5">
            <h4 className="text-[10px] font-mono uppercase tracking-widest text-amber-500 flex items-center gap-1.5 font-bold">
              <AlertCircle className="w-3.5 h-3.5 text-amber-500" />
              Pro Tips & Strategy
            </h4>
            <ul className="space-y-2">
              {steps[activeStep].tips.map((tip, tIdx) => (
                <li key={tIdx} className="flex items-start gap-2 text-xs text-slate-400 font-light">
                  <CheckCircle className="w-3.5 h-3.5 text-amber-500/60 shrink-0 mt-0.5" />
                  <span>{tip}</span>
                </li>
              ))}
            </ul>
          </div>

          {activeStep === steps.length - 1 ? (
            <div className="pt-4 flex gap-3">
              <button
                onClick={() => setMainTab('focus')}
                className="flex-1 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-black text-xs font-semibold tracking-wide text-center cursor-pointer transition-all shadow-lg shadow-amber-500/10"
              >
                Let's Start: Go to Task Priority List
              </button>
            </div>
          ) : (
            <div className="pt-4">
              <button
                onClick={() => setActiveStep(prev => prev + 1)}
                className="w-full py-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-200 text-xs font-semibold cursor-pointer text-center transition-all"
              >
                Continue to Next Step
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Quick FAQ Accordion */}
      <div className="bg-[#0b0b11] border border-white/5 rounded-3xl p-6 space-y-4">
        <h3 className="text-xs font-semibold uppercase tracking-widest text-slate-400">Frequently Asked Questions</h3>
        <div className="space-y-3.5">
          <div className="p-4 bg-white/[0.01] rounded-2xl border border-white/5">
            <h4 className="text-xs font-semibold text-slate-200">How does the AI prioritizing index work?</h4>
            <p className="text-xs text-slate-400 font-light mt-1.5 leading-relaxed">
              Our scheduling engine uses a mathematical formulation taking into account the duration estimate, standard sleep schedule limits, and strict hours left until deadlines. It calculates a priority ratio so you know exactly which tasks demand immediate attention.
            </p>
          </div>
          <div className="p-4 bg-white/[0.01] rounded-2xl border border-white/5">
            <h4 className="text-xs font-semibold text-slate-200">Can I reset my completed task archive?</h4>
            <p className="text-xs text-slate-400 font-light mt-1.5 leading-relaxed">
              Yes! Completed tasks can be individual restored to pending, or purged forever by clicking the trash icon in the archive drawer.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
