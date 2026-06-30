import React, { useState, useEffect } from 'react';
import { Compass, Clock, Plus, Trash2, Sparkles, Loader2, ListChecks, Check } from 'lucide-react';
import { Task, SubTask } from '../types';

interface FocusedActionZoneProps {
  selectedTask: Task | null;
  getHoursLeft: (deadlineStr: string) => number;
  formatCountdown: (deadlineStr: string) => string;
  getCategoryColor: (cat: string) => string;
  setTimerTask: (task: Task | null) => void;
  setTimerSeconds: React.Dispatch<React.SetStateAction<number>>;
  setTimerActive: (active: boolean) => void;
  pomodoroFocus?: number;
  onUpdateTask?: (id: string, updates: Partial<Task>) => Promise<void>;
}

export const FocusedActionZone: React.FC<FocusedActionZoneProps> = ({
  selectedTask,
  getHoursLeft,
  formatCountdown,
  getCategoryColor,
  setTimerTask,
  setTimerSeconds,
  setTimerActive,
  pomodoroFocus = 25,
  onUpdateTask,
}) => {
  const [suggestions, setSuggestions] = useState<{ title: string; estimatedMinutes: number }[]>([]);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);
  const [newSubtaskTitle, setNewSubtaskTitle] = useState('');
  const [errorFeedback, setErrorFeedback] = useState('');

  // Determine if task is descriptive and big
  const isDescriptiveAndBig = selectedTask
    ? selectedTask.title.length > 15 ||
      (selectedTask.description && selectedTask.description.length > 25) ||
      selectedTask.estimatedHours >= 2 ||
      selectedTask.priority === 'high' ||
      selectedTask.priority === 'critical'
    : false;

  useEffect(() => {
    if (!selectedTask) {
      setSuggestions([]);
      return;
    }

    if (selectedTask.suggestedSubtasks !== undefined) {
      setSuggestions(selectedTask.suggestedSubtasks);
    } else if (isDescriptiveAndBig) {
      fetchSuggestions();
    } else {
      setSuggestions([]);
    }
    setErrorFeedback('');
  }, [selectedTask?.id, selectedTask?.suggestedSubtasks]);

  const fetchSuggestions = async () => {
    if (!selectedTask) return;
    setLoadingSuggestions(true);
    setErrorFeedback('');
    try {
      const res = await fetch('/api/ai/suggest-subtasks', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'X-User-Id': localStorage.getItem('lifesaver_userId') || 'guest_default',
          'X-User-Name': localStorage.getItem('lifesaver_username') || 'Guest'
        },
        body: JSON.stringify({
          taskId: selectedTask.id,
          title: selectedTask.title,
          description: selectedTask.description,
          category: selectedTask.category,
          deadline: selectedTask.deadline,
          estimatedHours: selectedTask.estimatedHours,
        }),
      });

      const contentType = res.headers.get('content-type') || '';
      if (!res.ok || !contentType.includes('application/json')) {
        throw new Error(`Server returned status ${res.status} (${contentType || 'no content-type'})`);
      }

      const data = await res.json();
      if (data && data.subtasks) {
        setSuggestions(data.subtasks);
        if (onUpdateTask) {
          await onUpdateTask(selectedTask.id, { suggestedSubtasks: data.subtasks });
        }
      } else {
        setSuggestions([]);
        if (onUpdateTask) {
          await onUpdateTask(selectedTask.id, { suggestedSubtasks: [] });
        }
      }
    } catch (e) {
      console.warn("Could not load AI subtask suggestions:", e);
      setErrorFeedback("Could not generate recommendations automatically.");
    } finally {
      setLoadingSuggestions(false);
    }
  };

  if (!selectedTask) {
    return (
      <div id="no-task-selected-container" className="bg-gradient-to-br from-white/[0.02] to-transparent border border-white/5 rounded-3xl p-10 text-center space-y-3">
        <Compass className="w-10 h-10 text-slate-600 mx-auto" />
        <h3 className="text-base text-slate-300 font-light">No Task Selected</h3>
        <p className="text-xs text-slate-500 max-w-sm mx-auto">
          Select any task on the board to launch a dedicated focus session.
        </p>
      </div>
    );
  }

  const hoursLeft = getHoursLeft(selectedTask.deadline);
  const isPanic = hoursLeft > 0 && hoursLeft < 18 && selectedTask.status !== 'completed';

  // Subtask management
  const currentSubtasks = selectedTask.subtasks || [];
  const completedSubtasks = currentSubtasks.filter(s => s.completed);
  const completionPercentage = currentSubtasks.length > 0
    ? Math.round((completedSubtasks.length / currentSubtasks.length) * 100)
    : 0;

  const handleAddManualSubtask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onUpdateTask || !newSubtaskTitle.trim()) return;

    const newSub: SubTask = {
      id: `sub-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      title: newSubtaskTitle.trim(),
      completed: false,
    };

    await onUpdateTask(selectedTask.id, { subtasks: [...currentSubtasks, newSub] });
    setNewSubtaskTitle('');
  };

  const handleToggleSubtask = async (subId: string) => {
    if (!onUpdateTask) return;
    const updated = currentSubtasks.map(s =>
      s.id === subId ? { ...s, completed: !s.completed } : s
    );
    await onUpdateTask(selectedTask.id, { subtasks: updated });
  };

  const handleDeleteSubtask = async (subId: string) => {
    if (!onUpdateTask) return;
    const updated = currentSubtasks.filter(s => s.id !== subId);
    await onUpdateTask(selectedTask.id, { subtasks: updated });
  };

  const handleAddSuggestedSubtask = async (title: string) => {
    if (!onUpdateTask) return;
    const remainingSuggestions = suggestions.filter(s => s.title !== title);
    if (currentSubtasks.some(s => s.title.toLowerCase() === title.toLowerCase())) {
      await onUpdateTask(selectedTask.id, { suggestedSubtasks: remainingSuggestions });
      setSuggestions(remainingSuggestions);
      return;
    }

    const newSub: SubTask = {
      id: `sub-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      title,
      completed: false,
    };

    await onUpdateTask(selectedTask.id, { 
      subtasks: [...currentSubtasks, newSub],
      suggestedSubtasks: remainingSuggestions
    });
    setSuggestions(remainingSuggestions);
  };

  const handleAddAllSuggestions = async () => {
    if (!onUpdateTask || suggestions.length === 0) return;

    const newSubs: SubTask[] = [];
    suggestions.forEach((suggest, index) => {
      if (!currentSubtasks.some(s => s.title.toLowerCase() === suggest.title.toLowerCase())) {
        newSubs.push({
          id: `sub-${Date.now()}-${index}-${Math.random().toString(36).substr(2, 4)}`,
          title: suggest.title,
          completed: false,
        });
      }
    });

    if (newSubs.length > 0) {
      await onUpdateTask(selectedTask.id, { 
        subtasks: [...currentSubtasks, ...newSubs],
        suggestedSubtasks: []
      });
    } else {
      await onUpdateTask(selectedTask.id, { 
        suggestedSubtasks: []
      });
    }
    setSuggestions([]);
  };

  return (
    <div id="focused-action-zone-container" className="space-y-6">
      {/* 1. Main Focus Header & Details */}
      <div className="bg-gradient-to-br from-white/[0.07] to-transparent border border-white/10 rounded-3xl p-6 lg:p-8 relative overflow-hidden shadow-2xl">
        <div className="absolute -top-24 -right-24 w-64 h-64 bg-amber-500/10 blur-[80px] rounded-full"></div>

        <div className="relative z-10 space-y-6">
          <div className="flex justify-between items-start gap-4">
            <div className="inline-block px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/20 text-[10px] uppercase tracking-widest text-amber-400 font-mono font-semibold">
              ACTIVE FOCUS TASK
            </div>
            {selectedTask.aiPriorityScore !== undefined && (
              <div className="text-right">
                <span className="text-[10px] font-mono text-slate-500 block uppercase">Priority Score</span>
                <span className="text-xl font-mono text-rose-500 font-bold">{selectedTask.aiPriorityScore}%</span>
              </div>
            )}
          </div>

          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span className={`text-[10px] uppercase font-mono tracking-wider border px-2 py-0.5 rounded ${getCategoryColor(selectedTask.category)}`}>
                {selectedTask.category}
              </span>
              <span className={`text-xs font-mono font-semibold uppercase ${isPanic ? 'text-rose-400' : 'text-slate-400'}`}>
                {formatCountdown(selectedTask.deadline)}
              </span>
            </div>
            <h2 className="text-xl lg:text-2xl font-light text-white tracking-tight">{selectedTask.title}</h2>
            {selectedTask.recurrence && selectedTask.recurrence !== 'none' && (
              <div className="py-1 flex items-center gap-1 text-[11px] text-amber-400 font-mono">
                <span>🔄 Recurs dynamically: <span className="font-bold uppercase text-amber-300">{selectedTask.recurrence}</span> (every {selectedTask.recurrenceInterval || 1} {selectedTask.recurrence === 'weekly' ? 'weeks' : selectedTask.recurrence === 'monthly' ? 'months' : 'days'})</span>
              </div>
            )}
            {selectedTask.description && (
              <p className="text-xs text-slate-400 leading-relaxed font-light">{selectedTask.description}</p>
            )}
          </div>

          <div className="pt-2 flex gap-3">
            <button
              id="start-focus-session-btn"
              onClick={() => {
                setTimerTask(selectedTask);
                setTimerSeconds(pomodoroFocus * 60);
                setTimerActive(true);
              }}
              className="flex-1 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-semibold text-xs tracking-wide shadow-lg shadow-amber-500/10 cursor-pointer transition-colors animate-pulse hover:animate-none flex items-center justify-center gap-2"
            >
              <Clock className="w-4 h-4" />
              Start Focus Session
            </button>
          </div>
        </div>
      </div>

      {/* 2. Proactive AI Breakdown Blueprint Suggestions */}
      {isDescriptiveAndBig ? (
        <div className="bg-gradient-to-br from-amber-500/[0.06] to-transparent border border-amber-500/10 rounded-3xl p-6 relative overflow-hidden space-y-4">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-400" />
              <h3 className="text-sm font-semibold text-slate-200">Proactive AI Blueprint</h3>
            </div>
            <span className="text-[9px] uppercase tracking-widest bg-amber-500/10 border border-amber-500/20 text-amber-400 px-2 py-0.5 rounded font-mono font-bold">
              Descriptive & Big Task
            </span>
          </div>

          <p className="text-xs text-slate-400 font-light leading-relaxed">
            Because this task is descriptive and substantial, the AI has proactively compiled possible subtasks to make execution easier.
          </p>

          {loadingSuggestions ? (
            <div className="flex items-center justify-center py-6 gap-2 text-xs text-slate-500">
              <Loader2 className="w-4 h-4 animate-spin text-amber-500" />
              <span>Optimizing task structure...</span>
            </div>
          ) : suggestions.length > 0 ? (
            <div className="space-y-2.5">
              <div className="flex justify-between items-center text-[10px] text-slate-500 font-mono uppercase pb-1 border-b border-white/5">
                <span>Suggested Action Milestones</span>
                <button
                  id="add-all-suggestions-btn"
                  onClick={handleAddAllSuggestions}
                  className="text-amber-400 hover:text-amber-300 transition-colors font-bold cursor-pointer"
                >
                  + Add All ({suggestions.length})
                </button>
              </div>
              <div className="space-y-2">
                {suggestions.map((suggest, index) => (
                  <div
                    key={index}
                    className="flex justify-between items-center bg-white/[0.02] border border-white/5 hover:border-white/10 p-2.5 rounded-xl text-xs transition-all group"
                  >
                    <div className="space-y-0.5 flex-1 pr-3">
                      <p className="text-slate-200 font-medium leading-tight">{suggest.title}</p>
                      <p className="text-[10px] text-slate-500 font-mono">Est: {suggest.estimatedMinutes} mins</p>
                    </div>
                    <button
                      onClick={() => handleAddSuggestedSubtask(suggest.title)}
                      className="px-2.5 py-1 text-[10px] font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/20 hover:bg-amber-500 hover:text-black hover:border-transparent rounded-lg transition-all cursor-pointer flex items-center gap-1"
                    >
                      <Plus className="w-3 h-3" />
                      Add
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="text-xs text-slate-500 text-center py-4 italic">
              All blueprint recommendations added to your task checklist!
            </div>
          )}

          {errorFeedback && (
            <p className="text-[10px] text-rose-400/80 italic">{errorFeedback}</p>
          )}
        </div>
      ) : (
        /* Manual Trigger fallback for smaller tasks */
        <div className="bg-white/[0.02] border border-white/5 rounded-3xl p-6 space-y-4">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-slate-400" />
              <h3 className="text-sm font-semibold text-slate-400">AI Task Breakdown</h3>
            </div>
            <button
              id="generate-subtasks-manual-btn"
              onClick={fetchSuggestions}
              disabled={loadingSuggestions}
              className="px-3 py-1 bg-white/5 border border-white/10 hover:bg-white/10 text-slate-300 hover:text-white rounded-lg text-xs font-medium cursor-pointer transition-all flex items-center gap-1.5"
            >
              {loadingSuggestions ? (
                <Loader2 className="w-3 h-3 animate-spin text-amber-400" />
              ) : (
                <Sparkles className="w-3 h-3 text-amber-400" />
              )}
              Suggest Breakdown
            </button>
          </div>

          {loadingSuggestions ? (
            <div className="flex items-center justify-center py-4 gap-2 text-xs text-slate-500">
              <Loader2 className="w-4 h-4 animate-spin text-amber-500" />
              <span>Analyzing task...</span>
            </div>
          ) : suggestions.length > 0 ? (
            <div className="space-y-2">
              <div className="flex justify-between items-center text-[10px] text-slate-500 font-mono uppercase pb-1 border-b border-white/5">
                <span>Recommendations</span>
                <button
                  onClick={handleAddAllSuggestions}
                  className="text-amber-400 hover:text-amber-300 transition-colors font-bold cursor-pointer"
                >
                  + Add All ({suggestions.length})
                </button>
              </div>
              <div className="space-y-2">
                {suggestions.map((suggest, index) => (
                  <div
                    key={index}
                    className="flex justify-between items-center bg-white/[0.01] border border-white/5 p-2 rounded-xl text-xs"
                  >
                    <div className="flex-1 pr-3">
                      <p className="text-slate-300 font-medium">{suggest.title}</p>
                      <p className="text-[10px] text-slate-500 font-mono">{suggest.estimatedMinutes} mins</p>
                    </div>
                    <button
                      onClick={() => handleAddSuggestedSubtask(suggest.title)}
                      className="px-2 py-0.5 text-[10px] font-semibold bg-white/5 text-slate-300 hover:bg-amber-500 hover:text-black rounded-md transition-all cursor-pointer"
                    >
                      + Add
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <p className="text-xs text-slate-500 leading-relaxed font-light">
              This is a simple or short task. If you want, you can generate an AI subtask breakdown to divide and conquer!
            </p>
          )}
        </div>
      )}

      {/* 3. Subtask Checklist Progress & Items */}
      <div className="bg-white/[0.03] border border-white/5 rounded-3xl p-6 lg:p-8 space-y-6">
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-2">
            <ListChecks className="w-4 h-4 text-amber-400" />
            <h3 className="text-sm font-semibold text-slate-200">Execution Checklist</h3>
          </div>
          <span className="text-xs text-slate-500 font-mono">
            {completedSubtasks.length}/{currentSubtasks.length} Done
          </span>
        </div>

        {/* Progress Bar */}
        {currentSubtasks.length > 0 && (
          <div className="space-y-1.5">
            <div className="flex justify-between text-[10px] font-mono text-slate-400">
              <span>Progress</span>
              <span>{completionPercentage}%</span>
            </div>
            <div className="w-full h-1.5 bg-white/5 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-amber-500 to-amber-400 rounded-full transition-all duration-500"
                style={{ width: `${completionPercentage}%` }}
              ></div>
            </div>
          </div>
        )}

        {/* Manual Subtask Form */}
        <form onSubmit={handleAddManualSubtask} className="flex gap-2">
          <input
            id="new-subtask-title-input"
            type="text"
            placeholder="Add custom milestone..."
            value={newSubtaskTitle}
            onChange={(e) => setNewSubtaskTitle(e.target.value)}
            className="flex-1 px-4 py-2.5 bg-white/5 border border-white/10 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-500 transition-colors"
          />
          <button
            type="submit"
            className="px-3 bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white border border-white/10 rounded-xl text-xs font-semibold cursor-pointer transition-colors flex items-center justify-center"
          >
            <Plus className="w-4 h-4" />
          </button>
        </form>

        {/* Checklist List */}
        {currentSubtasks.length > 0 ? (
          <div className="space-y-2.5 max-h-[300px] overflow-y-auto pr-1">
            {currentSubtasks.map((sub) => (
              <div
                key={sub.id}
                className={`flex items-center justify-between p-3 rounded-xl border transition-all ${
                  sub.completed
                    ? 'bg-emerald-500/[0.02] border-emerald-500/10'
                    : 'bg-white/[0.01] border-white/5 hover:border-white/10'
                }`}
              >
                <div className="flex items-center gap-3 flex-1 min-w-0 mr-3">
                  <button
                    type="button"
                    onClick={() => handleToggleSubtask(sub.id)}
                    className={`w-4.5 h-4.5 rounded flex items-center justify-center border transition-all cursor-pointer shrink-0 ${
                      sub.completed
                        ? 'bg-emerald-500 border-transparent text-black'
                        : 'border-white/20 hover:border-amber-500/50 bg-white/5'
                    }`}
                  >
                    {sub.completed && <Check className="w-3 h-3 stroke-[3]" />}
                  </button>
                  <span
                    onClick={() => handleToggleSubtask(sub.id)}
                    className={`text-xs select-none cursor-pointer truncate ${
                      sub.completed ? 'text-slate-500 line-through' : 'text-slate-200'
                    }`}
                  >
                    {sub.title}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteSubtask(sub.id)}
                  className="p-1 rounded text-slate-600 hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
                  title="Remove milestone"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-6 text-xs text-slate-500 font-light space-y-1">
            <p>No checklist items created yet.</p>
            <p className="text-[10px] text-slate-600">
              Use the AI Proactive recommendations above or add milestones manually to track your focus steps!
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
