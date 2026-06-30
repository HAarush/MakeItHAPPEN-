import React, { useState } from 'react';
import { Sparkles, AlertTriangle, Trash2, Droplet, Wind, Mail } from 'lucide-react';
import { Task, Recommendation, Habit } from '../types';

interface AIRecommendationsHabitsProps {
  tasks: Task[];
  recommendations: Recommendation[];
  onApproveRecommendation: (rec: Recommendation) => void;
  habits: Habit[];
  onAddHabit: (habitData: { title: string; purpose: string; icon: string }) => void;
  onToggleHabit: (habit: Habit) => void;
  onDeleteHabit: (id: string) => void;
}

export const AIRecommendationsHabits: React.FC<AIRecommendationsHabitsProps> = ({
  tasks,
  recommendations,
  onApproveRecommendation,
  habits,
  onAddHabit,
  onToggleHabit,
  onDeleteHabit,
}) => {
  const [showHabitForm, setShowHabitForm] = useState(false);
  const [habitTitle, setHabitTitle] = useState('');
  const [habitPurpose, setHabitPurpose] = useState('');
  const [habitIcon, setHabitIcon] = useState('Droplet');

  const handleSubmitHabit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!habitTitle.trim()) return;
    onAddHabit({
      title: habitTitle,
      purpose: habitPurpose,
      icon: habitIcon,
    });
    setHabitTitle('');
    setHabitPurpose('');
    setHabitIcon('Droplet');
    setShowHabitForm(false);
  };

  // Compute tasks requiring immediate triage
  const pendingCriticalTasks = tasks.filter(t => t.status !== 'completed' && (t.priority === 'critical' || t.priority === 'high'));

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      {/* Left Column (6 cols): High Priority Tasks & Daily Habits */}
      <div className="xl:col-span-6 space-y-6">
        
        {/* Urgency Radar Strip */}
        <div className="bg-black/20 border border-white/5 rounded-3xl p-6 shadow-xl">
          <h3 className="text-xs font-semibold uppercase tracking-widest text-slate-400 mb-3 flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5 text-rose-500" />
            High Priority Tasks
          </h3>
          <div className="space-y-2.5">
            {pendingCriticalTasks.length === 0 ? (
              <div className="p-3 bg-emerald-500/5 border border-emerald-500/10 rounded-2xl flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                <span className="text-[10px] uppercase font-mono tracking-wider text-emerald-400">0 critical tasks pending</span>
              </div>
            ) : (
              pendingCriticalTasks.slice(0, 3).map((task) => (
                <div key={task.id} className="p-3.5 bg-rose-500/5 border border-rose-500/10 rounded-2xl flex items-center justify-between gap-4">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-ping"></span>
                    <p className="text-xs font-semibold text-slate-200 truncate">{task.title}</p>
                  </div>
                  <span className="text-[10px] font-mono font-bold text-rose-400 shrink-0 uppercase">CRITICAL</span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Daily Habits */}
        <div className="bg-[#0b0b11] border border-white/5 rounded-3xl p-6 space-y-4 shadow-xl">
          <div className="flex justify-between items-center">
            <h3 className="text-xs font-semibold uppercase tracking-widest text-slate-400">Daily Habits</h3>
            <button
              onClick={() => setShowHabitForm(!showHabitForm)}
              className="text-amber-500 hover:text-amber-400 text-xs font-mono transition-colors cursor-pointer"
            >
              + Add Habit
            </button>
          </div>

          {/* Inline Habit Form */}
          {showHabitForm && (
            <form onSubmit={handleSubmitHabit} className="bg-black/60 border border-white/10 p-3 rounded-xl space-y-2 animate-fadeIn">
              <input
                type="text"
                required
                placeholder="Drinking water, 5 min stretch..."
                value={habitTitle}
                onChange={(e) => setHabitTitle(e.target.value)}
                className="w-full bg-[#0a0a0e] border border-white/5 rounded-lg px-2.5 py-1 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-amber-500/40"
              />
              <input
                type="text"
                placeholder="Purpose: E.g., Drink water, stay focused..."
                value={habitPurpose}
                onChange={(e) => setHabitPurpose(e.target.value)}
                className="w-full bg-[#0a0a0e] border border-white/5 rounded-lg px-2.5 py-1 text-xs text-slate-300 placeholder-slate-600 focus:outline-none focus:border-amber-500/40"
              />
              <div className="flex justify-between items-center pt-1">
                <select
                  value={habitIcon}
                  onChange={(e) => setHabitIcon(e.target.value)}
                  className="bg-[#0a0a0e] border border-white/5 rounded px-1.5 py-0.5 text-[10px] text-slate-400 focus:outline-none"
                >
                  <option value="Droplet">Droplet Icon</option>
                  <option value="Wind">Wind Icon</option>
                  <option value="Mail">Inbox Icon</option>
                </select>
                <div className="flex gap-1.5">
                  <button type="button" onClick={() => setShowHabitForm(false)} className="text-[10px] text-slate-500">Cancel</button>
                  <button type="submit" className="px-2.5 py-0.5 bg-amber-500 text-black text-[10px] rounded font-semibold cursor-pointer">Save</button>
                </div>
              </div>
            </form>
          )}

          <div className="space-y-2.5">
            {habits.length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-4">No habits defined. Add some tasks to keep you grounded during the day.</p>
            ) : (
              habits.map((habit) => (
                <div key={habit.id} className="p-3 bg-white/5 border border-white/5 rounded-2xl flex items-center justify-between gap-2 group relative">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <button
                      onClick={() => onToggleHabit(habit)}
                      className={`w-8 h-8 rounded-xl flex items-center justify-center border transition-all cursor-pointer ${
                        habit.completedToday
                          ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400 shadow-[0_0_8px_rgba(16,185,129,0.1)]'
                          : 'bg-black/20 border-white/5 text-slate-500 hover:text-slate-300'
                      }`}
                    >
                      {habit.icon === 'Droplet' ? <Droplet className="w-4 h-4" /> :
                       habit.icon === 'Wind' ? <Wind className="w-4 h-4" /> :
                       <Mail className="w-4 h-4" />}
                    </button>
                    <div className="min-w-0">
                      <p className={`text-xs font-semibold ${habit.completedToday ? 'text-slate-500 line-through' : 'text-white'} truncate`}>{habit.title}</p>
                      <p className="text-[10px] text-slate-500 truncate mt-0.5">{habit.purpose}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <div className="text-right">
                      <span className="text-[10px] font-mono text-amber-400 font-bold">Streak</span>
                      <p className="text-xs font-mono text-slate-300 font-semibold">{habit.streak}d</p>
                    </div>
                    
                    <button
                      onClick={() => onDeleteHabit(habit.id)}
                      className="text-slate-700 hover:text-rose-400 opacity-0 group-hover:opacity-100 p-1 rounded transition-opacity cursor-pointer"
                      title="Delete Habit"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Consistency Matrix */}
          <div className="pt-4 border-t border-white/5">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] font-semibold uppercase tracking-widest text-slate-500">Weekly Habit Consistency</span>
              <span className="text-[10px] text-amber-400 font-mono">Consistency Matrix</span>
            </div>
            <div className="flex gap-1">
              <div className="h-6 w-full rounded bg-amber-500/40"></div>
              <div className="h-6 w-full rounded bg-amber-500/60"></div>
              <div className="h-6 w-full rounded bg-amber-500"></div>
              <div className="h-6 w-full rounded bg-amber-500"></div>
              <div className="h-6 w-full rounded bg-amber-500/20 border border-white/5"></div>
              <div className="h-6 w-full rounded bg-amber-500/20 border border-white/5"></div>
              <div className="h-6 w-full rounded bg-amber-500/20 border border-white/5"></div>
            </div>
          </div>
        </div>
      </div>

      {/* Right Column (6 cols): Proactive Recommendations */}
      <div className="xl:col-span-6 space-y-6">
        <div className="bg-black/20 border border-white/5 rounded-3xl p-6 space-y-4 shadow-xl">
          <div className="flex justify-between items-center border-b border-white/5 pb-2">
            <h3 className="text-xs font-semibold uppercase tracking-widest text-slate-400 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              AI Recommendations
            </h3>
            <span className="text-[10px] font-mono text-slate-500 uppercase">Smart Assistant</span>
          </div>

          <div className="space-y-3">
            {recommendations.slice(0, 8).map((rec) => (
              <div key={rec.id} className={`p-4 border rounded-2xl flex flex-col gap-2 relative overflow-hidden ${rec.type === 'recurrence' ? 'bg-amber-500/[0.04] border-amber-500/20' : 'bg-white/5 border-white/10'}`}>
                {rec.impact === 'high' && (
                  <div className={`absolute right-2 top-2 px-1.5 py-0.5 rounded font-mono text-[8px] uppercase font-bold tracking-wider ${rec.type === 'recurrence' ? 'bg-amber-500/20 text-amber-300' : 'bg-amber-500/10 text-amber-400'}`}>
                    {rec.type === 'recurrence' ? '⭐ AI Automator' : 'High Impact'}
                  </div>
                )}
                <div>
                  <p className="text-xs text-white font-semibold flex items-center gap-1">
                    <Sparkles className={`w-3.5 h-3.5 shrink-0 ${rec.type === 'recurrence' ? 'text-amber-300 animate-pulse' : 'text-amber-400'}`} />
                    {rec.title}
                  </p>
                  <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">
                    {rec.description}
                  </p>
                </div>
                <div className="flex justify-end pt-1">
                  <button
                    onClick={() => onApproveRecommendation(rec)}
                    className={`text-[9px] uppercase font-bold px-2.5 py-1 rounded transition-colors cursor-pointer border ${
                      rec.type === 'recurrence'
                        ? 'bg-amber-500 text-black border-amber-400 hover:bg-amber-400'
                        : 'text-amber-400 hover:text-white border-amber-400/30 hover:border-amber-400'
                    }`}
                  >
                    {rec.type === 'recurrence' ? '🔄 Schedule Recurrence' : 'Accept Recommendation'}
                  </button>
                </div>
              </div>
            ))}
            {recommendations.length === 0 && (
              <p className="text-xs text-slate-500 text-center py-6">No recommendations yet. Save tasks or click AI PRIORITIZE above.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
