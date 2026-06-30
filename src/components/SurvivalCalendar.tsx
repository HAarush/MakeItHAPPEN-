import React, { useState, useEffect } from 'react';
import { 
  Calendar, 
  Clock, 
  Play, 
  Check, 
  ChevronLeft, 
  ChevronRight, 
  Grid, 
  Layers, 
  ListTodo, 
  Flame, 
  TrendingUp, 
  CheckCircle2, 
  AlertTriangle, 
  Activity, 
  X, 
  Sparkles, 
  Plus, 
  CalendarDays, 
  Sliders,
  Pencil,
  Trash2
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Task, CalendarEvent } from '../types';

interface SurvivalCalendarProps {
  wakeUpTime: string;
  setWakeUpTime: (t: string) => void;
  sleepTime: string;
  setSleepTime: (t: string) => void;
  hasOffice: boolean;
  setHasOffice: (h: boolean) => void;
  officeStart: string;
  setOfficeStart: (t: string) => void;
  officeEnd: string;
  setOfficeEnd: (t: string) => void;
  transitMins: number;
  setTransitMins: (m: number) => void;
  lunchStart: string;
  setLunchStart: (t: string) => void;
  lunchEnd: string;
  setLunchEnd: (t: string) => void;
  dinnerStart: string;
  setDinnerStart: (t: string) => void;
  dinnerEnd: string;
  setDinnerEnd: (t: string) => void;
  calendarEvents: CalendarEvent[];
  isGeneratingOptimalCal: boolean;
  generateOptimalSchedule: () => void;
  tasks: Task[];
  onUpdateTask: (id: string, updates: Partial<Task>) => void;
  setTimerTask: (task: Task | null) => void;
  setTimerSeconds: React.Dispatch<React.SetStateAction<number>>;
  setTimerActive: (active: boolean) => void;
  setMainTab: (tab: any) => void;
  setSelectedTask: (task: Task | null) => void;
  pomodoroFocus?: number;
  onSaveEditedEvent?: (eventId: string, updatedEvent: CalendarEvent) => void;
  onDeleteEvent?: (eventId: string) => void;
  onAddCustomEvent?: (newEvent: CalendarEvent) => void;
}

// Time Helpers
const timeToMinutes = (timeStr: string) => {
  if (!timeStr) return 0;
  const [h, m] = timeStr.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
};

const minutesToTime = (mins: number) => {
  const h = Math.floor(mins / 60) % 24;
  const m = mins % 60;
  return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
};

const formatTimeToAMPM = (timeStr: string) => {
  if (!timeStr) return '';
  const parts = timeStr.split(':');
  if (parts.length < 2) return timeStr;
  let hour = parseInt(parts[0], 10);
  const min = parts[1];
  const ampm = hour >= 12 ? 'PM' : 'AM';
  hour = hour % 12;
  hour = hour ? hour : 12;
  return `${hour}:${min} ${ampm}`;
};

const isSameDay = (taskDeadline: string, year: number, month: number, dateNum: number) => {
  if (!taskDeadline) return false;
  try {
    const d = new Date(taskDeadline);
    if (isNaN(d.getTime())) return false;
    return d.getFullYear() === year && d.getMonth() === month && d.getDate() === dateNum;
  } catch (e) {
    return false;
  }
};

const getDaysInMonth = (year: number, month: number) => {
  return new Date(year, month + 1, 0).getDate();
};

const getFirstDayOfMonth = (year: number, month: number) => {
  return new Date(year, month, 1).getDay(); // 0 = Sunday, 1 = Monday ...
};

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

const WEEK_DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const SurvivalCalendar: React.FC<SurvivalCalendarProps> = ({
  wakeUpTime,
  setWakeUpTime,
  sleepTime,
  setSleepTime,
  hasOffice,
  setHasOffice,
  officeStart,
  setOfficeStart,
  officeEnd,
  setOfficeEnd,
  transitMins,
  setTransitMins,
  lunchStart,
  setLunchStart,
  lunchEnd,
  setLunchEnd,
  dinnerStart,
  setDinnerStart,
  dinnerEnd,
  setDinnerEnd,
  calendarEvents,
  isGeneratingOptimalCal,
  generateOptimalSchedule,
  tasks,
  onUpdateTask,
  setTimerTask,
  setTimerSeconds,
  setTimerActive,
  setMainTab,
  setSelectedTask,
  pomodoroFocus = 25,
  onSaveEditedEvent,
  onDeleteEvent,
  onAddCustomEvent,
}) => {
  // Navigation states
  const [viewMode, setViewMode] = useState<'daily' | 'weekly' | 'monthly' | 'yearly'>('daily');
  const [activeYear, setActiveYear] = useState(2026);
  const [activeMonth, setActiveMonth] = useState(5); // June (0-indexed is 5)
  const [selectedDay, setSelectedDay] = useState(28); // June 28, 2026

  // Modal states for editing and adding custom events
  const [editingEvent, setEditingEvent] = useState<CalendarEvent | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  // Form states for modal
  const [formTitle, setFormTitle] = useState('');
  const [formStartTime, setFormStartTime] = useState('');
  const [formEndTime, setFormEndTime] = useState('');
  const [formColorClass, setFormColorClass] = useState('bg-amber-500/10 text-amber-400 border-amber-500/20');
  const [formType, setFormType] = useState<'focus_task' | 'buffer' | 'routine'>('buffer');
  const [formCategory, setFormCategory] = useState('');

  const colorPresets = [
    { name: 'Amber Focus', class: 'bg-amber-500/10 text-amber-400 border-amber-500/20 font-bold' },
    { name: 'Blue Work', class: 'bg-blue-950/20 text-blue-400 border-blue-500/10' },
    { name: 'Emerald Meal', class: 'bg-emerald-950/20 text-emerald-400 border-emerald-500/10' },
    { name: 'Purple Meeting', class: 'bg-purple-500/10 text-purple-400 border-purple-500/20' },
    { name: 'Sky Task', class: 'bg-sky-500/10 text-sky-400 border-sky-500/20' },
    { name: 'Indigo Sleep', class: 'bg-indigo-950/20 text-indigo-400 border-indigo-500/10' },
    { name: 'Rose Alert', class: 'bg-rose-500/10 text-rose-400 border-rose-500/20' },
    { name: 'Slate Break', class: 'bg-zinc-900/40 text-slate-400 border-white/5' }
  ];

  const handleOpenEditModal = (ev: CalendarEvent) => {
    setEditingEvent(ev);
    setFormTitle(ev.title);
    setFormStartTime(ev.startTime);
    setFormEndTime(ev.endTime);
    setFormColorClass(ev.colorClass);
    setFormType(ev.type);
    setFormCategory(ev.category || '');
  };

  const handleOpenAddModal = () => {
    setIsAddModalOpen(true);
    setFormTitle('');
    setFormStartTime('10:00');
    setFormEndTime('11:00');
    setFormColorClass('bg-amber-500/10 text-amber-400 border-amber-500/20');
    setFormType('buffer');
    setFormCategory('');
  };

  const handleSaveEdit = () => {
    if (!editingEvent?.id) return;
    if (!formTitle.trim()) {
      alert('Event title is required');
      return;
    }
    if (onSaveEditedEvent) {
      onSaveEditedEvent(editingEvent.id, {
        ...editingEvent,
        title: formTitle,
        startTime: formStartTime,
        endTime: formEndTime,
        colorClass: formColorClass,
        type: formType,
        category: formCategory || undefined
      });
    }
    if (editingEvent.taskRefId) {
      onUpdateTask(editingEvent.taskRefId, { title: formTitle, category: formCategory || undefined });
    }
    setEditingEvent(null);
  };

  const handleDelete = (id: string) => {
    if (confirm('Are you sure you want to remove this event from your calendar?')) {
      if (onDeleteEvent) {
        onDeleteEvent(id);
      }
      setEditingEvent(null);
    }
  };

  const handleAddEvent = () => {
    if (!formTitle.trim()) {
      alert('Event title is required');
      return;
    }
    if (onAddCustomEvent) {
      onAddCustomEvent({
        title: formTitle,
        startTime: formStartTime,
        endTime: formEndTime,
        colorClass: formColorClass,
        type: formType,
        category: formCategory || undefined
      });
    }
    setIsAddModalOpen(false);
  };

  // Live clock tracker state
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentTime(new Date());
    }, 5000); // update every 5 seconds for responsive glowing marker
    return () => clearInterval(interval);
  }, []);

  // Compute live minutes from midnight
  const currentHour = currentTime.getHours();
  const currentMin = currentTime.getMinutes();
  const currentTimeMinutes = currentHour * 60 + currentMin;
  const currentTimeStr = `${currentHour.toString().padStart(2, '0')}:${currentMin.toString().padStart(2, '0')}`;

  // Check if system date is June 28, 2026 (for live marker display)
  const isSystemToday = activeYear === 2026 && activeMonth === 5; 

  // Format active schedule events
  const sortedEvents = [...calendarEvents].sort(
    (a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime)
  );

  // Helper to check if event is active right now
  const isEventActiveNow = (ev: CalendarEvent) => {
    if (!isSystemToday) return false;
    const start = timeToMinutes(ev.startTime);
    const end = timeToMinutes(ev.endTime);
    return currentTimeMinutes >= start && currentTimeMinutes < end;
  };

  // Weekly calculations
  const getWeekDates = () => {
    // Return the 7 dates of the week containing June 28, 2026
    const baseDate = new Date(2026, 5, 28); // June 28, 2026 (Sunday)
    const day = baseDate.getDay(); // 0 (Sunday)
    const diff = baseDate.getDate() - day + (day === 0 ? -6 : 1); // adjust when day is Sunday to start on Monday
    const monday = new Date(baseDate.setDate(diff));
    
    const dates = [];
    for (let i = 0; i < 7; i++) {
      const nextDay = new Date(monday);
      nextDay.setDate(monday.getDate() + i);
      dates.push(nextDay);
    }
    return dates;
  };

  const weekDates = getWeekDates();

  return (
    <div className="space-y-6">
      {/* Visual Header & Tab Switcher */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-gradient-to-r from-[#0c0c14] to-[#07070a] p-4 rounded-3xl border border-white/5 shadow-xl">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-amber-500/10 rounded-2xl border border-amber-500/20 text-amber-400">
            <CalendarDays className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm font-bold tracking-tight text-white flex items-center gap-2">
              Survival Calendar
              <span className="text-[10px] bg-red-500/10 text-red-400 px-2 py-0.5 rounded-full border border-red-500/20 font-mono font-semibold uppercase">
                Active Planner
              </span>
            </h2>
            <p className="text-[11px] text-slate-400">
              Interactive timeline & deadline manager linked directly with AI Copilot
            </p>
          </div>
        </div>

        {/* Tab Selector */}
        <div className="flex bg-[#07070a] p-1 rounded-2xl border border-white/5 self-start md:self-auto">
          {(['daily', 'weekly', 'monthly', 'yearly'] as const).map((mode) => (
            <button
              key={mode}
              onClick={() => setViewMode(mode)}
              className={`px-4 py-1.5 rounded-xl text-xs font-semibold capitalize transition-all cursor-pointer ${
                viewMode === mode
                  ? 'bg-amber-500 text-black shadow-lg shadow-amber-500/20 font-bold'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {mode}
            </button>
          ))}
        </div>
      </div>

      {/* Main Content Area */}
      <AnimatePresence mode="wait">
        {viewMode === 'daily' && (
          <motion.div
            key="daily"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.2 }}
            className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start"
          >
            {/* Left Column (5 cols): Routine & Travel Controls */}
            <div className="xl:col-span-5 space-y-6">
              <div className="bg-gradient-to-br from-[#0c0c14] to-[#07070a] border border-white/5 rounded-3xl p-6 space-y-4 shadow-xl relative overflow-hidden">
                <div className="absolute -right-10 -bottom-10 w-24 h-24 bg-amber-500/5 blur-[40px] rounded-full"></div>
                <div className="flex justify-between items-center pb-2 border-b border-white/5">
                  <h3 className="text-xs font-bold uppercase tracking-widest text-slate-400 flex items-center gap-1.5">
                    <Sliders className="w-4 h-4 text-amber-500" />
                    Routine Settings
                  </h3>
                  <button
                    type="button"
                    onClick={generateOptimalSchedule}
                    className="text-[10px] font-mono text-amber-400 hover:text-amber-300 transition-all underline cursor-pointer"
                  >
                    Recalculate
                  </button>
                </div>

                <p className="text-[11px] text-slate-400 leading-relaxed">
                  Adjust routine markers. The Copilot fits your dynamic study/work focus sessions directly in remaining gaps.
                </p>

                <div className="grid grid-cols-2 gap-3.5 pt-2">
                  <div className="space-y-1">
                    <label className="text-[9px] uppercase font-mono tracking-widest text-slate-400 block">Wake Up</label>
                    <input
                      type="time"
                      value={wakeUpTime}
                      onChange={(e) => setWakeUpTime(e.target.value)}
                      className="w-full bg-black/60 border border-white/5 rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none focus:border-amber-500/50"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[9px] uppercase font-mono tracking-widest text-slate-400 block">Sleep Time</label>
                    <input
                      type="time"
                      value={sleepTime}
                      onChange={(e) => setSleepTime(e.target.value)}
                      className="w-full bg-black/60 border border-white/5 rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none focus:border-amber-500/50"
                    />
                  </div>

                  <div className="col-span-2 p-3.5 bg-white/[0.01] border border-white/5 rounded-2xl space-y-3">
                    <div className="flex justify-between items-center">
                      <span className="text-[9px] uppercase font-mono tracking-widest text-slate-400">Work / School Hours</span>
                      <input
                        type="checkbox"
                        checked={hasOffice}
                        onChange={(e) => setHasOffice(e.target.checked)}
                        className="accent-amber-500 h-3.5 w-3.5 cursor-pointer"
                      />
                    </div>
                    {hasOffice && (
                      <div className="grid grid-cols-2 gap-3.5 pt-1">
                        <div className="space-y-1">
                          <label className="text-[8px] uppercase font-mono tracking-widest text-slate-500">Start Time</label>
                          <input
                            type="time"
                            value={officeStart}
                            onChange={(e) => setOfficeStart(e.target.value)}
                            className="w-full bg-black/80 border border-white/5 rounded-xl px-2.5 py-1 text-xs text-white focus:outline-none"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[8px] uppercase font-mono tracking-widest text-slate-500">End Time</label>
                          <input
                            type="time"
                            value={officeEnd}
                            onChange={(e) => setOfficeEnd(e.target.value)}
                            className="w-full bg-black/80 border border-white/5 rounded-xl px-2.5 py-1 text-xs text-white focus:outline-none"
                          />
                        </div>
                        <div className="col-span-2 space-y-1">
                          <label className="text-[8px] uppercase font-mono tracking-widest text-slate-500">Travel/Commute Time (Mins)</label>
                          <input
                            type="number"
                            min="0"
                            max="180"
                            value={transitMins}
                            onChange={(e) => setTransitMins(parseInt(e.target.value, 10) || 0)}
                            className="w-full bg-black/80 border border-white/5 rounded-xl px-2.5 py-1 text-xs text-white focus:outline-none"
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="space-y-1">
                    <label className="text-[9px] uppercase font-mono tracking-widest text-slate-400 block">Lunch Break</label>
                    <div className="flex gap-1.5 items-center">
                      <input
                        type="time"
                        value={lunchStart}
                        onChange={(e) => setLunchStart(e.target.value)}
                        className="w-full bg-black/60 border border-white/5 rounded-xl p-1 text-[10px] text-white focus:outline-none"
                      />
                      <span className="text-[9px] text-slate-600 font-mono">to</span>
                      <input
                        type="time"
                        value={lunchEnd}
                        onChange={(e) => setLunchEnd(e.target.value)}
                        className="w-full bg-black/60 border border-white/5 rounded-xl p-1 text-[10px] text-white focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[9px] uppercase font-mono tracking-widest text-slate-400 block">Dinner Break</label>
                    <div className="flex gap-1.5 items-center">
                      <input
                        type="time"
                        value={dinnerStart}
                        onChange={(e) => setDinnerStart(e.target.value)}
                        className="w-full bg-black/60 border border-white/5 rounded-xl p-1 text-[10px] text-white focus:outline-none"
                      />
                      <span className="text-[9px] text-slate-600 font-mono">to</span>
                      <input
                        type="time"
                        value={dinnerEnd}
                        onChange={(e) => setDinnerEnd(e.target.value)}
                        className="w-full bg-black/60 border border-white/5 rounded-xl p-1 text-[10px] text-white focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                {/* Clock Card */}
                <div className="bg-amber-500/5 border border-amber-500/10 p-3.5 rounded-2xl flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-amber-500 animate-pulse" />
                    <span className="text-[11px] font-mono text-slate-300">Live Workspace Time</span>
                  </div>
                  <span className="text-xs font-mono font-bold text-amber-400">
                    {currentTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                  </span>
                </div>
              </div>
            </div>

            {/* Right Column (7 cols): Beautiful Timeline with Real-Time Marker */}
            <div className="xl:col-span-7 space-y-4">
              <div className="bg-[#0b0b11] border border-white/5 rounded-3xl p-6 space-y-4 shadow-xl">
                <div className="flex items-center justify-between pb-2 border-b border-white/5 flex-wrap gap-2">
                  <h4 className="text-xs font-bold uppercase tracking-widest text-slate-400 flex items-center gap-1.5">
                    <Clock className="w-4 h-4 text-amber-500" />
                    Today's Hourly Schedule
                  </h4>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleOpenAddModal}
                      className="flex items-center gap-1 text-[10px] font-mono uppercase tracking-wider bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/20 px-2.5 py-1 rounded-lg transition-all cursor-pointer"
                    >
                      <Plus className="w-3 h-3" /> Add Event
                    </button>
                    <span className="text-[10px] font-mono text-slate-400">
                      Sunday, June 28, 2026
                    </span>
                  </div>
                </div>

                {isGeneratingOptimalCal ? (
                  <div className="text-center py-20 space-y-3">
                    <div className="w-6 h-6 border-2 border-amber-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
                    <p className="text-[10px] font-mono uppercase tracking-widest text-slate-500">Recalculating optimal study blocks...</p>
                  </div>
                ) : sortedEvents.length === 0 ? (
                  <div className="text-center py-16 border border-dashed border-white/5 rounded-2xl bg-white/[0.01] space-y-2">
                    <p className="text-xs text-slate-500">No events found. Add pending tasks to auto-generate your routine.</p>
                  </div>
                ) : (
                  <div className="space-y-3 relative before:absolute before:left-[19px] before:top-4 before:bottom-4 before:w-0.5 before:bg-white/5">
                    {/* Render helper to list events & inject current time tracker line */}
                    {(() => {
                      const listNodes: React.ReactNode[] = [];
                      let trackerInserted = false;

                      // Insert tracker before everything if time is early
                      const firstEventStart = timeToMinutes(sortedEvents[0]?.startTime);
                      if (isSystemToday && currentTimeMinutes < firstEventStart && !trackerInserted) {
                        listNodes.push(
                          <div key="live-tracker-top" className="flex items-center gap-3 my-2 pl-12 animate-pulse">
                            <div className="h-[1.5px] bg-red-500/60 flex-1 rounded-full shadow-[0_0_8px_rgba(239,68,68,0.5)]"></div>
                            <span className="text-[9px] font-mono font-extrabold bg-red-500 text-white px-2 py-0.5 rounded-full shadow-lg">
                              NOW • {formatTimeToAMPM(currentTimeStr)}
                            </span>
                            <div className="h-[1.5px] bg-red-500/60 flex-1 rounded-full shadow-[0_0_8px_rgba(239,68,68,0.5)]"></div>
                          </div>
                        );
                        trackerInserted = true;
                      }

                      sortedEvents.forEach((ev, idx) => {
                        const isTask = ev.type === 'focus_task';
                        const isActive = isEventActiveNow(ev);
                        const startMin = timeToMinutes(ev.startTime);
                        const endMin = timeToMinutes(ev.endTime);

                        listNodes.push(
                          <div 
                            key={ev.id || idx} 
                            className={`flex items-start gap-4 relative transition-all duration-300 ${
                              isActive ? 'scale-[1.01]' : 'opacity-85 hover:opacity-100'
                            }`}
                          >
                            {/* Dot indicator */}
                            <div className="absolute left-[15px] top-4 z-10">
                              <div className={`w-2.5 h-2.5 rounded-full border-2 ${
                                isActive 
                                  ? 'bg-amber-400 border-amber-500 scale-125 animate-ping' 
                                  : ev.type === 'focus_task' 
                                    ? 'bg-amber-500/30 border-amber-500' 
                                    : 'bg-slate-700 border-slate-600'
                              }`}></div>
                            </div>

                            {/* Time Column (Intuitive, Clean formatting) */}
                            <div className="w-24 shrink-0 text-left font-mono font-medium text-slate-400 mt-2 text-[10px] pl-6">
                              <span className="block font-bold text-white">{formatTimeToAMPM(ev.startTime)}</span>
                              <span className="block text-slate-500 text-[9px]">{formatTimeToAMPM(ev.endTime)}</span>
                            </div>

                            {/* Event Block Card */}
                            <div className={`flex-1 p-3.5 rounded-2xl border transition-all ${
                              isActive 
                                ? 'bg-amber-500/10 border-amber-500/40 shadow-[0_0_20px_rgba(245,158,11,0.1)]' 
                                : ev.colorClass
                            }`}>
                              <div className="flex justify-between items-start gap-2">
                                <div>
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    <p className="text-xs font-bold leading-snug text-white">{ev.title}</p>
                                    {isActive && (
                                      <span className="text-[8px] bg-amber-500 text-black font-extrabold px-1.5 py-0.5 rounded-full animate-pulse uppercase">
                                        ⚡ ACTIVE NOW
                                      </span>
                                    )}
                                  </div>
                                  {isTask && ev.category && (
                                    <span className="inline-block mt-1.5 px-2 py-0.5 rounded-lg bg-amber-500/10 text-[9px] uppercase font-mono tracking-wider text-amber-400 border border-amber-500/20">
                                      {ev.category}
                                    </span>
                                  )}
                                </div>

                                <div className="flex gap-1.5 shrink-0 items-center">
                                  {isTask && (
                                    <>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          const matched = tasks.find(t => t.id === ev.taskRefId);
                                          if (matched) {
                                            setSelectedTask(matched);
                                            setTimerTask(matched);
                                            setTimerSeconds(pomodoroFocus * 60);
                                            setTimerActive(true);
                                            setMainTab('focus');
                                          }
                                        }}
                                        className="p-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 transition-colors cursor-pointer border border-white/5"
                                        title="Start Focus Session"
                                      >
                                        <Play className="w-3 h-3 text-amber-400" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          if (ev.taskRefId) {
                                            onUpdateTask(ev.taskRefId, { status: 'completed' });
                                          }
                                        }}
                                        className="p-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 transition-colors cursor-pointer border border-white/5"
                                        title="Mark Complete"
                                      >
                                        <Check className="w-3 h-3 text-emerald-400" />
                                      </button>
                                    </>
                                  )}
                                  {ev.id !== 'active-timer-event' && (
                                    <button
                                      type="button"
                                      onClick={() => handleOpenEditModal(ev)}
                                      className="p-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 transition-colors cursor-pointer border border-white/5"
                                      title="Edit Calendar Event"
                                    >
                                      <Pencil className="w-3 h-3 text-amber-400" />
                                    </button>
                                  )}
                                </div>
                              </div>

                              {/* Progress bar inside active block */}
                              {isActive && (
                                <div className="mt-3.5 space-y-1 bg-white/5 p-2 rounded-xl border border-white/5">
                                  <div className="flex justify-between text-[9px] text-slate-400 font-mono">
                                    <span>Time Progress</span>
                                    <span>{Math.floor(((currentTimeMinutes - startMin) / (endMin - startMin)) * 100)}%</span>
                                  </div>
                                  <div className="h-1 w-full bg-white/10 rounded-full overflow-hidden">
                                    <div 
                                      className="h-full bg-amber-500 transition-all duration-1000"
                                      style={{ width: `${Math.min(100, Math.max(0, ((currentTimeMinutes - startMin) / (endMin - startMin)) * 100))}%` }}
                                    ></div>
                                  </div>
                                </div>
                              )}
                            </div>
                          </div>
                        );

                        // Render chronological tracker line between events
                        const nextEvent = sortedEvents[idx + 1];
                        if (nextEvent) {
                          const nextStart = timeToMinutes(nextEvent.startTime);
                          if (isSystemToday && currentTimeMinutes >= endMin && currentTimeMinutes < nextStart && !trackerInserted) {
                            listNodes.push(
                              <div key="live-tracker-interleaved" className="flex items-center gap-3 my-3 pl-12 animate-pulse">
                                <div className="h-[1.5px] bg-red-500/60 flex-1 rounded-full shadow-[0_0_8px_rgba(239,68,68,0.5)]"></div>
                                <span className="text-[9px] font-mono font-extrabold bg-red-500 text-white px-2 py-0.5 rounded-full shadow-lg">
                                  NOW • {formatTimeToAMPM(currentTimeStr)}
                                </span>
                                <div className="h-[1.5px] bg-red-500/60 flex-1 rounded-full shadow-[0_0_8px_rgba(239,68,68,0.5)]"></div>
                              </div>
                            );
                            trackerInserted = true;
                          }
                        }
                      });

                      // Render tracker at end if not already placed
                      const lastEvent = sortedEvents[sortedEvents.length - 1];
                      if (lastEvent) {
                        const lastEnd = timeToMinutes(lastEvent.endTime);
                        if (isSystemToday && currentTimeMinutes >= lastEnd && !trackerInserted) {
                          listNodes.push(
                            <div key="live-tracker-bottom" className="flex items-center gap-3 my-2 pl-12 animate-pulse">
                              <div className="h-[1.5px] bg-red-500/60 flex-1 rounded-full shadow-[0_0_8px_rgba(239,68,68,0.5)]"></div>
                              <span className="text-[9px] font-mono font-extrabold bg-red-500 text-white px-2 py-0.5 rounded-full shadow-lg">
                                NOW • {formatTimeToAMPM(currentTimeStr)}
                              </span>
                              <div className="h-[1.5px] bg-red-500/60 flex-1 rounded-full shadow-[0_0_8px_rgba(239,68,68,0.5)]"></div>
                            </div>
                          );
                          trackerInserted = true;
                        }
                      }

                      return listNodes;
                    })()}
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        )}

        {viewMode === 'weekly' && (
          <motion.div
            key="weekly"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.2 }}
            className="space-y-6"
          >
            {/* Weekly Header Details */}
            <div className="bg-gradient-to-br from-[#0c0c14] to-transparent border border-white/5 rounded-3xl p-6 shadow-xl">
              <h3 className="text-xs font-bold uppercase tracking-widest text-slate-400 mb-2">Weekly Completion Overview</h3>
              <p className="text-xs text-slate-400 mb-4 max-w-xl">
                Track academic and assignment deadlines scheduled across the week of June 22 to June 28, 2026.
              </p>
              
              {/* Overall Completion Metric */}
              {(() => {
                const weeklyTasks = tasks.filter(t => {
                  return weekDates.some(wd => isSameDay(t.deadline, wd.getFullYear(), wd.getMonth(), wd.getDate()));
                });
                const completed = weeklyTasks.filter(t => t.status === 'completed').length;
                const percent = weeklyTasks.length > 0 ? Math.round((completed / weeklyTasks.length) * 100) : 0;
                
                return (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center bg-white/[0.01] border border-white/5 p-4 rounded-2xl">
                    <div className="space-y-1">
                      <span className="text-[10px] font-mono text-slate-500 uppercase">WEEKLY COMPLETION</span>
                      <p className="text-2xl font-bold font-mono text-amber-400">{percent}%</p>
                    </div>
                    <div className="md:col-span-2 space-y-2">
                      <div className="flex justify-between text-xs font-medium text-slate-300">
                        <span>Total Assignments Due</span>
                        <span>{completed} / {weeklyTasks.length} Done</span>
                      </div>
                      <div className="h-1.5 w-full bg-white/10 rounded-full overflow-hidden">
                        <div className="h-full bg-amber-500 transition-all duration-500" style={{ width: `${percent}%` }}></div>
                      </div>
                    </div>
                  </div>
                );
              })()}
            </div>

            {/* 7-Day Grid Cards */}
            <div className="grid grid-cols-1 md:grid-cols-7 gap-4">
              {weekDates.map((dateObj, index) => {
                const dYear = dateObj.getFullYear();
                const dMonth = dateObj.getMonth();
                const dDateNum = dateObj.getDate();
                const dDayOfWeek = WEEK_DAYS[dateObj.getDay()];
                const isToday = dDateNum === 28; // June 28, 2026

                // Filter tasks due on this date
                const dueTasks = tasks.filter(t => isSameDay(t.deadline, dYear, dMonth, dDateNum));
                const completedCount = dueTasks.filter(t => t.status === 'completed').length;
                const completionPercentage = dueTasks.length > 0 ? Math.round((completedCount / dueTasks.length) * 100) : 0;

                return (
                  <div 
                    key={index} 
                    onClick={() => {
                      setSelectedDay(dDateNum);
                      setViewMode('monthly');
                    }}
                    className={`bg-gradient-to-b border rounded-2xl p-4 flex flex-col justify-between min-h-[220px] transition-all cursor-pointer hover:border-amber-500/30 ${
                      isToday 
                        ? 'from-amber-500/10 to-transparent border-amber-500/40 shadow-lg shadow-amber-500/5' 
                        : 'from-white/[0.03] to-transparent border-white/5'
                    }`}
                  >
                    <div>
                      {/* Day Label */}
                      <div className="flex justify-between items-center border-b border-white/5 pb-2 mb-2">
                        <span className="text-xs font-extrabold uppercase tracking-wider text-slate-300">{dDayOfWeek}</span>
                        <span className={`text-xs font-mono font-bold px-2 py-0.5 rounded-full ${
                          isToday ? 'bg-amber-500 text-black' : 'bg-white/5 text-slate-400'
                        }`}>
                          {dDateNum}
                        </span>
                      </div>

                      {/* Day summary */}
                      <span className="text-[9px] font-mono text-slate-500 block mb-3">
                        {dueTasks.length} {dueTasks.length === 1 ? 'task' : 'tasks'} scheduled
                      </span>

                      {/* Micro Task Checklist */}
                      <div className="space-y-2 max-h-[140px] overflow-y-auto pr-1">
                        {dueTasks.map(t => (
                          <div 
                            key={t.id} 
                            className="bg-black/40 border border-white/5 p-1.5 rounded-xl text-left text-[10px] space-y-1 hover:border-white/10"
                            onClick={(e) => {
                              e.stopPropagation(); // prevent card click
                              setSelectedTask(t);
                            }}
                          >
                            <div className="flex items-center gap-1.5 justify-between">
                              <span className={`truncate max-w-[85px] font-medium leading-tight ${
                                t.status === 'completed' ? 'line-through text-slate-500' : 'text-slate-300'
                              }`}>
                                {t.title}
                              </span>
                              <span className={`text-[7px] font-bold px-1 py-0.1 uppercase rounded shrink-0 ${
                                t.priority === 'critical' ? 'bg-red-500/20 text-red-400' :
                                t.priority === 'high' ? 'bg-amber-500/20 text-amber-400' :
                                'bg-blue-500/10 text-blue-400'
                              }`}>
                                {t.priority[0]}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Progress Bar */}
                    {dueTasks.length > 0 && (
                      <div className="mt-4 space-y-1 border-t border-white/5 pt-2">
                        <div className="flex justify-between text-[8px] font-mono text-slate-500">
                          <span>Complete</span>
                          <span>{completionPercentage}%</span>
                        </div>
                        <div className="h-1 bg-white/5 rounded-full overflow-hidden">
                          <div className="h-full bg-amber-500" style={{ width: `${completionPercentage}%` }}></div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </motion.div>
        )}

        {viewMode === 'monthly' && (
          <motion.div
            key="monthly"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.2 }}
            className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start"
          >
            {/* Monthly Grid (8 cols) */}
            <div className="xl:col-span-8 bg-gradient-to-br from-[#0c0c14] to-[#07070a] border border-white/5 rounded-3xl p-6 shadow-xl space-y-6">
              {/* Header Navigation */}
              <div className="flex items-center justify-between border-b border-white/5 pb-4">
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-bold text-white tracking-tight">
                    {MONTH_NAMES[activeMonth]} {activeYear}
                  </h3>
                  <span className="text-[10px] bg-amber-500/10 text-amber-400 border border-amber-500/20 px-2.5 py-0.5 rounded-full font-mono font-medium">
                    June 2026 Deadlines
                  </span>
                </div>

                <div className="flex items-center gap-1 bg-[#07070a] p-1 rounded-xl border border-white/5">
                  <button
                    onClick={() => {
                      if (activeMonth === 0) {
                        setActiveMonth(11);
                        setActiveYear(activeYear - 1);
                      } else {
                        setActiveMonth(activeMonth - 1);
                      }
                    }}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 cursor-pointer"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => {
                      setActiveYear(2026);
                      setActiveMonth(5); // June
                      setSelectedDay(28);
                    }}
                    className="px-2.5 py-1 text-[10px] font-mono text-slate-400 hover:text-white cursor-pointer"
                  >
                    June 2026
                  </button>
                  <button
                    onClick={() => {
                      if (activeMonth === 11) {
                        setActiveMonth(0);
                        setActiveYear(activeYear + 1);
                      } else {
                        setActiveMonth(activeMonth + 1);
                      }
                    }}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 cursor-pointer"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Grid Days of Week */}
              <div className="grid grid-cols-7 gap-2 text-center text-[10px] font-mono uppercase tracking-wider text-slate-500 font-bold">
                {WEEK_DAYS.map(day => (
                  <div key={day}>{day}</div>
                ))}
              </div>

              {/* Grid Days Boxes */}
              <div className="grid grid-cols-7 gap-2">
                {(() => {
                  const firstDayOffset = getFirstDayOfMonth(activeYear, activeMonth);
                  const totalDays = getDaysInMonth(activeYear, activeMonth);
                  const gridCells = [];

                  // Offset blank cells
                  for (let i = 0; i < firstDayOffset; i++) {
                    gridCells.push(<div key={`blank-${i}`} className="bg-transparent min-h-[85px] border border-transparent"></div>);
                  }

                  // Day cells
                  for (let dNum = 1; dNum <= totalDays; dNum++) {
                    const isToday = activeYear === 2026 && activeMonth === 5 && dNum === 28;
                    const isSelected = selectedDay === dNum;
                    
                    // Filter tasks due on this date
                    const dayTasks = tasks.filter(t => isSameDay(t.deadline, activeYear, activeMonth, dNum));
                    const pendingTasksCount = dayTasks.filter(t => t.status !== 'completed').length;

                    gridCells.push(
                      <div
                        key={`day-${dNum}`}
                        onClick={() => setSelectedDay(dNum)}
                        className={`min-h-[85px] p-2 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between text-left ${
                          isSelected 
                            ? 'bg-amber-500/10 border-amber-500 shadow-md shadow-amber-500/5' 
                            : isToday 
                              ? 'bg-amber-500/5 border-amber-500/30' 
                              : 'bg-black/30 border-white/5 hover:border-white/20'
                        }`}
                      >
                        <div className="flex justify-between items-start">
                          <span className={`text-[11px] font-mono font-bold ${
                            isSelected ? 'text-amber-400' : isToday ? 'text-amber-500 font-extrabold' : 'text-slate-300'
                          }`}>
                            {dNum}
                          </span>
                          {pendingTasksCount > 0 && (
                            <span className="w-4 h-4 bg-red-500 text-white text-[8px] font-bold rounded-full flex items-center justify-center animate-pulse">
                              {pendingTasksCount}
                            </span>
                          )}
                        </div>

                        {/* List micro items */}
                        <div className="space-y-1">
                          {dayTasks.slice(0, 2).map(t => (
                            <div 
                              key={t.id} 
                              className="text-[8px] font-mono px-1 py-0.5 rounded truncate max-w-[80px]"
                              style={{ 
                                backgroundColor: t.status === 'completed' ? 'rgba(16,185,129,0.1)' : 'rgba(245,158,11,0.1)',
                                color: t.status === 'completed' ? '#10b981' : '#f59e0b',
                                border: t.status === 'completed' ? '1px solid rgba(16,185,129,0.2)' : '1px solid rgba(245,158,11,0.2)'
                              }}
                            >
                              {t.title}
                            </div>
                          ))}
                          {dayTasks.length > 2 && (
                            <span className="text-[7px] text-slate-500 font-mono italic">
                              +{dayTasks.length - 2} more
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  }

                  return gridCells;
                })()}
              </div>
            </div>

            {/* Selected Day details (4 cols) */}
            <div className="xl:col-span-4 space-y-4">
              <div className="bg-gradient-to-br from-[#0c0c14] to-[#07070a] border border-white/5 rounded-3xl p-6 shadow-xl space-y-4">
                <div className="flex justify-between items-center border-b border-white/5 pb-2">
                  <h4 className="text-xs font-bold uppercase tracking-widest text-slate-400">
                    Day Deadlines
                  </h4>
                  <span className="text-xs font-mono font-bold text-amber-400 bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded-lg">
                    {MONTH_NAMES[activeMonth]} {selectedDay}, {activeYear}
                  </span>
                </div>

                {(() => {
                  const dayTasks = tasks.filter(t => isSameDay(t.deadline, activeYear, activeMonth, selectedDay));

                  if (dayTasks.length === 0) {
                    return (
                      <div className="text-center py-12 text-slate-500 space-y-2">
                        <CheckCircle2 className="w-6 h-6 text-emerald-400 mx-auto" />
                        <p className="text-xs font-medium text-slate-300">Clean Slate!</p>
                        <p className="text-[10px] text-slate-500 leading-relaxed">
                          No assignments or studies scheduled due on this day. Excellent for organizing or catching up.
                        </p>
                      </div>
                    );
                  }

                  return (
                    <div className="space-y-3">
                      {dayTasks.map(t => (
                        <div 
                          key={t.id} 
                          className="bg-black/40 border border-white/5 p-3 rounded-2xl space-y-2 hover:border-white/10 transition-all"
                        >
                          <div className="flex justify-between items-start gap-1">
                            <div>
                              <p className="text-xs font-bold text-white leading-snug">{t.title}</p>
                              <span className="inline-block mt-1 px-1.5 py-0.2 rounded bg-amber-500/10 border border-amber-500/20 text-[8px] uppercase tracking-wider font-mono text-amber-400">
                                {t.category}
                              </span>
                            </div>
                            <span className={`text-[8px] font-mono uppercase font-bold px-1.5 py-0.5 rounded ${
                              t.priority === 'critical' ? 'bg-red-500/20 text-red-400 border border-red-500/30' :
                              t.priority === 'high' ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30' :
                              'bg-blue-500/10 text-blue-400'
                            }`}>
                              {t.priority}
                            </span>
                          </div>

                          <div className="flex items-center justify-between border-t border-white/5 pt-2 text-[10px] text-slate-400 font-mono">
                            <span>Status: {t.status}</span>
                            <div className="flex gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedTask(t);
                                  setTimerTask(t);
                                  setTimerSeconds(pomodoroFocus * 60);
                                  setTimerActive(true);
                                  setMainTab('focus');
                                }}
                                className="px-2 py-0.5 rounded bg-amber-500 text-black font-semibold text-[9px] cursor-pointer hover:bg-amber-400 flex items-center gap-0.5"
                              >
                                <Play className="w-2.5 h-2.5" /> Study
                              </button>
                              <button
                                type="button"
                                onClick={() => onUpdateTask(t.id, { status: t.status === 'completed' ? 'pending' : 'completed' })}
                                className="p-1 rounded bg-white/5 hover:bg-white/10 text-slate-300 cursor-pointer border border-white/5"
                              >
                                <Check className="w-2.5 h-2.5 text-emerald-400" />
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  );
                })()}
              </div>
            </div>
          </motion.div>
        )}

        {viewMode === 'yearly' && (
          <motion.div
            key="yearly"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.2 }}
            className="grid grid-cols-1 md:grid-cols-4 gap-4"
          >
            {MONTH_NAMES.map((mName, idx) => {
              // Count tasks due in this specific month
              const monthTasks = tasks.filter(t => {
                if (!t.deadline) return false;
                try {
                  const d = new Date(t.deadline);
                  return d.getFullYear() === activeYear && d.getMonth() === idx;
                } catch {
                  return false;
                }
              });
              const completedCount = monthTasks.filter(t => t.status === 'completed').length;
              const pendingCount = monthTasks.length - completedCount;

              return (
                <div
                  key={idx}
                  onClick={() => {
                    setActiveMonth(idx);
                    setViewMode('monthly');
                  }}
                  className={`bg-gradient-to-br from-white/[0.02] to-transparent border rounded-2xl p-4 text-left transition-all hover:border-amber-500/20 cursor-pointer flex flex-col justify-between h-[150px] ${
                    idx === activeMonth 
                      ? 'border-amber-500/40 bg-amber-500/5' 
                      : 'border-white/5'
                  }`}
                >
                  <div>
                    <div className="flex justify-between items-center border-b border-white/5 pb-2 mb-2">
                      <span className="text-xs font-bold text-white">{mName}</span>
                      <span className="text-[9px] font-mono text-slate-500">2026</span>
                    </div>

                    <div className="space-y-1">
                      <div className="flex justify-between text-[10px] text-slate-400">
                        <span>Total Deliverables</span>
                        <span className="font-mono text-white font-semibold">{monthTasks.length}</span>
                      </div>
                      <div className="flex justify-between text-[10px] text-slate-400">
                        <span>Pending Assignments</span>
                        <span className="font-mono text-amber-400 font-semibold">{pendingCount}</span>
                      </div>
                    </div>
                  </div>

                  {monthTasks.length > 0 ? (
                    <div className="space-y-1.5 border-t border-white/5 pt-2">
                      <div className="flex justify-between text-[8px] font-mono text-slate-500">
                        <span>Month Progress</span>
                        <span>{Math.round((completedCount / monthTasks.length) * 100)}%</span>
                      </div>
                      <div className="h-1 bg-white/5 rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-emerald-500" 
                          style={{ width: `${Math.round((completedCount / monthTasks.length) * 100)}%` }}
                        ></div>
                      </div>
                    </div>
                  ) : (
                    <span className="text-[8px] text-slate-600 font-mono uppercase tracking-widest block border-t border-white/5 pt-2">
                      No active milestones
                    </span>
                  )}
                </div>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>

      {/* ================= EDIT EVENT MODAL ================= */}
      <AnimatePresence>
        {editingEvent && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.2 }}
              className="w-full max-w-md bg-[#0b0b12] border border-white/10 rounded-2xl p-6 shadow-2xl relative space-y-4 text-slate-200"
            >
              <button
                type="button"
                onClick={() => setEditingEvent(null)}
                className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-500 hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="space-y-1">
                <h3 className="text-sm font-bold uppercase tracking-widest text-slate-400 text-left">Edit Calendar Event</h3>
                <p className="text-[11px] text-slate-500 text-left">Modify details of this time slot. Some edits will also update task references.</p>
              </div>

              <div className="space-y-3 pt-2 text-left">
                {/* Title */}
                <div className="space-y-1">
                  <label className="text-[9px] uppercase font-mono tracking-widest text-slate-400 block">Event Title</label>
                  <input
                    type="text"
                    value={formTitle}
                    onChange={(e) => setFormTitle(e.target.value)}
                    placeholder="Enter event title..."
                    className="w-full bg-black/60 border border-white/5 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500/50"
                  />
                </div>

                {/* Time row */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[9px] uppercase font-mono tracking-widest text-slate-400 block">Start Time</label>
                    <input
                      type="time"
                      value={formStartTime}
                      onChange={(e) => setFormStartTime(e.target.value)}
                      className="w-full bg-black/60 border border-white/5 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500/50"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[9px] uppercase font-mono tracking-widest text-slate-400 block">End Time</label>
                    <input
                      type="time"
                      value={formEndTime}
                      onChange={(e) => setFormEndTime(e.target.value)}
                      className="w-full bg-black/60 border border-white/5 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500/50"
                    />
                  </div>
                </div>

                {/* Event Type & Category */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[9px] uppercase font-mono tracking-widest text-slate-400 block">Type</label>
                    <select
                      value={formType}
                      onChange={(e: any) => setFormType(e.target.value)}
                      className="w-full bg-black/60 border border-white/5 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500/50"
                    >
                      <option value="routine">Routine</option>
                      <option value="focus_task">Focus Task</option>
                      <option value="buffer">Break / Buffer</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-[9px] uppercase font-mono tracking-widest text-slate-400 block">Category (Optional)</label>
                    <input
                      type="text"
                      value={formCategory}
                      onChange={(e) => setFormCategory(e.target.value)}
                      placeholder="e.g. Study, Leisure..."
                      className="w-full bg-black/60 border border-white/5 rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
                    />
                  </div>
                </div>

                {/* Color Selector */}
                <div className="space-y-1.5">
                  <label className="text-[9px] uppercase font-mono tracking-widest text-slate-400 block">Visual Theme / Color</label>
                  <div className="grid grid-cols-4 gap-1.5">
                    {colorPresets.map((p, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setFormColorClass(p.class)}
                        className={`py-1 px-1.5 rounded-lg text-[9px] truncate border text-center transition-all cursor-pointer ${
                          formColorClass === p.class 
                            ? 'border-amber-400 bg-amber-500/10 font-bold scale-105 text-white' 
                            : 'border-white/5 hover:border-white/20'
                        }`}
                        title={p.name}
                      >
                        {p.name.split(' ')[0]}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Bottom Buttons */}
              <div className="flex justify-between items-center pt-4 border-t border-white/5">
                <button
                  type="button"
                  onClick={() => handleDelete(editingEvent.id!)}
                  className="flex items-center gap-1.5 text-xs text-red-400 hover:text-red-300 transition-all font-medium cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Remove Event
                </button>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingEvent(null)}
                    className="px-3 py-1.5 rounded-xl text-xs text-slate-400 hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveEdit}
                    className="px-4 py-1.5 rounded-xl text-xs bg-amber-500 hover:bg-amber-400 text-black font-semibold transition-all cursor-pointer"
                  >
                    Save Changes
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ================= ADD CUSTOM EVENT MODAL ================= */}
      <AnimatePresence>
        {isAddModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.2 }}
              className="w-full max-w-md bg-[#0b0b12] border border-white/10 rounded-2xl p-6 shadow-2xl relative space-y-4 text-slate-200"
            >
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-500 hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="space-y-1">
                <h3 className="text-sm font-bold uppercase tracking-widest text-slate-400 text-left">Add Custom Calendar Event</h3>
                <p className="text-[11px] text-slate-500 text-left">Create a specific item manually directly inside your calendar flow.</p>
              </div>

              <div className="space-y-3 pt-2 text-left">
                {/* Title */}
                <div className="space-y-1">
                  <label className="text-[9px] uppercase font-mono tracking-widest text-slate-400 block">Event Title</label>
                  <input
                    type="text"
                    value={formTitle}
                    onChange={(e) => setFormTitle(e.target.value)}
                    placeholder="e.g. Read Physics textbook, Stretch, Meet Friend..."
                    className="w-full bg-black/60 border border-white/5 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500/50"
                  />
                </div>

                {/* Time row */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[9px] uppercase font-mono tracking-widest text-slate-400 block">Start Time</label>
                    <input
                      type="time"
                      value={formStartTime}
                      onChange={(e) => setFormStartTime(e.target.value)}
                      className="w-full bg-black/60 border border-white/5 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500/50"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[9px] uppercase font-mono tracking-widest text-slate-400 block">End Time</label>
                    <input
                      type="time"
                      value={formEndTime}
                      onChange={(e) => setFormEndTime(e.target.value)}
                      className="w-full bg-black/60 border border-white/5 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500/50"
                    />
                  </div>
                </div>

                {/* Event Type & Category */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[9px] uppercase font-mono tracking-widest text-slate-400 block">Type</label>
                    <select
                      value={formType}
                      onChange={(e: any) => setFormType(e.target.value)}
                      className="w-full bg-black/60 border border-white/5 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500/50"
                    >
                      <option value="buffer">Break / Buffer</option>
                      <option value="focus_task">Focus Task</option>
                      <option value="routine">Routine</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-[9px] uppercase font-mono tracking-widest text-slate-400 block">Category (Optional)</label>
                    <input
                      type="text"
                      value={formCategory}
                      onChange={(e) => setFormCategory(e.target.value)}
                      placeholder="e.g. Health, Leisure..."
                      className="w-full bg-black/60 border border-white/5 rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
                    />
                  </div>
                </div>

                {/* Color Selector */}
                <div className="space-y-1.5">
                  <label className="text-[9px] uppercase font-mono tracking-widest text-slate-400 block">Visual Theme / Color</label>
                  <div className="grid grid-cols-4 gap-1.5">
                    {colorPresets.map((p, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setFormColorClass(p.class)}
                        className={`py-1 px-1.5 rounded-lg text-[9px] truncate border text-center transition-all cursor-pointer ${
                          formColorClass === p.class 
                            ? 'border-amber-400 bg-amber-500/10 font-bold scale-105 text-white' 
                            : 'border-white/5 hover:border-white/20'
                        }`}
                        title={p.name}
                      >
                        {p.name.split(' ')[0]}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Bottom Buttons */}
              <div className="flex justify-end gap-2 pt-4 border-t border-white/5">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-3 py-1.5 rounded-xl text-xs text-slate-400 hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleAddEvent}
                  className="px-4 py-1.5 rounded-xl text-xs bg-amber-500 hover:bg-amber-400 text-black font-semibold transition-all cursor-pointer"
                >
                  Create Event
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
