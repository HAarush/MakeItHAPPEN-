import React, { useState } from 'react';
import { Sparkles, Plus, Calendar, Clock, CheckCircle2, Circle, Trash2, Play, Pause, RotateCcw, Flag, Hourglass, X } from 'lucide-react';
import { Task } from '../types';

interface CommitmentsBoardProps {
  tasks: Task[];
  selectedTask: Task | null;
  setSelectedTask: (task: Task | null) => void;
  isPrioritizing: boolean;
  triggerAIPrioritization: () => void;
  categories: string[];
  setCategories: React.Dispatch<React.SetStateAction<string[]>>;
  hideCompleted: boolean;
  setHideCompleted: (hide: boolean) => void;
  onAddTask: (taskData: {
    title: string;
    description: string;
    deadline: string;
    estimatedHours: number;
    priority: Task['priority'];
    category: string;
    recurrence?: Task['recurrence'];
    recurrenceInterval?: number;
  }) => void;
  onDeleteTask: (id: string) => void;
  onUpdateTask: (id: string, updates: Partial<Task>) => void;
  getHoursLeft: (deadlineStr: string) => number;
  formatCountdown: (deadlineStr: string) => string;
  getCategoryColor: (cat: string) => string;
  
  // Timer props
  timerTask: Task | null;
  setTimerTask: (task: Task | null) => void;
  timerSeconds: number;
  setTimerSeconds: React.Dispatch<React.SetStateAction<number>>;
  timerActive: boolean;
  setTimerActive: (active: boolean) => void;
  pomodoroFocus?: number;
  timerMode?: 'timer' | 'pomodoro' | 'stopwatch';
  setTimerMode?: (mode: 'timer' | 'pomodoro' | 'stopwatch') => void;
  pomodoroSession?: 'focus' | 'short_break' | 'long_break';
  setPomodoroSession?: (session: 'focus' | 'short_break' | 'long_break') => void;
  pomodoroBreak?: number;
}

export const CommitmentsBoard: React.FC<CommitmentsBoardProps> = ({
  tasks,
  selectedTask,
  setSelectedTask,
  isPrioritizing,
  triggerAIPrioritization,
  categories,
  setCategories,
  hideCompleted,
  setHideCompleted,
  onAddTask,
  onDeleteTask,
  onUpdateTask,
  getHoursLeft,
  formatCountdown,
  getCategoryColor,
  timerTask,
  setTimerTask,
  timerSeconds,
  setTimerSeconds,
  timerActive,
  setTimerActive,
  pomodoroFocus = 25,
  timerMode = 'timer',
  setTimerMode = (_mode: 'timer' | 'pomodoro' | 'stopwatch') => {},
  pomodoroSession = 'focus',
  setPomodoroSession = (_session: 'focus' | 'short_break' | 'long_break') => {},
  pomodoroBreak = 5,
}) => {
  const [showAddForm, setShowAddForm] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [newDeadlineDate, setNewDeadlineDate] = useState('');
  const [newDeadlineTime, setNewDeadlineTime] = useState('');
  const [newHours, setNewHours] = useState('2.0');
  const [newPriority, setNewPriority] = useState<Task['priority']>('high');
  const [newRecurrence, setNewRecurrence] = useState<Task['recurrence']>('none');
  const [newRecurrenceInterval, setNewRecurrenceInterval] = useState<number>(1);
  const [newCategory, setNewCategory] = useState('Assignment');
  const [showAddCategory, setShowAddCategory] = useState(false);
  const [customCategoryName, setCustomCategoryName] = useState('');
  const [customMinutes, setCustomMinutes] = useState(25);
  const [stopwatchLaps, setStopwatchLaps] = useState<number[]>([]);

  const handleAddCustomCategory = () => {
    const trimmed = customCategoryName.trim();
    if (trimmed && !categories.includes(trimmed)) {
      setCategories(prev => [...prev, trimmed]);
      setNewCategory(trimmed);
      setCustomCategoryName('');
      setShowAddCategory(false);
    }
  };

  const applyDeadlinePreset = (preset: '2h' | 'tonight' | 'tomorrow' | '3days') => {
    const target = new Date();
    if (preset === '2h') {
      target.setHours(target.getHours() + 2);
    } else if (preset === 'tonight') {
      target.setHours(20, 0, 0, 0);
    } else if (preset === 'tomorrow') {
      target.setDate(target.getDate() + 1);
      target.setHours(17, 0, 0, 0);
    } else if (preset === '3days') {
      target.setDate(target.getDate() + 3);
      target.setHours(17, 0, 0, 0);
    }

    const year = target.getFullYear();
    const month = String(target.getMonth() + 1).padStart(2, '0');
    const day = String(target.getDate()).padStart(2, '0');
    setNewDeadlineDate(`${year}-${month}-${day}`);

    const hours = String(target.getHours()).padStart(2, '0');
    const minutes = String(target.getMinutes()).padStart(2, '0');
    setNewDeadlineTime(`${hours}:${minutes}`);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newDeadlineDate || !newDeadlineTime) return;

    const isoDeadline = new Date(`${newDeadlineDate}T${newDeadlineTime}`).toISOString();
    onAddTask({
      title: newTitle,
      description: newDescription,
      deadline: isoDeadline,
      estimatedHours: parseFloat(newHours) || 2.0,
      priority: newPriority,
      category: newCategory,
      recurrence: newRecurrence,
      recurrenceInterval: newRecurrenceInterval,
    });

    // Reset Form
    setNewTitle('');
    setNewDescription('');
    setNewDeadlineDate('');
    setNewDeadlineTime('');
    setNewHours('2.0');
    setNewPriority('high');
    setNewRecurrence('none');
    setNewRecurrenceInterval(1);
    setShowAddForm(false);
  };

  return (
    <div className="space-y-6">
      {/* Task Add / Triage Headers */}
      <div className="bg-black/20 border border-white/5 rounded-3xl p-6 flex flex-col gap-4">
        <div className="flex justify-between items-center">
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-widest text-slate-400">Task Priority List</h3>
            <p className="text-[10px] text-slate-500">Use AI to prioritize and organize your tasks</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              id="btn-re-index"
              onClick={triggerAIPrioritization}
              disabled={isPrioritizing || tasks.length === 0}
              className="px-3 py-1.5 rounded-lg border border-amber-500/20 hover:border-amber-400/40 text-amber-400 hover:bg-amber-400/5 text-[11px] font-mono tracking-tighter transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
            >
              <Sparkles className={`w-3 h-3 ${isPrioritizing ? 'animate-spin' : ''}`} />
              {isPrioritizing ? 'Prioritizing...' : 'AI PRIORITIZE'}
            </button>
            <button
              onClick={() => setShowAddForm(!showAddForm)}
              className="px-3 py-1.5 rounded-lg bg-white hover:bg-slate-200 text-slate-950 text-[11px] font-medium transition-all cursor-pointer flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" /> Add Task
            </button>
          </div>
        </div>

        {/* Inline Add Task Form */}
        {showAddForm && (
          <form onSubmit={handleSubmit} className="bg-[#0b0b0f] border border-white/10 rounded-2xl p-4 space-y-3.5 animate-fadeIn">
            <div className="space-y-1">
              <label className="text-[10px] uppercase font-mono tracking-widest text-slate-400">Task Name</label>
              <input
                type="text"
                required
                placeholder="E.g., Finish homework, Pay bills..."
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                className="w-full bg-black/60 border border-white/5 rounded-lg px-3 py-1.5 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-amber-500/40"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1 min-w-0">
                <label className="text-[10px] uppercase font-mono tracking-widest text-slate-400">Category</label>
                <div className="flex gap-1 min-w-0 w-full">
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value)}
                    className="flex-1 min-w-0 w-full bg-black/60 border border-white/5 rounded-lg pl-2 pr-6 py-1.5 text-xs text-slate-300 focus:outline-none appearance-none cursor-pointer"
                    style={{
                      backgroundImage: `url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='24' height='24' viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'><polyline points='6 9 12 15 18 9'></polyline></svg>")`,
                      backgroundRepeat: "no-repeat",
                      backgroundPosition: "right 0.5rem center",
                      backgroundSize: "1rem"
                    }}
                  >
                    {categories.map((cat, idx) => (
                      <option key={`${cat}-${idx}`} value={cat}>{cat}</option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => setShowAddCategory(!showAddCategory)}
                    className="px-2 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs text-slate-400 hover:text-white cursor-pointer shrink-0"
                    title="Add Custom Category"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
                {showAddCategory && (
                  <div className="mt-1.5 flex gap-1 min-w-0 w-full">
                    <input
                      type="text"
                      placeholder="New category..."
                      value={customCategoryName}
                      onChange={(e) => setCustomCategoryName(e.target.value)}
                      className="flex-1 min-w-0 bg-black/80 border border-amber-500/30 rounded-lg px-2.5 py-1 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-amber-500"
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddCustomCategory();
                        }
                      }}
                    />
                    <button
                      type="button"
                      onClick={handleAddCustomCategory}
                      className="px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-black text-xs font-semibold cursor-pointer shrink-0"
                    >
                      Add
                    </button>
                  </div>
                )}
              </div>
              <div className="space-y-1 min-w-0">
                <label className="text-[10px] uppercase font-mono tracking-widest text-slate-400">Priority Level</label>
                <select
                  value={newPriority}
                  onChange={(e) => setNewPriority(e.target.value as Task['priority'])}
                  className="w-full bg-black/60 border border-white/5 rounded-lg pl-2 pr-6 py-1.5 text-xs text-slate-300 focus:outline-none appearance-none cursor-pointer"
                  style={{
                    backgroundImage: `url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='24' height='24' viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'><polyline points='6 9 12 15 18 9'></polyline></svg>")`,
                    backgroundRepeat: "no-repeat",
                    backgroundPosition: "right 0.5rem center",
                    backgroundSize: "1rem"
                  }}
                >
                  <option value="low">Low Priority</option>
                  <option value="medium">Medium Priority</option>
                  <option value="high">High Priority</option>
                  <option value="critical">Critical (Immediate)</option>
                </select>
              </div>
            </div>

            <div className="space-y-3.5">
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="text-[10px] uppercase font-mono tracking-widest text-slate-400">Estimated Hours</label>
                  <input
                    type="number"
                    min="0.5"
                    step="0.5"
                    value={newHours}
                    onChange={(e) => setNewHours(e.target.value)}
                    className="w-full bg-black/60 border border-white/5 rounded-lg px-3 py-1.5 text-xs text-slate-200 focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] uppercase font-mono tracking-widest text-slate-400 font-bold text-amber-400">🔄 Intelligent Recurrence</label>
                  <select
                    value={newRecurrence}
                    onChange={(e) => setNewRecurrence(e.target.value as Task['recurrence'])}
                    className="w-full bg-black/60 border border-amber-500/20 rounded-lg pl-2 pr-6 py-1.5 text-xs text-slate-300 focus:outline-none appearance-none cursor-pointer"
                    style={{
                      backgroundImage: `url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='24' height='24' viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'><polyline points='6 9 12 15 18 9'></polyline></svg>")`,
                      backgroundRepeat: "no-repeat",
                      backgroundPosition: "right 0.5rem center",
                      backgroundSize: "1rem"
                    }}
                  >
                    <option value="none">One-time Task</option>
                    <option value="daily">Daily Recurrence</option>
                    <option value="weekly">Weekly Recurrence</option>
                    <option value="monthly">Monthly Recurrence</option>
                    <option value="custom">Custom Days Interval</option>
                  </select>
                </div>
              </div>

              {newRecurrence && newRecurrence !== 'none' && (
                <div className="space-y-1 animate-fadeIn">
                  <label className="text-[10px] uppercase font-mono tracking-widest text-slate-400">
                    Repeat Interval ({newRecurrence === 'weekly' ? 'Every X weeks' : newRecurrence === 'monthly' ? 'Every X months' : 'Every X days'})
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={newRecurrenceInterval}
                    onChange={(e) => setNewRecurrenceInterval(Math.max(1, parseInt(e.target.value, 10) || 1))}
                    className="w-full bg-black/60 border border-white/5 rounded-lg px-3 py-1.5 text-xs text-slate-200 focus:outline-none"
                  />
                </div>
              )}

              <div className="space-y-1">
                <label className="text-[10px] uppercase font-mono tracking-widest text-slate-400">Due Date & Time</label>
                <div className="grid grid-cols-2 gap-2">
                  <div className="relative flex items-center bg-black/60 border border-white/5 rounded-lg focus-within:border-amber-500/40">
                    <Calendar className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 pointer-events-none" />
                    <input
                      type="date"
                      required
                      value={newDeadlineDate}
                      onChange={(e) => setNewDeadlineDate(e.target.value)}
                      className="w-full bg-transparent border-0 pl-8 pr-2 py-1.5 text-xs text-slate-200 focus:outline-none [color-scheme:dark]"
                      onClick={(e) => {
                        try { (e.target as any).showPicker(); } catch (_) {}
                      }}
                    />
                  </div>
                  <div className="relative flex items-center bg-black/60 border border-white/5 rounded-lg focus-within:border-amber-500/40">
                    <Clock className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 pointer-events-none" />
                    <input
                      type="time"
                      required
                      value={newDeadlineTime}
                      onChange={(e) => setNewDeadlineTime(e.target.value)}
                      className="w-full bg-transparent border-0 pl-8 pr-2 py-1.5 text-xs text-slate-200 focus:outline-none [color-scheme:dark]"
                      onClick={(e) => {
                        try { (e.target as any).showPicker(); } catch (_) {}
                      }}
                    />
                  </div>
                </div>

                <div className="pt-1.5 flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => applyDeadlinePreset('2h')}
                    className="px-2 py-1 text-[10px] font-mono rounded bg-white/5 hover:bg-amber-500/10 border border-white/5 hover:border-amber-500/30 text-slate-300 hover:text-amber-400 transition-all cursor-pointer"
                  >
                    +2h
                  </button>
                  <button
                    type="button"
                    onClick={() => applyDeadlinePreset('tonight')}
                    className="px-2 py-1 text-[10px] font-mono rounded bg-white/5 hover:bg-amber-500/10 border border-white/5 hover:border-amber-500/30 text-slate-300 hover:text-amber-400 transition-all cursor-pointer"
                  >
                    Tonight (8pm)
                  </button>
                  <button
                    type="button"
                    onClick={() => applyDeadlinePreset('tomorrow')}
                    className="px-2 py-1 text-[10px] font-mono rounded bg-white/5 hover:bg-amber-500/10 border border-white/5 hover:border-amber-500/30 text-slate-300 hover:text-amber-400 transition-all cursor-pointer"
                  >
                    Tomorrow
                  </button>
                  <button
                    type="button"
                    onClick={() => applyDeadlinePreset('3days')}
                    className="px-2 py-1 text-[10px] font-mono rounded bg-white/5 hover:bg-amber-500/10 border border-white/5 hover:border-amber-500/30 text-slate-300 hover:text-amber-400 transition-all cursor-pointer"
                  >
                    In 3 Days
                  </button>
                </div>
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] uppercase font-mono tracking-widest text-slate-400">Notes & Description</label>
              <textarea
                value={newDescription}
                onChange={(e) => setNewDescription(e.target.value)}
                placeholder="Specific instructions, links, or notes..."
                rows={2}
                className="w-full bg-black/60 border border-white/5 rounded-lg p-2 text-xs text-slate-300 focus:outline-none resize-none"
              />
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="px-2.5 py-1 text-[11px] text-slate-500 hover:text-slate-300 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-3.5 py-1 text-[11px] rounded bg-amber-500 hover:bg-amber-400 text-black font-semibold cursor-pointer"
              >
                Save Task
              </button>
            </div>
          </form>
        )}

        {/* Inline filter & toggle */}
        <div className="flex justify-between items-center py-1 bg-black/10 px-2 rounded-lg border border-white/5">
          <span className="text-[9px] font-mono uppercase tracking-widest text-slate-500">
            {(() => {
              const count = tasks.filter(t => t.status === 'completed').length;
              return `${count} completed ${count === 1 ? 'task' : 'tasks'}`;
            })()}
          </span>
          <button
            type="button"
            onClick={() => setHideCompleted(!hideCompleted)}
            className="text-[9px] font-mono uppercase tracking-widest text-amber-500/80 hover:text-amber-400 transition-colors cursor-pointer flex items-center gap-1"
          >
            {hideCompleted ? 'Show Completed Section' : 'Hide Completed Section'}
          </button>
        </div>

        {/* Active Commitments List */}
        <div className="space-y-2.5 max-h-[300px] overflow-y-auto pr-1">
          {tasks.filter(t => t.status !== 'completed').length === 0 ? (
            <div className="text-center py-10 border border-dashed border-white/5 rounded-2xl bg-white/[0.01]">
              <CheckCircle2 className="w-8 h-8 text-emerald-500/60 mx-auto mb-2 animate-bounce" />
              <p className="text-xs text-slate-400 font-medium">All clear! No active commitments.</p>
            </div>
          ) : (
            tasks
              .filter((task) => task.status !== 'completed')
              .sort((a, b) => {
                const scoreA = a.aiPriorityScore ?? 0;
                const scoreB = b.aiPriorityScore ?? 0;
                if (scoreB !== scoreA) return scoreB - scoreA;
                return new Date(a.deadline).getTime() - new Date(b.deadline).getTime();
              })
              .map((task, idx) => {
                const hoursLeft = getHoursLeft(task.deadline);
                const isPanic = hoursLeft > 0 && hoursLeft < 18;
                const isSelected = selectedTask?.id === task.id;

                return (
                  <div
                    key={`${task.id || ''}-${idx}`}
                    onClick={() => setSelectedTask(task)}
                    className={`p-3.5 rounded-2xl border transition-all cursor-pointer relative group ${
                      isSelected
                        ? 'bg-amber-500/[0.05] border-amber-500/40 shadow-[0_0_15px_rgba(245,158,11,0.05)]'
                        : 'bg-white/[0.02] border-white/5 hover:bg-white/[0.04] hover:border-white/10'
                    }`}
                  >
                    <div className="flex justify-between items-center mb-1.5">
                      <span className={`text-[9px] uppercase font-mono tracking-wider border px-1.5 py-0.5 rounded ${getCategoryColor(task.category)}`}>
                        {task.category}
                      </span>
                      <div className="flex items-center gap-2">
                        <div className="flex items-center gap-1">
                          <Clock className="w-3 h-3 text-slate-500" />
                          <span className={`text-[10px] font-mono ${isPanic ? 'text-rose-400 font-bold' : 'text-slate-400'}`}>
                            {formatCountdown(task.deadline)}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteTask(task.id);
                          }}
                          className="opacity-40 group-hover:opacity-100 text-slate-500 hover:text-rose-400 p-0.5 transition-all cursor-pointer"
                          title="Purge task records"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>

                    <div className="flex items-start gap-2">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onUpdateTask(task.id, {
                            status: 'completed'
                          });
                        }}
                        className="mt-0.5 text-slate-500 hover:text-white transition-colors cursor-pointer"
                      >
                        <Circle className="w-4 h-4 text-slate-600" />
                      </button>

                      <div className="flex-1 min-w-0">
                        <h4 className="text-xs font-semibold tracking-tight truncate text-white flex items-center gap-1.5 flex-wrap">
                          {task.title}
                          {task.recurrence && task.recurrence !== 'none' && (
                            <span className="inline-flex items-center gap-0.5 text-[8px] px-1 py-0.2 bg-amber-500/15 text-amber-400 border border-amber-500/30 rounded font-mono uppercase" title={`Recurring every ${task.recurrenceInterval || 1} ${task.recurrence === 'custom' ? 'days' : task.recurrence === 'daily' ? 'day' : task.recurrence === 'weekly' ? 'week' : 'month'}`}>
                              🔄 {task.recurrence} ({task.recurrenceInterval || 1}x)
                            </span>
                          )}
                        </h4>
                        <p className="text-[10px] text-slate-500 line-clamp-1 mt-0.5">
                          {task.description || 'No notes specified.'}
                        </p>
                      </div>

                      <div className="text-right shrink-0">
                        {task.aiPriorityScore !== undefined ? (
                          <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded border font-semibold ${
                            task.aiPriorityScore >= 85 ? 'border-rose-500 bg-rose-500/10 text-rose-400' :
                            task.aiPriorityScore >= 60 ? 'border-amber-500 bg-amber-500/10 text-amber-400' :
                            'border-slate-700 text-slate-400'
                          }`}>
                            {task.aiPriorityScore}%
                          </span>
                        ) : (
                          <span className="text-[10px] text-slate-600 font-mono capitalize">
                            {task.priority}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
          )}
        </div>

        {/* Dedicated Completed Tasks Section below Active tasks */}
        {!hideCompleted && tasks.filter(t => t.status === 'completed').length > 0 && (
          <div className="pt-4 border-t border-white/5 mt-4 space-y-2 bg-black/10 p-3.5 rounded-2xl border border-white/5">
            <h4 className="text-[10px] font-mono uppercase tracking-widest text-emerald-400 flex items-center gap-1.5 font-bold">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
              Completed Archive ({tasks.filter(t => t.status === 'completed').length})
            </h4>
            <div className="space-y-1.5 max-h-[150px] overflow-y-auto pr-1">
              {tasks
                .filter(task => task.status === 'completed')
                .map((task, idx) => {
                  const isSelected = selectedTask?.id === task.id;
                  return (
                    <div
                      key={`completed-archive-${task.id || ''}-${idx}`}
                      onClick={() => setSelectedTask(task)}
                      className={`p-2.5 rounded-xl border transition-all cursor-pointer flex items-center justify-between gap-3 ${
                        isSelected
                          ? 'bg-emerald-500/[0.04] border-emerald-500/30'
                          : 'bg-white/[0.01] border-white/5 hover:bg-white/[0.02]'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0 flex-1">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onUpdateTask(task.id, { status: 'pending' });
                          }}
                          className="text-emerald-400 hover:text-slate-400 transition-colors cursor-pointer shrink-0"
                          title="Mark incomplete"
                        >
                          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                        </button>
                        <div className="min-w-0 flex-1">
                          <h5 className="text-xs font-medium text-slate-500 line-through truncate">
                            {task.title}
                          </h5>
                          {task.description && (
                            <p className="text-[9px] text-slate-600 line-through line-clamp-1 mt-0.5">
                              {task.description}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-[8px] uppercase font-mono tracking-wider border border-white/5 px-1 py-0.5 rounded text-slate-600">
                          {task.category}
                        </span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteTask(task.id);
                          }}
                          className="text-slate-600 hover:text-rose-400 p-0.5 transition-all cursor-pointer"
                          title="Purge task"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>
        )}
      </div>

      {/* Dynamic Focus Timer / Pomodoro Widget */}
      <div className="bg-gradient-to-br from-[#0c0c14] to-transparent border border-white/5 rounded-3xl p-6 relative overflow-hidden">
        <div className="absolute -right-10 -bottom-10 w-24 h-24 bg-amber-500/5 blur-[40px] rounded-full"></div>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-xs font-semibold uppercase tracking-widest text-slate-400">Focus Engine</h3>
          <span className="text-[10px] font-mono font-medium px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/20 capitalize">
            {timerMode} {timerActive && '• Active'}
          </span>
        </div>

        {/* Mode Selector Tabs */}
        <div className="flex bg-[#07070a] p-1 rounded-xl mb-4 border border-white/5">
          <button
            onClick={() => {
              setTimerActive(false);
              setTimerMode('timer');
              setTimerSeconds(customMinutes * 60);
            }}
            className={`flex-1 py-1.5 text-center text-[11px] font-semibold rounded-lg transition-all flex items-center justify-center gap-1 cursor-pointer ${
              timerMode === 'timer'
                ? 'bg-amber-500 text-black shadow-lg shadow-amber-500/10'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Hourglass className="w-3 h-3" /> Custom Timer
          </button>
          <button
            onClick={() => {
              setTimerActive(false);
              setTimerMode('pomodoro');
              setPomodoroSession('focus');
              setTimerSeconds(pomodoroFocus * 60);
            }}
            className={`flex-1 py-1.5 text-center text-[11px] font-semibold rounded-lg transition-all flex items-center justify-center gap-1 cursor-pointer ${
              timerMode === 'pomodoro'
                ? 'bg-amber-500 text-black shadow-lg shadow-amber-500/10'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Clock className="w-3 h-3" /> Pomodoro
          </button>
          <button
            onClick={() => {
              setTimerActive(false);
              setTimerMode('stopwatch');
              setTimerSeconds(0);
              setStopwatchLaps([]);
            }}
            className={`flex-1 py-1.5 text-center text-[11px] font-semibold rounded-lg transition-all flex items-center justify-center gap-1 cursor-pointer ${
              timerMode === 'stopwatch'
                ? 'bg-amber-500 text-black shadow-lg shadow-amber-500/10'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Clock className="w-3 h-3" /> Stopwatch
          </button>
        </div>

        {/* Task Linkage Status */}
        <div className="flex items-center justify-between text-[11px] mb-4 bg-white/5 p-2 rounded-xl border border-white/5">
          {timerTask ? (
            <div className="flex items-center justify-between w-full">
              <span className="text-amber-400 font-medium truncate max-w-[180px]">🎯 {timerTask.title}</span>
              <button
                onClick={() => setTimerTask(null)}
                className="text-slate-500 hover:text-white p-0.5"
                title="Unlink task"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : selectedTask ? (
            <div className="flex items-center justify-between w-full">
              <span className="text-slate-400 truncate max-w-[180px]">Link: {selectedTask.title}</span>
              <button
                onClick={() => {
                  setTimerTask(selectedTask);
                  if (timerMode === 'timer') {
                    setTimerSeconds(customMinutes * 60);
                  } else if (timerMode === 'pomodoro') {
                    setTimerSeconds(pomodoroFocus * 60);
                  } else {
                    setTimerSeconds(0);
                  }
                }}
                className="text-[10px] text-amber-400 hover:text-amber-300 font-medium cursor-pointer"
              >
                Link Task
              </button>
            </div>
          ) : (
            <span className="text-slate-500 text-center w-full">General session (No task linked)</span>
          )}
        </div>

        {/* Mode Settings Adjustments */}
        {timerMode === 'timer' && (
          <div className="space-y-3 mb-4 bg-white/5 p-3 rounded-2xl border border-white/5">
            <div className="flex justify-between items-center text-xs">
              <span className="text-slate-400 font-medium">Duration</span>
              <span className="text-white font-mono font-bold">{customMinutes} min</span>
            </div>
            <input
              type="range"
              min="1"
              max="120"
              value={customMinutes}
              onChange={(e) => {
                const mins = parseInt(e.target.value);
                setCustomMinutes(mins);
                setTimerSeconds(mins * 60);
                setTimerActive(false);
              }}
              className="w-full h-1 bg-white/10 rounded-lg appearance-none cursor-pointer accent-amber-500"
            />
            {/* Quick Presets */}
            <div className="flex justify-between gap-1 mt-2">
              {[5, 15, 25, 45, 60, 90].map((mins) => (
                <button
                  key={mins}
                  onClick={() => {
                    setCustomMinutes(mins);
                    setTimerSeconds(mins * 60);
                    setTimerActive(false);
                  }}
                  className={`flex-1 py-1 text-[10px] font-mono rounded-lg transition-all cursor-pointer ${
                    customMinutes === mins
                      ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                      : 'bg-white/5 text-slate-400 hover:text-white hover:bg-white/10 border border-transparent'
                  }`}
                >
                  {mins}m
                </button>
              ))}
            </div>
          </div>
        )}

        {timerMode === 'pomodoro' && (
          <div className="flex justify-center gap-1.5 mb-4 bg-white/5 p-2 rounded-2xl border border-white/5">
            <button
              onClick={() => {
                setPomodoroSession('focus');
                setTimerSeconds(pomodoroFocus * 60);
                setTimerActive(false);
              }}
              className={`flex-1 py-1 rounded-xl text-[10px] font-semibold border transition-all cursor-pointer ${
                pomodoroSession === 'focus'
                  ? 'border-amber-500/40 bg-amber-500/10 text-amber-400'
                  : 'border-transparent bg-transparent text-slate-400 hover:text-white'
              }`}
            >
              Focus ({pomodoroFocus}m)
            </button>
            <button
              onClick={() => {
                setPomodoroSession('short_break');
                setTimerSeconds(pomodoroBreak * 60);
                setTimerActive(false);
              }}
              className={`flex-1 py-1 rounded-xl text-[10px] font-semibold border transition-all cursor-pointer ${
                pomodoroSession === 'short_break'
                  ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-400'
                  : 'border-transparent bg-transparent text-slate-400 hover:text-white'
              }`}
            >
              Short Break ({pomodoroBreak}m)
            </button>
            <button
              onClick={() => {
                setPomodoroSession('long_break');
                setTimerSeconds(15 * 60);
                setTimerActive(false);
              }}
              className={`flex-1 py-1 rounded-xl text-[10px] font-semibold border transition-all cursor-pointer ${
                pomodoroSession === 'long_break'
                  ? 'border-blue-500/40 bg-blue-500/10 text-blue-400'
                  : 'border-transparent bg-transparent text-slate-400 hover:text-white'
              }`}
            >
              Long Break (15m)
            </button>
          </div>
        )}

        {/* Display Timer */}
        <div className="text-center py-4 relative">
          <div className="text-4xl font-mono text-white font-light tracking-widest drop-shadow-md select-none">
            {(() => {
              const hrs = Math.floor(timerSeconds / 3600);
              const mins = Math.floor((timerSeconds % 3600) / 60);
              const secs = timerSeconds % 60;
              if (hrs > 0) {
                return `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
              }
              return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
            })()}
          </div>
          {timerMode === 'pomodoro' && (
            <p className="text-[10px] text-slate-400 font-medium tracking-wide mt-1 uppercase">
              Current Session: <span className="text-amber-400 font-semibold">{pomodoroSession.replace('_', ' ')}</span>
            </p>
          )}
        </div>

        {/* Action Controls */}
        <div className="flex justify-center gap-2 mt-2">
          <button
            onClick={() => setTimerActive(!timerActive)}
            className={`flex-1 py-2 rounded-xl text-xs font-semibold cursor-pointer flex items-center justify-center gap-1.5 transition-all ${
              timerActive
                ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30 hover:bg-amber-500/30'
                : 'bg-amber-500 text-black hover:bg-amber-400 shadow-lg shadow-amber-500/20'
            }`}
          >
            {timerActive ? (
              <>
                <Pause className="w-3.5 h-3.5" /> Pause
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5" /> Start
              </>
            )}
          </button>
          
          {timerMode === 'stopwatch' && timerActive && (
            <button
              onClick={() => {
                setStopwatchLaps(prev => [...prev, timerSeconds]);
              }}
              className="px-4 py-2 rounded-xl border border-white/5 bg-white/5 text-slate-300 text-xs cursor-pointer hover:bg-white/10 flex items-center justify-center gap-1"
              title="Record Lap"
            >
              <Flag className="w-3.5 h-3.5" /> Lap
            </button>
          )}

          <button
            onClick={() => {
              setTimerActive(false);
              if (timerMode === 'timer') {
                setTimerSeconds(customMinutes * 60);
              } else if (timerMode === 'pomodoro') {
                if (pomodoroSession === 'focus') {
                  setTimerSeconds(pomodoroFocus * 60);
                } else if (pomodoroSession === 'short_break') {
                  setTimerSeconds(pomodoroBreak * 60);
                } else {
                  setTimerSeconds(15 * 60);
                }
              } else {
                setTimerSeconds(0);
                setStopwatchLaps([]);
              }
            }}
            className="px-4 py-2 rounded-xl border border-white/5 bg-white/5 text-slate-300 text-xs cursor-pointer hover:bg-white/10 flex items-center justify-center gap-1"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset
          </button>
        </div>

        {/* Laps List (Stopwatch) */}
        {timerMode === 'stopwatch' && stopwatchLaps.length > 0 && (
          <div className="mt-4 border-t border-white/5 pt-3">
            <div className="flex justify-between items-center text-[10px] text-slate-400 uppercase tracking-widest mb-1.5 px-1 font-semibold">
              <span>Laps</span>
              <button 
                onClick={() => setStopwatchLaps([])}
                className="text-[9px] text-slate-500 hover:text-white cursor-pointer lowercase"
              >
                clear
              </button>
            </div>
            <div className="max-h-24 overflow-y-auto bg-[#07070a] rounded-xl p-2.5 border border-white/5 text-left text-[11px] font-mono text-slate-300 space-y-1">
              {stopwatchLaps.slice().reverse().map((lapTime, idx) => {
                const totalSecs = lapTime;
                const hrs = Math.floor(totalSecs / 3600);
                const mins = Math.floor((totalSecs % 3600) / 60);
                const secs = totalSecs % 60;
                const formatted = hrs > 0 
                  ? `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
                  : `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
                return (
                  <div key={idx} className="flex justify-between border-b border-white/5 pb-1 last:border-none last:pb-0">
                    <span className="text-slate-500">Lap {stopwatchLaps.length - idx}</span>
                    <span className="text-slate-200">{formatted}</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
