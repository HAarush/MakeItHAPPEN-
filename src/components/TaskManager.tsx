import React, { useState } from 'react';
import { Task } from '../types';
import { Plus, Trash, Clock, AlertTriangle, Sparkles, CheckCircle2, Circle } from 'lucide-react';

interface TaskManagerProps {
  tasks: Task[];
  onAddTask: (task: Omit<Task, 'id' | 'subtasks' | 'status'>) => void;
  onUpdateTask: (id: string, updates: Partial<Task>) => void;
  onDeleteTask: (id: string) => void;
  onSelectTask: (task: Task) => void;
  selectedTaskId?: string;
  isAnalyzing: boolean;
  onRunAnalysis: () => void;
}

export default function TaskManager({
  tasks,
  onAddTask,
  onUpdateTask,
  onDeleteTask,
  onSelectTask,
  selectedTaskId,
  isAnalyzing,
  onRunAnalysis
}: TaskManagerProps) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [deadline, setDeadline] = useState('');
  const [estimatedHours, setEstimatedHours] = useState('2');
  const [priority, setPriority] = useState<Task['priority']>('high');
  const [category, setCategory] = useState<Task['category']>('assignment');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !deadline) return;

    onAddTask({
      title,
      description,
      deadline: new Date(deadline).toISOString(),
      estimatedHours: parseFloat(estimatedHours) || 1,
      priority,
      category
    });

    setTitle('');
    setDescription('');
    setDeadline('');
    setEstimatedHours('2');
    setPriority('high');
    setCategory('assignment');
    setShowAddForm(false);
  };

  // Helper to format due date safely
  const formatTimeRemaining = (deadlineStr: string) => {
    const diff = new Date(deadlineStr).getTime() - Date.now();
    if (diff <= 0) return 'Passed due date';

    const hours = Math.floor(diff / (1000 * 60 * 60));
    const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));

    if (hours === 0) {
      return `${mins}m left`;
    }
    return `${hours}h ${mins}m left`;
  };

  const getPriorityColor = (priority: Task['priority'], score?: number) => {
    if (score !== undefined) {
      if (score >= 85) return 'border-red-500 bg-red-950/20 text-red-400';
      if (score >= 70) return 'border-amber-500 bg-amber-950/20 text-amber-400';
      if (score >= 45) return 'border-emerald-500 bg-emerald-950/20 text-emerald-400';
      return 'border-zinc-700 bg-zinc-900/30 text-zinc-400';
    }

    switch (priority) {
      case 'critical':
        return 'border-red-500 bg-red-950/20 text-red-400';
      case 'high':
        return 'border-amber-500 bg-amber-950/20 text-amber-400';
      case 'medium':
        return 'border-emerald-500 bg-emerald-950/20 text-emerald-400';
      default:
        return 'border-zinc-700 bg-zinc-900/30 text-zinc-400';
    }
  };

  return (
    <div id="task-manager-container" className="space-y-6">
      {/* Task List Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-zinc-100">Your Commitments</h2>
          <p className="text-xs text-zinc-400">Deadlines monitored in real-time</p>
        </div>
        <div className="flex gap-2">
          <button
            id="btn-analyze-priorities"
            onClick={onRunAnalysis}
            disabled={isAnalyzing || tasks.length === 0}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-amber-500/30 hover:border-amber-400 text-amber-400 hover:bg-amber-400/10 text-xs font-medium cursor-pointer transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Sparkles className={`w-3.5 h-3.5 ${isAnalyzing ? 'animate-spin' : ''}`} />
            {isAnalyzing ? 'Triage Analyzing...' : 'AI Prioritize'}
          </button>
          <button
            id="btn-toggle-add-form"
            onClick={() => setShowAddForm(!showAddForm)}
            className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-zinc-100 hover:bg-zinc-200 text-zinc-950 text-xs font-medium cursor-pointer transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Task
          </button>
        </div>
      </div>

      {/* Add Task Form */}
      {showAddForm && (
        <form id="add-task-form" onSubmit={handleSubmit} className="p-4 bg-zinc-900/90 border border-zinc-800 rounded-xl space-y-4 animate-fadeIn">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-xs font-medium text-zinc-400">Task Title *</label>
              <input
                id="task-input-title"
                type="text"
                required
                placeholder="E.g., CS101 Term Project submission"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-zinc-950 border border-zinc-800 rounded-lg text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-zinc-700"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <label className="text-xs font-medium text-zinc-400">Category</label>
                <select
                  id="task-input-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as Task['category'])}
                  className="w-full px-3 py-2 text-sm bg-zinc-950 border border-zinc-800 rounded-lg text-zinc-100 focus:outline-none focus:border-zinc-700"
                >
                  <option value="assignment">Assignment</option>
                  <option value="meeting">Meeting</option>
                  <option value="bill">Bill Payment</option>
                  <option value="commitment">Commitment</option>
                  <option value="exam">Exam Prep</option>
                  <option value="other">Other</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-zinc-400">Priority</label>
                <select
                  id="task-input-priority"
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as Task['priority'])}
                  className="w-full px-3 py-2 text-sm bg-zinc-950 border border-zinc-800 rounded-lg text-zinc-100 focus:outline-none focus:border-zinc-700"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="critical">Critical</option>
                </select>
              </div>
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium text-zinc-400">Task Description</label>
            <textarea
              id="task-input-description"
              placeholder="Describe requirements, URLs, submission links..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={2}
              className="w-full px-3 py-2 text-sm bg-zinc-950 border border-zinc-800 rounded-lg text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-zinc-700 resize-none"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-xs font-medium text-zinc-400">Deadline (Date & Time) *</label>
              <input
                id="task-input-deadline"
                type="datetime-local"
                required
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-zinc-950 border border-zinc-800 rounded-lg text-zinc-100 focus:outline-none focus:border-zinc-700"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-zinc-400">Estimated Duration (Hours)</label>
              <input
                id="task-input-hours"
                type="number"
                min="0.5"
                step="0.5"
                value={estimatedHours}
                onChange={(e) => setEstimatedHours(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-zinc-950 border border-zinc-800 rounded-lg text-zinc-100 focus:outline-none focus:border-zinc-700"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              id="btn-cancel-add-task"
              type="button"
              onClick={() => setShowAddForm(false)}
              className="px-3 py-1.5 text-xs font-medium text-zinc-400 hover:text-zinc-200 cursor-pointer"
            >
              Cancel
            </button>
            <button
              id="btn-submit-task"
              type="submit"
              className="px-4 py-1.5 text-xs font-medium bg-zinc-100 hover:bg-zinc-200 text-zinc-950 rounded-lg cursor-pointer"
            >
              Save Task
            </button>
          </div>
        </form>
      )}

      {/* Task List Grid */}
      {tasks.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12 px-4 border border-dashed border-zinc-800 rounded-xl text-center space-y-3 bg-zinc-900/10">
          <CheckCircle2 className="w-8 h-8 text-zinc-500" />
          <div>
            <h3 className="text-sm font-medium text-zinc-300">No Pending Tasks</h3>
            <p className="text-xs text-zinc-500 mt-1 max-w-sm">
              You have no pending tasks. Add tasks to schedule your future activities here.
            </p>
          </div>
        </div>
      ) : (
        <div id="tasks-grid" className="grid grid-cols-1 gap-3">
          {tasks
            .sort((a, b) => {
              // Sort by AI score (descending) first, or by deadline proximity
              if (a.aiPriorityScore !== undefined && b.aiPriorityScore !== undefined) {
                return b.aiPriorityScore - a.aiPriorityScore;
              }
              return new Date(a.deadline).getTime() - new Date(b.deadline).getTime();
            })
            .map((task) => {
              const isSelected = selectedTaskId === task.id;
              const dueInHours = (new Date(task.deadline).getTime() - Date.now()) / (1000 * 60 * 60);
              const isUrgent = dueInHours > 0 && dueInHours < 24;

              return (
                <div
                  id={`task-card-${task.id}`}
                  key={task.id}
                  onClick={() => onSelectTask(task)}
                  className={`group relative p-4 rounded-xl border cursor-pointer transition-all ${
                    isSelected
                      ? 'border-amber-500/80 bg-amber-500/[0.04]'
                      : 'border-zinc-850 bg-zinc-900/40 hover:border-zinc-700 hover:bg-zinc-900/60'
                  }`}
                >
                  {/* Category Pill and Countdown badge */}
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[10px] uppercase font-mono tracking-wider px-2 py-0.5 rounded bg-zinc-800 text-zinc-400">
                      {task.category}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <div className="flex items-center gap-1 text-[11px] font-mono font-medium text-zinc-400">
                        <Clock className="w-3 h-3 text-zinc-500" />
                        <span>{formatTimeRemaining(task.deadline)}</span>
                      </div>
                      {isUrgent && task.status !== 'completed' && (
                        <span className="flex items-center gap-0.5 px-1.5 py-0.5 text-[10px] font-bold uppercase rounded bg-red-500/15 border border-red-500/30 text-red-400 animate-pulse">
                          <AlertTriangle className="w-2.5 h-2.5" />
                          URGENT
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Task Content */}
                  <div className="flex items-start justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onUpdateTask(task.id, {
                              status: task.status === 'completed' ? 'pending' : 'completed'
                            });
                          }}
                          className="text-zinc-500 hover:text-zinc-300 transition-colors"
                        >
                          {task.status === 'completed' ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                          ) : (
                            <Circle className="w-4 h-4" />
                          )}
                        </button>
                        <h4
                          className={`text-sm font-medium tracking-tight transition-all ${
                            task.status === 'completed'
                              ? 'text-zinc-500 line-through'
                              : 'text-zinc-100 group-hover:text-white'
                          }`}
                        >
                          {task.title}
                        </h4>
                      </div>
                      <p className="text-xs text-zinc-400 line-clamp-2 pl-6">
                        {task.description || 'No details provided.'}
                      </p>
                    </div>

                    {/* AI Score Circular indicator / Priority Level badge */}
                    <div className="flex flex-col items-end shrink-0">
                      {task.aiPriorityScore !== undefined ? (
                        <div
                          className={`px-2 py-1 text-xs font-mono font-bold rounded border ${getPriorityColor(
                            task.priority,
                            task.aiPriorityScore
                          )}`}
                          title={`AI priority score: ${task.aiPriorityScore}/100`}
                        >
                          Priority {task.aiPriorityScore}%
                        </div>
                      ) : (
                        <div className={`px-2 py-0.5 text-[10px] font-bold uppercase rounded border ${getPriorityColor(task.priority)}`}>
                          {task.priority}
                        </div>
                      )}
                      <span className="text-[10px] text-zinc-500 font-mono mt-1">
                        Est. {task.estimatedHours}h
                      </span>
                    </div>
                  </div>

                  {/* AI Reasoning Preview */}
                  {task.aiReasoning && task.status !== 'completed' && (
                    <div className="mt-3 pt-2 border-t border-zinc-800/60 text-[11px] text-amber-500/90 leading-relaxed flex items-start gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 mt-0.5 text-amber-400 shrink-0" />
                      <span>{task.aiReasoning}</span>
                    </div>
                  )}

                  {/* Delete Button */}
                  <button
                    id={`btn-delete-task-${task.id}`}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteTask(task.id);
                    }}
                    className="absolute right-3 top-3 opacity-0 group-hover:opacity-100 text-zinc-600 hover:text-red-400 transition-opacity p-1 rounded hover:bg-zinc-800/50"
                    title="Delete task"
                  >
                    <Trash className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
        </div>
      )}
    </div>
  );
}
