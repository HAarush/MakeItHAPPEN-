import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Sparkles, Compass, Calendar, Mic, User, Sliders, HelpCircle, Info } from 'lucide-react';
import confetti from 'canvas-confetti';
import { Task, Habit, ProductivityRecommendation, VoiceMessage, SurvivalStep, CalendarEvent } from './types';
import { CommitmentsBoard } from './components/CommitmentsBoard';
import { FocusedActionZone } from './components/FocusedActionZone';
import { SurvivalCalendar } from './components/SurvivalCalendar';
import { AIRecommendationsHabits } from './components/AIRecommendationsHabits';
import { CompanionConsole } from './components/CompanionConsole';
import { SettingsPanel } from './components/SettingsPanel';
import { HelpTutorial } from './components/HelpTutorial';
import { AboutPanel } from './components/AboutPanel';
import { DEFAULT_SETTINGS, getThemeClasses, CANVAS_ATMOSPHERES, AppSettings } from './utils/theme';

const timeToMinutes = (timeStr: string) => {
  if (!timeStr) return 0;
  const parts = timeStr.split(':');
  return parseInt(parts[0], 10) * 60 + parseInt(parts[1], 10);
};

const minutesToTime = (mins: number) => {
  const h = Math.floor(mins / 60) % 24;
  const m = mins % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
};

const calculateNextDeadline = (
  currentDeadlineISO: string,
  recurrence?: 'none' | 'daily' | 'weekly' | 'monthly' | 'custom',
  interval: number = 1
): string => {
  const d = new Date(currentDeadlineISO);
  if (isNaN(d.getTime())) return new Date().toISOString();
  const step = Math.max(1, interval);
  switch (recurrence) {
    case 'daily':
      d.setDate(d.getDate() + step);
      break;
    case 'weekly':
      d.setDate(d.getDate() + 7 * step);
      break;
    case 'monthly':
      d.setMonth(d.getMonth() + step);
      break;
    case 'custom':
      d.setDate(d.getDate() + step);
      break;
    default:
      d.setDate(d.getDate() + 1);
  }
  return d.toISOString();
};

export default function App() {
  // State variables
  const [tasks, setTasks] = useState<Task[]>([]);
  const [habits, setHabits] = useState<Habit[]>([]);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [recommendations, setRecommendations] = useState<ProductivityRecommendation[]>([
    {
      id: 'rec-init-1',
      title: 'Prioritize Your Tasks',
      description: 'You have high-priority tasks. Set a 45-minute focus session with a 10-minute break to stay productive.',
      impact: 'high',
      type: 'emergency'
    },
    {
      id: 'rec-init-2',
      title: 'Break Down Large Tasks',
      description: 'Break big tasks into small, manageable steps. Ask the AI to help you break down any task.',
      impact: 'high',
      type: 'tactical'
    }
  ]);

  // Loading States
  const [isPrioritizing, setIsPrioritizing] = useState(false);
  const [isGeneratingGuide, setIsGeneratingGuide] = useState(false);
  const [isGeneratingChecklist, setIsGeneratingChecklist] = useState(false);
  const [isGeneratingDraft, setIsGeneratingDraft] = useState(false);
  const [isVoiceLoading, setIsVoiceLoading] = useState(false);

  // Load initial settings from localStorage
  const [settings, setSettings] = useState<AppSettings>(() => {
    try {
      const saved = localStorage.getItem('lifesaver_settings');
      if (saved) {
        return { ...DEFAULT_SETTINGS, ...JSON.parse(saved) };
      }
    } catch (e) {
      console.error("Failed to load settings", e);
    }
    return DEFAULT_SETTINGS;
  });

  const handleUpdateSettings = (newSettings: Partial<AppSettings>) => {
    setSettings(prev => {
      const updated = { ...prev, ...newSettings };
      try {
        localStorage.setItem('lifesaver_settings', JSON.stringify(updated));
      } catch (e) {
        console.error("Failed to save settings", e);
      }
      return updated;
    });
  };

  const themeClasses = getThemeClasses(settings.accentColor);
  const activeAtmosphere = CANVAS_ATMOSPHERES.find(a => a.id === settings.canvasAtmosphere) || CANVAS_ATMOSPHERES[0];

  // Custom Feature States
  const [userName, setUserName] = useState<string>(() => {
    try {
      return localStorage.getItem('lifesaver_username') || '';
    } catch (_) {
      return '';
    }
  });
  const [userId, setUserId] = useState<string>(() => {
    try {
      const storedId = localStorage.getItem('lifesaver_userId');
      if (storedId) return storedId;
      if (userName) {
        const generated = 'usr_' + userName.trim().toLowerCase().replace(/[^a-z0-9_]/g, '_');
        localStorage.setItem('lifesaver_userId', generated);
        return generated;
      }
      return '';
    } catch (_) {
      return '';
    }
  });

  const updateProfile = (name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    const computedId = 'usr_' + trimmed.toLowerCase().replace(/[^a-z0-9_]/g, '_');
    localStorage.setItem('lifesaver_username', trimmed);
    localStorage.setItem('lifesaver_userId', computedId);
    setUserName(trimmed);
    setUserId(computedId);
  };

  const customFetch = async (url: string, options: RequestInit = {}) => {
    const headers = {
      'Content-Type': 'application/json',
      ...options.headers,
      'X-User-Id': userId || 'guest_default',
      'X-User-Name': userName || 'Guest'
    };
    const res = await fetch(url, { ...options, headers });
    const contentType = res.headers.get('content-type') || '';
    if (!res.ok || !contentType.includes('application/json')) {
      throw new Error(`Server returned status ${res.status} (${contentType || 'no content-type'})`);
    }
    return res;
  };

  const [isEditingName, setIsEditingName] = useState(false);
  const [tempName, setTempName] = useState(userName || '');
  const [mainTab, setMainTab] = useState<'focus' | 'calendar' | 'copilot' | 'assistant' | 'settings' | 'help' | 'about'>('focus');
  const [hideCompleted, setHideCompleted] = useState(false);
  const [categories, setCategories] = useState<string[]>([
    "Assignment",
    "Exam Prep",
    "Project Deliverable",
    "Admin/Chores",
    "Meeting",
    "Health & Wellness",
    "Bill Payment",
    "Office Hours"
  ]);

  // Optimal Calendar Planner States
  const [wakeUpTime, setWakeUpTime] = useState('07:30');
  const [sleepTime, setSleepTime] = useState('23:30');
  const [hasOffice, setHasOffice] = useState(true);
  const [officeStart, setOfficeStart] = useState('09:00');
  const [officeEnd, setOfficeEnd] = useState('17:00');
  const [lunchStart, setLunchStart] = useState('12:00');
  const [lunchEnd, setLunchEnd] = useState('13:00');
  const [dinnerStart, setDinnerStart] = useState('19:00');
  const [dinnerEnd, setDinnerEnd] = useState('20:00');
  const [transitMins, setTransitMins] = useState(45);
  const [calendarEvents, setCalendarEvents] = useState<CalendarEvent[]>([]);
  const [isGeneratingOptimalCal, setIsGeneratingOptimalCal] = useState(false);

  // Pomodoro / Timer state
  const [timerTask, setTimerTask] = useState<Task | null>(null);
  const [timerSeconds, setTimerSeconds] = useState(1500); // 25 mins
  const [timerActive, setTimerActive] = useState(false);
  const [timerMode, setTimerMode] = useState<'timer' | 'pomodoro' | 'stopwatch'>('timer');
  const [pomodoroSession, setPomodoroSession] = useState<'focus' | 'short_break' | 'long_break'>('focus');
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const [customEditedEvents, setCustomEditedEvents] = useState<Record<string, CalendarEvent>>(() => {
    try {
      const saved = localStorage.getItem('custom_edited_events');
      return saved ? JSON.parse(saved) : {};
    } catch (e) {
      return {};
    }
  });

  const [customCalendarEvents, setCustomCalendarEvents] = useState<CalendarEvent[]>(() => {
    try {
      const saved = localStorage.getItem('custom_calendar_events');
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      return [];
    }
  });

  const [hiddenEventIds, setHiddenEventIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('hidden_event_ids');
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      return [];
    }
  });

  const [timerStartTimeStr, setTimerStartTimeStr] = useState<string | null>(null);

  // Sync timer start time
  useEffect(() => {
    if (timerActive && timerTask) {
      if (!timerStartTimeStr) {
        const now = new Date();
        const hh = String(now.getHours()).padStart(2, '0');
        const mm = String(now.getMinutes()).padStart(2, '0');
        setTimerStartTimeStr(`${hh}:${mm}`);
      }
    } else if (!timerActive) {
      setTimerStartTimeStr(null);
    }
  }, [timerActive, timerTask]);

  const timerEndTimeStr = useMemo(() => {
    if (!timerStartTimeStr) return null;
    const startMins = timeToMinutes(timerStartTimeStr);
    const durationMinutes = Math.max(1, Math.ceil(timerSeconds / 60));
    const endMins = startMins + durationMinutes;
    return minutesToTime(endMins);
  }, [timerStartTimeStr, timerSeconds]);

  // Intelligent Recurrence Suggestion Engine: looks at past completed tasks to suggest automation
  const recurrenceRecommendations = useMemo(() => {
    // 1. Get all completed tasks
    const completed = tasks.filter(t => t.status === 'completed');
    
    // 2. Count them by normalized title
    const counts: Record<string, { title: string; count: number; category: string; priority: Task['priority']; estimatedHours: number }> = {};
    
    completed.forEach(t => {
      // Clean up title by removing tags like [Completed Instance] and Focus prefixes
      const cleanTitle = t.title
        .replace(/^\[Completed Instance\]\s*/i, '')
        .replace(/^Focus:\s*/i, '')
        .trim();
      if (!cleanTitle) return;

      const key = cleanTitle.toLowerCase();
      if (!counts[key]) {
        counts[key] = {
          title: cleanTitle,
          count: 0,
          category: t.category || 'commitment',
          priority: t.priority || 'medium',
          estimatedHours: t.estimatedHours || 1
        };
      }
      counts[key].count += 1;
    });

    // 3. Find ones that appear 2 or more times
    const frequent = Object.values(counts).filter(item => item.count >= 2);

    // 4. Exclude any that are ALREADY configured as recurring tasks in the pending list
    const pendingRecurringTitles = tasks
      .filter(t => t.status !== 'completed' && t.recurrence && t.recurrence !== 'none')
      .map(t => t.title.toLowerCase());

    const suggestions = frequent.filter(item => {
      return !pendingRecurringTitles.some(pt => pt.includes(item.title.toLowerCase()) || item.title.toLowerCase().includes(pt));
    });

    return suggestions.map((item, idx) => ({
      id: `rec-recur-${idx}-${encodeURIComponent(item.title)}`,
      title: `Automate: "${item.title}"`,
      description: `You completed "${item.title}" ${item.count} times recently! Convert this to a recurring task to automate scheduling.`,
      taskTitle: item.title,
      category: item.category,
      priority: item.priority,
      estimatedHours: item.estimatedHours,
      impact: 'high' as const,
      type: 'recurrence' as const
    }));
  }, [tasks]);

  // Combined standard recommendations with our intelligent recurrence recommendations
  const mergedRecommendations = useMemo(() => {
    return [...recurrenceRecommendations, ...recommendations];
  }, [recurrenceRecommendations, recommendations]);

  // Combined calendar events with overrides and custom events
  const combinedCalendarEvents = useMemo(() => {
    // 1. Map generated calendarEvents with customEditedEvents
    let list = calendarEvents.map(ev => {
      if (ev.id && customEditedEvents[ev.id]) {
        return { ...ev, ...customEditedEvents[ev.id] };
      }
      return ev;
    });

    // 2. Add custom calendar events
    list = [...list, ...customCalendarEvents];

    // 3. Filter out hidden (deleted) event IDs
    list = list.filter(ev => !ev.id || !hiddenEventIds.includes(ev.id));

    // 4. If timer is active, overlay it and truncate overlaps
    if (timerActive && timerTask && timerStartTimeStr && timerEndTimeStr) {
      const startM = timeToMinutes(timerStartTimeStr);
      const endM = timeToMinutes(timerEndTimeStr);

      const adjusted: CalendarEvent[] = [];
      list.forEach(ev => {
        const evStart = timeToMinutes(ev.startTime);
        const evEnd = timeToMinutes(ev.endTime);

        // No overlap
        if (evEnd <= startM || evStart >= endM) {
          adjusted.push(ev);
          return;
        }

        // Complete overlap (remove)
        if (evStart >= startM && evEnd <= endM) {
          return;
        }

        // Event completely covers the timer block -> split into two
        if (evStart < startM && evEnd > endM) {
          adjusted.push({ ...ev, endTime: timerStartTimeStr });
          adjusted.push({ ...ev, startTime: timerEndTimeStr, id: ev.id ? `${ev.id}-part2` : undefined });
          return;
        }

        // Partial overlap - starts before, ends inside -> truncate end
        if (evStart < startM && evEnd > startM && evEnd <= endM) {
          adjusted.push({ ...ev, endTime: timerStartTimeStr });
          return;
        }

        // Partial overlap - starts inside, ends after -> truncate start
        if (evStart >= startM && evStart < endM && evEnd > endM) {
          adjusted.push({ ...ev, startTime: timerEndTimeStr });
          return;
        }
      });

      // Add the active timer event
      adjusted.push({
        id: 'active-timer-event',
        title: `⏱️ Active Study Session: ${timerTask.title}`,
        startTime: timerStartTimeStr,
        endTime: timerEndTimeStr,
        type: 'focus_task',
        taskRefId: timerTask.id,
        colorClass: 'bg-amber-500/20 text-amber-400 border-amber-500 font-bold shadow-[0_0_15px_rgba(245,158,11,0.15)] animate-pulse'
      });

      list = adjusted;
    }

    return list.sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime));
  }, [calendarEvents, customEditedEvents, customCalendarEvents, hiddenEventIds, timerActive, timerTask, timerStartTimeStr, timerEndTimeStr]);

  // Handler functions for calendar editing
  const handleSaveEditedEvent = (eventId: string, updatedEvent: CalendarEvent) => {
    // If it's a custom calendar event, update it in customCalendarEvents
    const isCustom = customCalendarEvents.some(ev => ev.id === eventId);
    if (isCustom) {
      setCustomCalendarEvents(prev => {
        const next = prev.map(ev => ev.id === eventId ? { ...ev, ...updatedEvent } : ev);
        localStorage.setItem('custom_calendar_events', JSON.stringify(next));
        return next;
      });
    } else {
      // Otherwise, save to customEditedEvents
      setCustomEditedEvents(prev => {
        const next = { ...prev, [eventId]: { ...prev[eventId], ...updatedEvent } };
        localStorage.setItem('custom_edited_events', JSON.stringify(next));
        return next;
      });
    }
  };

  const handleDeleteEvent = (eventId: string) => {
    // Check if it's a custom event
    const isCustom = customCalendarEvents.some(ev => ev.id === eventId);
    if (isCustom) {
      setCustomCalendarEvents(prev => {
        const next = prev.filter(ev => ev.id !== eventId);
        localStorage.setItem('custom_calendar_events', JSON.stringify(next));
        return next;
      });
    } else {
      // Add to hiddenEventIds
      setHiddenEventIds(prev => {
        if (!prev.includes(eventId)) {
          const next = [...prev, eventId];
          localStorage.setItem('hidden_event_ids', JSON.stringify(next));
          return next;
        }
        return prev;
      });
    }
  };

  const handleAddCustomEvent = (newEvent: CalendarEvent) => {
    const createdEvent = {
      ...newEvent,
      id: `custom-event-${Date.now()}`
    };
    setCustomCalendarEvents(prev => {
      const next = [...prev, createdEvent];
      localStorage.setItem('custom_calendar_events', JSON.stringify(next));
      return next;
    });
  };

  // Voice Chat States
  const [voiceInput, setVoiceInput] = useState('');
  const [voiceMessages, setVoiceMessages] = useState<VoiceMessage[]>([
    {
      id: 'v1',
      sender: 'ai',
      text: "Hello! I am your AI Assistant. Need help managing your tasks? Type or speak below to schedule tasks, update your schedule, or break down large items into step-by-step plans.",
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }
  ]);
  const [isListening, setIsListening] = useState(false);
  const [speechFeedback, setSpeechFeedback] = useState('');

  // Speech Recognition reference
  const recognitionRef = useRef<any>(null);

  // Initial Fetching
  useEffect(() => {
    if (userId) {
      fetchTasks();
      fetchHabits();
      fetchCategories();
    }
    // Auto refresh timer every minute to update countdowns
    const interval = setInterval(() => {
      setTasks(prev => [...prev]);
    }, 60000);
    return () => clearInterval(interval);
  }, [userId]);

  // Whenever tasks change, let's refresh the optimal schedule
  useEffect(() => {
    generateOptimalSchedule();
  }, [tasks, wakeUpTime, sleepTime, hasOffice, officeStart, officeEnd, lunchStart, lunchEnd, dinnerStart, dinnerEnd, transitMins]);

  // Sync Timer countdown / countup
  useEffect(() => {
    if (timerActive) {
      if (timerMode === 'stopwatch') {
        timerRef.current = setTimeout(() => {
          setTimerSeconds(s => s + 1);
        }, 1000);
      } else {
        // Countdown modes: 'timer' or 'pomodoro'
        if (timerSeconds > 0) {
          timerRef.current = setTimeout(() => {
            setTimerSeconds(s => s - 1);
          }, 1000);
        } else if (timerSeconds === 0) {
          setTimerActive(false);
          
          // Play Audio Context completed alert sound
          if (settings.pomodoroSound) {
            try {
              const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
              const osc = audioCtx.createOscillator();
              const gainNode = audioCtx.createGain();
              osc.connect(gainNode);
              gainNode.connect(audioCtx.destination);
              osc.type = 'sine';
              osc.frequency.setValueAtTime(587.33, audioCtx.currentTime); // D5
              gainNode.gain.setValueAtTime(0.2, audioCtx.currentTime);
              osc.start();
              osc.stop(audioCtx.currentTime + 0.8);
            } catch (e) {
              console.warn("AudioContext blocked or unsupported", e);
            }
          }

          if (timerMode === 'pomodoro') {
            if (pomodoroSession === 'focus') {
              alert(`Focus session complete! Take a ${settings.pomodoroBreak}-minute break now.`);
              setPomodoroSession('short_break');
              setTimerSeconds(settings.pomodoroBreak * 60);
            } else if (pomodoroSession === 'short_break') {
              alert(`Break complete! Time to focus and get things done.`);
              setPomodoroSession('focus');
              setTimerSeconds(settings.pomodoroFocus * 60);
            } else {
              // Long break completed
              alert(`Break complete! Let's start focusing again.`);
              setPomodoroSession('focus');
              setTimerSeconds(settings.pomodoroFocus * 60);
            }
          } else {
            alert(`Focus session complete for: ${timerTask?.title || 'Active Session'}! Great job.`);
          }
        }
      }
    }
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [timerActive, timerSeconds, settings.pomodoroSound, settings.pomodoroBreak, settings.pomodoroFocus, timerTask, timerMode, pomodoroSession]);

  // Fetch functions
  const fetchCategories = async () => {
    try {
      const res = await customFetch('/api/categories');
      if (res.ok) {
        const data = await res.json();
        if (data && data.length > 0) {
          setCategories(data);
        }
      }
    } catch (e) {
      console.error("Failed to fetch categories", e);
    }
  };

  const handleAddCategory = async (catName: string) => {
    const trimmed = catName.trim();
    if (!trimmed) return;
    try {
      const res = await customFetch('/api/categories', {
        method: 'POST',
        body: JSON.stringify({ name: trimmed })
      });
      if (res.ok) {
        const updatedCats = await res.json();
        setCategories(updatedCats);
      }
    } catch (e) {
      console.error("Failed to add category", e);
    }
  };

  const handleDeleteCategory = async (catName: string) => {
    try {
      const res = await customFetch(`/api/categories/${encodeURIComponent(catName)}`, {
        method: 'DELETE'
      });
      if (res.ok) {
        const data = await res.json();
        if (data.categories) {
          setCategories(data.categories);
        }
      }
    } catch (e) {
      console.error("Failed to delete category", e);
    }
  };

  const generateOptimalSchedule = () => {
    setIsGeneratingOptimalCal(true);
    const events: any[] = [];
    
    const wakeMin = timeToMinutes(wakeUpTime);
    const sleepMin = timeToMinutes(sleepTime);
    const lunchStartMin = timeToMinutes(lunchStart);
    const lunchEndMin = timeToMinutes(lunchEnd);
    const dinnerStartMin = timeToMinutes(dinnerStart);
    const dinnerEndMin = timeToMinutes(dinnerEnd);
    
    // Sleep Event (Late Night)
    events.push({
      id: 'sleep-night',
      title: 'Sleep & Rest',
      startTime: sleepTime,
      endTime: '23:59',
      type: 'sleep',
      colorClass: 'bg-indigo-950/20 text-indigo-400 border-indigo-500/10'
    });
    
    // Sleep Event (Early Morning)
    events.push({
      id: 'sleep-morning',
      title: 'Sleep & Rest',
      startTime: '00:00',
      endTime: wakeUpTime,
      type: 'sleep',
      colorClass: 'bg-indigo-950/20 text-indigo-400 border-indigo-500/10'
    });

    // Lunch Event
    events.push({
      id: 'lunch',
      title: 'Lunch Break',
      startTime: lunchStart,
      endTime: lunchEnd,
      type: 'meal',
      colorClass: 'bg-emerald-950/20 text-emerald-400 border-emerald-500/10'
    });

    // Dinner Event
    events.push({
      id: 'dinner',
      title: 'Dinner Break',
      startTime: dinnerStart,
      endTime: dinnerEnd,
      type: 'meal',
      colorClass: 'bg-emerald-950/20 text-emerald-400 border-emerald-500/10'
    });

    // Office / School Commitments (if enabled)
    if (hasOffice) {
      events.push({
        id: 'office',
        title: 'Work / School Hours',
        startTime: officeStart,
        endTime: officeEnd,
        type: 'office',
        colorClass: 'bg-blue-950/20 text-blue-400 border-blue-500/10'
      });

      // Transit / Navigation to Office
      const offStartM = timeToMinutes(officeStart);
      const navToStartM = Math.max(wakeMin, offStartM - transitMins);
      if (navToStartM < offStartM) {
        events.push({
          id: 'transit-to',
          title: 'Commute to Work / School',
          startTime: minutesToTime(navToStartM),
          endTime: officeStart,
          type: 'transit',
          colorClass: 'bg-amber-950/10 text-amber-500/70 border-amber-500/10'
        });
      }

      // Transit / Navigation from Office
      const offEndM = timeToMinutes(officeEnd);
      const navFromEndM = Math.min(sleepMin, offEndM + transitMins);
      if (offEndM < navFromEndM) {
        events.push({
          id: 'transit-from',
          title: 'Commute from Work / School',
          startTime: officeEnd,
          endTime: minutesToTime(navFromEndM),
          type: 'transit',
          colorClass: 'bg-amber-950/10 text-amber-500/70 border-amber-500/10'
        });
      }
    }

    // Now let's calculate free slots
    const occupied: { start: number; end: number }[] = [];
    events.forEach(ev => {
      occupied.push({
        start: timeToMinutes(ev.startTime),
        end: timeToMinutes(ev.endTime)
      });
    });

    occupied.sort((a, b) => a.start - b.start);

    const mergedOccupied: { start: number; end: number }[] = [];
    if (occupied.length > 0) {
      let current = occupied[0];
      for (let i = 1; i < occupied.length; i++) {
         if (occupied[i].start < current.end) {
           current.end = Math.max(current.end, occupied[i].end);
         } else {
           mergedOccupied.push(current);
           current = occupied[i];
         }
      }
      mergedOccupied.push(current);
    }

    const gaps: { start: number; end: number }[] = [];
    let prevEnd = 0;
    mergedOccupied.forEach(seg => {
      if (seg.start > prevEnd) {
        gaps.push({ start: prevEnd, end: seg.start });
      }
      prevEnd = seg.end;
    });
    if (prevEnd < 1440) {
      gaps.push({ start: prevEnd, end: 1440 });
    }

    const wakingGaps: { start: number; end: number }[] = [];
    gaps.forEach(gap => {
      const overlapStart = Math.max(gap.start, wakeMin);
      const overlapEnd = Math.min(gap.end, sleepMin);
      if (overlapEnd > overlapStart + 15) {
        wakingGaps.push({ start: overlapStart, end: overlapEnd });
      }
    });

    const pendingTasks = tasks
      .filter(t => t.status !== 'completed')
      .sort((a, b) => {
        const scoreA = a.aiPriorityScore ?? 0;
        const scoreB = b.aiPriorityScore ?? 0;
        return scoreB - scoreA;
      });

    let gapIdx = 0;
    let taskIdx = 0;
    let sprintCounter = 0;
    
    const taskHoursLeft = pendingTasks.map(t => ({
      id: t.id,
      title: t.title,
      category: t.category,
      remainingMinutes: (t.estimatedHours || 1) * 60
    }));

    const activeGaps = wakingGaps.map(g => ({ ...g }));

    while (gapIdx < activeGaps.length && taskIdx < taskHoursLeft.length) {
      const gap = activeGaps[gapIdx];
      const gapDuration = gap.end - gap.start;
      
      if (gapDuration <= 15) {
        gapIdx++;
        continue;
      }

      const currentTask = taskHoursLeft[taskIdx];
      const allocMinutes = Math.min(currentTask.remainingMinutes, gapDuration, 90);
      
      if (allocMinutes > 0) {
        events.push({
          id: `focus-sprint-${taskIdx}-${gapIdx}-${sprintCounter++}-${Date.now()}`,
          title: `Focus Session: ${currentTask.title}`,
          startTime: minutesToTime(gap.start),
          endTime: minutesToTime(gap.start + allocMinutes),
          type: 'focus_task',
          taskRefId: currentTask.id,
          category: currentTask.category,
          colorClass: 'bg-amber-500/10 text-amber-400 border-amber-500/20 font-bold shadow-[0_0_12px_rgba(245,158,11,0.03)]'
        });

        currentTask.remainingMinutes -= allocMinutes;
        gap.start += allocMinutes;
      }

      if (currentTask.remainingMinutes <= 0) {
        taskIdx++;
      }
      
      if (gap.start >= gap.end - 15) {
        gapIdx++;
      }
    }

    activeGaps.forEach((gap, idx) => {
      if (gap.end - gap.start >= 30) {
        events.push({
          id: `buffer-slot-${idx}`,
          title: 'Free Time / Mindful Break',
          startTime: minutesToTime(gap.start),
          endTime: minutesToTime(gap.end),
          type: 'buffer',
          colorClass: 'bg-zinc-900/40 text-slate-400 border-white/5'
        });
      }
    });

    events.sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime));
    
    setTimeout(() => {
      setCalendarEvents(events);
      setIsGeneratingOptimalCal(false);
    }, 200);
  };

  // Fetch functions
  const fetchTasks = async () => {
    try {
      const res = await customFetch('/api/tasks');
      const data = await res.json();
      setTasks(data);
      if (data.length > 0 && !selectedTask) {
        // Default select the most critical or soonest task
        const sorted = [...data].sort((a, b) => {
          if (a.aiPriorityScore !== undefined && b.aiPriorityScore !== undefined) {
            return b.aiPriorityScore - a.aiPriorityScore;
          }
          return new Date(a.deadline).getTime() - new Date(b.deadline).getTime();
        });
        setSelectedTask(sorted[0]);
      }
    } catch (e) {
      console.error("Failed to fetch tasks", e);
    }
  };

  const fetchHabits = async () => {
    try {
      const res = await customFetch('/api/habits');
      const data = await res.json();
      setHabits(data);
    } catch (e) {
      console.error("Failed to fetch habits", e);
    }
  };

  // Update Task
  const handleUpdateTask = async (id: string, updates: Partial<Task>) => {
    const originalTask = tasks.find(t => t.id === id);
    let finalUpdates = { ...updates };

    // If completing the task, trigger confetti and clear any active timer
    if (finalUpdates.status === 'completed') {
      try {
        confetti({
          particleCount: 120,
          spread: 75,
          origin: { y: 0.6 }
        });
      } catch (err) {
        console.error("Confetti trigger failed:", err);
      }

      if (timerTask?.id === id) {
        setTimerTask(null);
        setTimerActive(false);
      }

      // If the task has recurrence configured, we handle it intelligently:
      if (originalTask && originalTask.recurrence && originalTask.recurrence !== 'none') {
        const nextDeadline = calculateNextDeadline(
          originalTask.deadline,
          originalTask.recurrence,
          originalTask.recurrenceInterval
        );

        // Save a completed static clone of the current instance to historical log on backend
        try {
          const completedClone = {
            ...originalTask,
            title: `[Completed Instance] ${originalTask.title}`,
            status: 'completed' as const,
            recurrence: 'none' as const, // Clear recurrence so clone is simple static history
          };
          await customFetch('/api/tasks', {
            method: 'POST',
            body: JSON.stringify(completedClone)
          });
        } catch (e) {
          console.error("Failed to save recurring completed clone", e);
        }

        // Advance the original task deadline to its next scheduled occurrence, keeping status as 'pending'
        finalUpdates = {
          ...finalUpdates,
          status: 'pending',
          deadline: nextDeadline,
        };
      }
    }

    try {
      const res = await customFetch(`/api/tasks/${id}`, {
        method: 'PUT',
        body: JSON.stringify(finalUpdates)
      });
      const updated = await res.json();
      if (updated && !updated.error) {
        setTasks(prev => {
          const nextTasks = prev.map(t => t.id === id ? updated : t);
          // If we also posted a completed clone, we need to fetch all tasks to sync historical instances
          // Or we can fetch them right after
          return nextTasks;
        });
        if (selectedTask?.id === id) {
          setSelectedTask(updated);
        }
        // Sync tasks list to catch any cloned records
        setTimeout(() => {
          fetchTasks();
        }, 300);
      } else {
        throw new Error(updated?.error || "Failed to update task on server");
      }
    } catch (e) {
      console.error("Task update error:", e);
      // Fallback: update local state if backend update fails or is in mock/offline mode
      setTasks(prev => prev.map(t => t.id === id ? { ...t, ...finalUpdates } : t));
      if (selectedTask?.id === id) {
        setSelectedTask(prev => prev ? { ...prev, ...finalUpdates } : null);
      }
    }
  };

  // Delete Task
  const handleDeleteTask = async (id: string) => {
    try {
      await customFetch(`/api/tasks/${id}`, { method: 'DELETE' });
      setTasks(prev => prev.filter(t => t.id !== id));
      if (selectedTask?.id === id) {
        setSelectedTask(null);
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Trigger AI Triage Indexing
  const triggerAIPrioritization = async () => {
    setIsPrioritizing(true);
    try {
      const res = await customFetch('/api/ai/analyze', { method: 'POST' });
      const data = await res.json();
      if (data.tasks) {
        setTasks(data.tasks);
        // Sync selected task with updated details
        if (selectedTask) {
          const matching = data.tasks.find((t: Task) => t.id === selectedTask.id);
          if (matching) setSelectedTask(matching);
        }
      }
      if (data.recommendations) {
        setRecommendations(data.recommendations);
      }
    } catch (e) {
      console.error("AI Prioritization failed", e);
    } finally {
      setIsPrioritizing(false);
    }
  };

  // Generate Study Outline & Reference Guide tailored with AI
  const triggerStudyGuideGeneration = async (taskId: string) => {
    setIsGeneratingGuide(true);
    try {
      const res = await customFetch('/api/ai/survival', {
        method: 'POST',
        body: JSON.stringify({ taskId, toolType: 'guide' })
      });
      const updatedTask = await res.json();
      setTasks(prev => prev.map(t => t.id === taskId ? updatedTask : t));
      setSelectedTask(updatedTask);
    } catch (e) {
      console.error("Failed to generate study guide", e);
    } finally {
      setIsGeneratingGuide(false);
    }
  };

  // Generate Step-by-Step Survival Checklist & Hourly Roadmap
  const triggerSurvivalChecklist = async (taskId: string) => {
    setIsGeneratingChecklist(true);
    try {
      const res = await customFetch('/api/ai/survival', {
        method: 'POST',
        body: JSON.stringify({ taskId, toolType: 'plan' })
      });
      const updatedTask = await res.json();
      setTasks(prev => prev.map(t => t.id === taskId ? updatedTask : t));
      setSelectedTask(updatedTask);
    } catch (e) {
      console.error("Failed to generate survival plan", e);
    } finally {
      setIsGeneratingChecklist(false);
    }
  };

  // Generate Customized Extension Email or Polite Progress Update
  const triggerEmailExtension = async (taskId: string) => {
    setIsGeneratingDraft(true);
    try {
      const res = await customFetch('/api/ai/survival', {
        method: 'POST',
        body: JSON.stringify({ taskId, toolType: 'email' })
      });
      const updatedTask = await res.json();
      setTasks(prev => prev.map(t => t.id === taskId ? updatedTask : t));
      setSelectedTask(updatedTask);
    } catch (e) {
      console.error("Failed to generate extension email", e);
    } finally {
      setIsGeneratingDraft(false);
    }
  };

  // Manage Habits
  const handleToggleHabit = async (habit: Habit) => {
    const nextCompleted = !habit.completedToday;
    const nextStreak = nextCompleted ? habit.streak + 1 : Math.max(0, habit.streak - 1);
    try {
      const res = await customFetch(`/api/habits/${habit.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          completedToday: nextCompleted,
          streak: nextStreak
        })
      });
      const updated = await res.json();
      setHabits(prev => prev.map(h => h.id === habit.id ? updated : h));
    } catch (e) {
      console.error(e);
    }
  };

  const handleAddHabit = async (habitData: { title: string; purpose: string; icon: string }) => {
    try {
      const res = await customFetch('/api/habits', {
        method: 'POST',
        body: JSON.stringify({
          title: habitData.title,
          purpose: habitData.purpose || 'Mental/physical micro reset',
          icon: habitData.icon,
          completedToday: false,
          streak: 0
        })
      });
      const savedHabit = await res.json();
      setHabits(prev => [...prev, savedHabit]);
    } catch (e) {
      console.error(e);
    }
  };

  const handleDeleteHabit = async (id: string) => {
    try {
      await customFetch(`/api/habits/${id}`, { method: 'DELETE' });
      setHabits(prev => prev.filter(h => h.id !== id));
    } catch (e) {
      console.error(e);
    }
  };

  // Send Chat message to AI Companion
  const sendChatMessage = async (textToSend: string) => {
    if (!textToSend.trim()) return;

    const userMsg: VoiceMessage = {
      id: `u-${Date.now()}`,
      sender: 'user',
      text: textToSend,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setVoiceMessages(prev => [...prev, userMsg]);
    setVoiceInput('');
    setIsVoiceLoading(true);

    try {
      const historyPayload = voiceMessages.slice(-8).map(m => ({
        sender: m.sender,
        text: m.text
      }));

      const res = await customFetch('/api/ai/voice-chat', {
        method: 'POST',
        body: JSON.stringify({
          transcript: textToSend,
          chatHistory: historyPayload
        })
      });

      const data = await res.json();
      if (data.reply) {
        const aiMsg: VoiceMessage = {
          id: `ai-${Date.now()}`,
          sender: 'ai',
          text: data.reply,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        };
        setVoiceMessages(prev => [...prev, aiMsg]);

        // Text-to-Speech is removed per user request to avoid unsolicited verbal/audio outputs
        try {
          if ('speechSynthesis' in window) {
            window.speechSynthesis.cancel();
          }
        } catch (_) {}
      }

      // Refresh task lists in case autonomous planner created/updated tasks!
      fetchTasks();
    } catch (e) {
      console.error("Voice chat error", e);
    } finally {
      setIsVoiceLoading(false);
    }
  };

  // Speech Recognition hook setup
  const toggleListening = () => {
    if (isListening) {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
      setIsListening(false);
    } else {
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (!SpeechRecognition) {
        setSpeechFeedback("Speech recognition unsupported in this browser.");
        return;
      }

      const rec = new SpeechRecognition();
      rec.continuous = false;
      rec.interimResults = false;
      rec.lang = 'en-US';

      rec.onstart = () => {
         setIsListening(true);
         setSpeechFeedback("Listening... Speak clearly.");
      };

      rec.onerror = (event: any) => {
         console.warn("Speech Error", event);
         if (event.error === 'not-allowed') {
           setSpeechFeedback("Microphone access is restricted by the browser inside this preview frame. To use voice, please open this app in a new tab (click the icon at the top-right of your screen), or type your request below!");
         } else if (event.error === 'no-speech') {
           setSpeechFeedback("No speech detected. Please speak clearly or type your request below.");
         } else {
           setSpeechFeedback(`Audio recognition state: ${event.error}. Please type your request below!`);
         }
         setIsListening(false);
      };

      rec.onend = () => {
         setIsListening(false);
      };

      rec.onresult = (event: any) => {
         const transcriptResult = event.results[0][0].transcript;
         setSpeechFeedback(`Heard: "${transcriptResult}"`);
         sendChatMessage(transcriptResult);
      };

      recognitionRef.current = rec;
      rec.start();
    }
  };

  // Helper Countdown Formatter
  const getHoursLeft = (deadlineStr: string) => {
    if (!deadlineStr) return 0;
    const time = new Date(deadlineStr).getTime();
    if (isNaN(time)) return 0;
    const diff = time - Date.now();
    return Math.max(0, diff / (1000 * 60 * 60));
  };

  const formatCountdown = (deadlineStr: string) => {
    const hours = getHoursLeft(deadlineStr);
    if (isNaN(hours) || hours === 0) return 'Passed due';
    const floorHours = Math.floor(hours);
    const mins = Math.round((hours - floorHours) * 60);
    return `${floorHours}h ${mins}m`;
  };

  // Helper color indicators
  const getCategoryColor = (cat: string) => {
    const norm = (cat || '').toLowerCase();
    switch (norm) {
      case 'assignment': return 'text-sky-400 bg-sky-500/10 border-sky-500/20';
      case 'meeting': return 'text-purple-400 bg-purple-500/10 border-purple-500/20';
      case 'bill': case 'bill payment': return 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20';
      case 'exam': case 'exam prep': return 'text-rose-400 bg-rose-500/10 border-rose-500/20';
      default: return 'text-zinc-400 bg-zinc-500/10 border-zinc-500/20';
    }
  };

  // Format code / text block content manually
  const renderMarkdownText = (text: string) => {
    if (!text) return null;
    const lines = text.split('\n');
    return lines.map((line, idx) => {
      if (line.startsWith('###')) {
        return <h4 key={idx} className="text-sm font-semibold text-white mt-3 mb-1">{line.replace('###', '')}</h4>;
      }
      if (line.startsWith('##')) {
        return <h3 key={idx} className="text-base font-medium text-amber-400 mt-4 mb-2">{line.replace('##', '')}</h3>;
      }
      if (line.startsWith('-') || line.startsWith('*')) {
        return (
          <div key={idx} className="flex items-start gap-2 text-xs text-slate-300 pl-2 py-0.5">
            <span className="text-amber-500 mt-1">•</span>
            <span>{line.substring(1).trim()}</span>
          </div>
        );
      }
      return <p key={idx} className="text-xs text-slate-400 leading-relaxed mb-1 pl-1">{line}</p>;
    });
  };

  // Approve recommendation autonomously
  const handleApproveRecommendation = (rec: ProductivityRecommendation) => {
    if (rec.type === 'recurrence' && rec.taskTitle) {
      // Create a recurring task instance
      const newRecurringTask = {
        title: rec.taskTitle,
        description: `Automatically scheduled by AI based on high completion frequency of your past commitments.`,
        deadline: new Date(Date.now() + 1000 * 60 * 60 * 24 * 7).toISOString(), // set next deadline to 1 week from now
        estimatedHours: rec.estimatedHours || 2.0,
        priority: rec.priority || 'high',
        category: rec.category || 'commitment',
        recurrence: 'weekly' as const,
        recurrenceInterval: 1,
      };

      customFetch('/api/tasks', {
        method: 'POST',
        body: JSON.stringify(newRecurringTask)
      }).then(res => res.json()).then(data => {
        setTasks(prev => [...prev, data]);
        setSelectedTask(data);
        alert(`Intelligent automation active: "${rec.taskTitle}" is now scheduled as a weekly recurring task!`);
      }).catch(e => {
        console.error("Failed to approve recurring suggestion", e);
      });
    } else if (rec.type === 'emergency') {
      // Create quick focus routine
      const quickCommit = {
        title: `Focus: Break down "${selectedTask?.title || 'Pending Tasks'}"`,
        description: `Dedicated focus sessions for task solving: ${rec.description}`,
        deadline: new Date(Date.now() + 1000 * 60 * 60 * 3).toISOString(),
        estimatedHours: 1,
        priority: 'critical' as const,
        category: 'commitment' as const
      };
      customFetch('/api/tasks', {
        method: 'POST',
        body: JSON.stringify(quickCommit)
      }).then(res => res.json()).then(data => {
        setTasks(prev => [...prev, data]);
        setSelectedTask(data);
        alert(`Focus session prepared: "${quickCommit.title}" has been added to your tasks!`);
      });
    } else {
      alert(`Mindset advice integrated! "${rec.title}" is active in your strategic framework.`);
    }
    // Remove the approved advice
    setRecommendations(prev => prev.filter(r => r.id !== rec.id));
  };

  const accentMapping: Record<string, { color400: string; color500: string; color600: string; colorRgb: string }> = {
    amber: { color400: '#fbbf24', color500: '#f59e0b', color600: '#d97706', colorRgb: '245, 158, 11' },
    emerald: { color400: '#34d399', color500: '#10b981', color600: '#059669', colorRgb: '16, 185, 129' },
    indigo: { color400: '#818cf8', color500: '#6366f1', color600: '#4f46e5', colorRgb: '99, 102, 241' },
    rose: { color400: '#f87171', color500: '#f43f5e', color600: '#e11d48', colorRgb: '244, 63, 94' },
    cyan: { color400: '#22d3ee', color500: '#06b6d4', color600: '#0891b2', colorRgb: '6, 182, 212' },
    orange: { color400: '#fb923c', color500: '#f97316', color600: '#ea580c', colorRgb: '249, 115, 22' },
  };

  const themeColors = accentMapping[settings.accentColor] || accentMapping.amber;

  if (!userName) {
    return (
      <div className={`w-full min-h-screen ${activeAtmosphere.bgClass} flex flex-col items-center justify-center p-4 text-slate-200 font-sans overflow-hidden`}>
        <div className="absolute inset-0 bg-zinc-950/40 pointer-events-none" />
        <div className="w-full max-w-md bg-zinc-900/80 border border-white/10 rounded-2xl p-8 backdrop-blur-xl relative shadow-2xl space-y-6">
          <div className="text-center space-y-2">
            <h1 className="text-[11px] font-medium tracking-[0.25em] text-amber-500 uppercase flex items-center justify-center gap-1.5 mb-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.6)]"></span>
              AI Schedule Planner
            </h1>
            <h2 className="text-2xl font-light text-white tracking-tight">Who is focusing today?</h2>
            <p className="text-sm text-slate-400">
              Enter your name to access your personalized schedule, habits, and tasks.
            </p>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              const trimmed = tempName.trim();
              if (trimmed) {
                updateProfile(trimmed);
              }
            }}
            className="space-y-4"
          >
            <div>
              <label className="block text-xs font-mono text-slate-500 uppercase tracking-wider mb-2">
                Your Name
              </label>
              <input
                type="text"
                value={tempName}
                onChange={(e) => setTempName(e.target.value)}
                placeholder="Enter your name..."
                required
                className="w-full px-4 py-3 rounded-lg bg-zinc-950 border border-white/10 text-white placeholder-slate-600 focus:outline-none focus:border-amber-500/50 transition-colors text-center font-medium"
              />
            </div>

            <button
              type="submit"
              className="w-full py-3 px-4 rounded-lg bg-amber-500 hover:bg-amber-400 text-zinc-950 font-medium transition-all shadow-[0_0_15px_rgba(245,158,11,0.2)] hover:shadow-[0_0_20px_rgba(245,158,11,0.4)] cursor-pointer"
            >
              Start Focus Session
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className={`w-full min-h-screen ${activeAtmosphere.bgClass} text-slate-200 flex flex-col font-sans overflow-x-hidden selection:bg-amber-500/20 selection:text-amber-300 transition-colors duration-500`}>
      <style>{`
        :root {
          --theme-color-400: ${themeColors.color400};
          --theme-color-500: ${themeColors.color500};
          --theme-color-600: ${themeColors.color600};
          --theme-color-rgb: ${themeColors.colorRgb};
        }
        
        /* Overrides for text colors */
        .text-amber-400 { color: var(--theme-color-400) !important; }
        .text-amber-500 { color: var(--theme-color-500) !important; }
        .text-amber-300 { color: var(--theme-color-400) !important; }
        
        /* Overrides for backgrounds */
        .bg-amber-500 { background-color: var(--theme-color-500) !important; }
        .hover\\:bg-amber-400:hover { background-color: var(--theme-color-400) !important; }
        .hover\\:bg-amber-600:hover { background-color: var(--theme-color-600) !important; }
        .bg-amber-500\\/10 { background-color: rgba(var(--theme-color-rgb), 0.1) !important; }
        .bg-amber-500\\/15 { background-color: rgba(var(--theme-color-rgb), 0.15) !important; }
        .bg-amber-500\\/20 { background-color: rgba(var(--theme-color-rgb), 0.2) !important; }
        .bg-amber-500\\/5 { background-color: rgba(var(--theme-color-rgb), 0.05) !important; }
        
        /* Overrides for borders */
        .border-amber-500\\/10 { border-color: rgba(var(--theme-color-rgb), 0.1) !important; }
        .border-amber-500\\/20 { border-color: rgba(var(--theme-color-rgb), 0.2) !important; }
        .border-amber-500\\/40 { border-color: rgba(var(--theme-color-rgb), 0.4) !important; }
        .border-amber-500\\/50 { border-color: rgba(var(--theme-color-rgb), 0.5) !important; }
        .hover\\:border-amber-400\\/40:hover { border-color: rgba(var(--theme-color-rgb), 0.4) !important; }
        .focus\\:border-amber-500\\/40:focus { border-color: rgba(var(--theme-color-rgb), 0.4) !important; }
        
        /* Overrides for text-selection & shadows */
        .selection\\:bg-amber-500\\/20::selection { background-color: rgba(var(--theme-color-rgb), 0.2) !important; }
        .selection\\:text-amber-300::selection { color: var(--theme-color-400) !important; }
        .shadow-amber-500\\/20 { --tw-shadow-color: rgba(var(--theme-color-rgb), 0.2) !important; }
        .shadow-lg.shadow-amber-500\\/10 { box-shadow: 0 10px 15px -3px rgba(var(--theme-color-rgb), 0.1), 0 4px 6px -4px rgba(var(--theme-color-rgb), 0.1) !important; }
        .shadow-lg.shadow-amber-500\\/20 { box-shadow: 0 10px 15px -3px rgba(var(--theme-color-rgb), 0.2), 0 4px 6px -4px rgba(var(--theme-color-rgb), 0.2) !important; }
      `}</style>
      
      {/* Top Application Workspace Layout wrapper */}
      <div className="flex-1 flex max-w-[1600px] mx-auto w-full min-h-0 border-x border-white/5">
        
        {/* Left Navigation Rail (matches theme specification) */}
        <nav id="nav-rail-sidebar" className="w-20 bg-black/40 border-r border-white/5 flex flex-col items-center py-8 gap-8 shrink-0">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-amber-600 to-amber-400 flex items-center justify-center shadow-lg shadow-amber-500/20 cursor-pointer hover:scale-105 transition-transform animate-pulse" onClick={triggerAIPrioritization} title="Refresh schedule">
            <Sparkles className="w-6 h-6 text-black font-bold" />
          </div>
          
          <div className="flex flex-col gap-6 items-center flex-1 pt-10">
            {/* Tab 1: Focus Command */}
            <button
              onClick={() => setMainTab('focus')}
              className={`w-11 h-11 rounded-xl flex items-center justify-center border transition-all cursor-pointer ${
                mainTab === 'focus'
                  ? 'bg-amber-500/15 border-amber-500/40 text-amber-400 shadow-[0_0_12px_rgba(245,158,11,0.15)]'
                  : 'border-transparent text-slate-500 hover:text-slate-300 hover:bg-white/5'
              }`}
              title="Focus Session"
            >
              <Compass className="w-5 h-5" />
            </button>

            {/* Tab 2: Routine Calendar */}
            <button
              onClick={() => setMainTab('calendar')}
              className={`w-11 h-11 rounded-xl flex items-center justify-center border transition-all cursor-pointer ${
                mainTab === 'calendar'
                  ? 'bg-amber-500/15 border-amber-500/40 text-amber-400 shadow-[0_0_12px_rgba(245,158,11,0.15)]'
                  : 'border-transparent text-slate-500 hover:text-slate-300 hover:bg-white/5'
              }`}
              title="Routine Calendar"
            >
              <Calendar className="w-5 h-5" />
            </button>

            {/* Tab 3: Recommendations & Habits */}
            <button
              onClick={() => setMainTab('copilot')}
              className={`w-11 h-11 rounded-xl flex items-center justify-center border transition-all cursor-pointer ${
                mainTab === 'copilot'
                  ? 'bg-amber-500/15 border-amber-500/40 text-amber-400 shadow-[0_0_12px_rgba(245,158,11,0.15)]'
                  : 'border-transparent text-slate-500 hover:text-slate-300 hover:bg-white/5'
              }`}
              title="Recommendations & Habits"
            >
              <Sparkles className="w-5 h-5" />
            </button>

            {/* Tab 4: AI Assistant Chat */}
            <button
              onClick={() => setMainTab('assistant')}
              className={`w-11 h-11 rounded-xl flex items-center justify-center border transition-all cursor-pointer ${
                mainTab === 'assistant'
                  ? 'bg-amber-500/15 border-amber-500/40 text-amber-400 shadow-[0_0_12px_rgba(245,158,11,0.15)]'
                  : 'border-transparent text-slate-500 hover:text-slate-300 hover:bg-white/5'
              }`}
              title="AI Assistant Chat"
            >
              <Mic className="w-5 h-5" />
            </button>

            {/* Tab 5: Settings & Customization */}
            <button
              onClick={() => setMainTab('settings')}
              className={`w-11 h-11 rounded-xl flex items-center justify-center border transition-all cursor-pointer ${
                mainTab === 'settings'
                  ? 'bg-amber-500/15 border-amber-500/40 text-amber-400 shadow-[0_0_12px_rgba(245,158,11,0.15)]'
                  : 'border-transparent text-slate-500 hover:text-slate-300 hover:bg-white/5'
              }`}
              title="Settings & Themes"
            >
              <Sliders className="w-5 h-5" />
            </button>

            {/* Tab 6: Help & Step-by-Step Tutorial */}
            <button
              onClick={() => setMainTab('help')}
              className={`w-11 h-11 rounded-xl flex items-center justify-center border transition-all cursor-pointer ${
                mainTab === 'help'
                  ? 'bg-amber-500/15 border-amber-500/40 text-amber-400 shadow-[0_0_12px_rgba(245,158,11,0.15)]'
                  : 'border-transparent text-slate-500 hover:text-slate-300 hover:bg-white/5'
              }`}
              title="Help & Tutorial"
            >
              <HelpCircle className="w-5 h-5" />
            </button>

            {/* Tab 7: About the App */}
            <button
              onClick={() => setMainTab('about')}
              className={`w-11 h-11 rounded-xl flex items-center justify-center border transition-all cursor-pointer ${
                mainTab === 'about'
                  ? 'bg-amber-500/15 border-amber-500/40 text-amber-400 shadow-[0_0_12px_rgba(245,158,11,0.15)]'
                  : 'border-transparent text-slate-500 hover:text-slate-300 hover:bg-white/5'
              }`}
              title="About the App"
            >
              <Info className="w-5 h-5" />
            </button>
          </div>
          
          <div className="mt-auto flex flex-col gap-4 items-center">
            <div className="w-10 h-10 rounded-full bg-zinc-900 border border-white/10 flex items-center justify-center text-xs text-amber-500 font-mono tracking-tighter" title="haarush@gmail.com">
              <User className="w-4 h-4 text-slate-400" />
            </div>
          </div>
        </nav>

        {/* Main Command Workspace */}
        <main className="flex-1 flex flex-col p-6 lg:p-8 gap-6 min-h-0 overflow-y-auto">
          
          {/* Top Command Banner */}
          <header className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-white/5 pb-6">
            <div>
              <h1 className="text-[11px] font-medium tracking-[0.25em] text-amber-500 uppercase flex items-center gap-1.5 mb-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.6)]"></span>
                AI Schedule Planner
              </h1>
              <p className="text-2xl font-light text-white tracking-tight">
                Welcome,{' '}
                {isEditingName ? (
                  <input
                    type="text"
                    value={tempName}
                    onChange={(e) => setTempName(e.target.value)}
                    onBlur={() => {
                      setIsEditingName(false);
                      const trimmed = tempName.trim() || 'Guest';
                      setUserName(trimmed);
                      try {
                        localStorage.setItem('lifesaver_username', trimmed);
                      } catch (err) {
                        console.error(err);
                      }
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        setIsEditingName(false);
                        const trimmed = tempName.trim() || 'Guest';
                        setUserName(trimmed);
                        try {
                          localStorage.setItem('lifesaver_username', trimmed);
                        } catch (err) {
                          console.error(err);
                        }
                      } else if (e.key === 'Escape') {
                        setIsEditingName(false);
                        setTempName(userName || '');
                      }
                    }}
                    autoFocus
                    className="bg-black/80 border border-amber-500/40 rounded px-2 py-0.5 text-xl font-semibold text-amber-400 focus:outline-none focus:ring-1 focus:ring-amber-500/50 w-44 inline-block align-middle"
                  />
                ) : (
                  <span 
                    onClick={() => {
                      setTempName(userName || '');
                      setIsEditingName(true);
                    }}
                    className="font-semibold text-amber-400 border-b border-dashed border-amber-500/40 hover:border-amber-400 transition-colors cursor-pointer group"
                    title="Click to edit name directly"
                  >
                    {userName || 'Guest'} <span className="text-xs opacity-50 group-hover:opacity-100 transition-opacity">✏️</span>
                  </span>
                )}
                . You have{' '}
                <span className="font-semibold text-amber-400">
                  {(() => {
                    const totalPending = tasks.filter(t => t.status !== 'completed').length;
                    const urgentPending = tasks.filter(t => t.status !== 'completed' && (t.priority === 'critical' || t.priority === 'high')).length;
                    return `${totalPending} ${totalPending === 1 ? 'task' : 'tasks'} pending (${urgentPending} urgent)`;
                  })()}
                </span>
                .
              </p>
            </div>
            
            <div className="flex items-center gap-4 bg-white/5 px-4 py-2.5 rounded-full border border-white/10 backdrop-blur-md">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse shadow-[0_0_8px_#10b981]"></span>
              <span className="text-[10px] font-mono uppercase tracking-widest text-slate-400">
                AI ASSISTANT ACTIVE
              </span>
            </div>
          </header>

          {/* Modularized Command Workspace content switched by mainTab state to remove scrolling and optimize layouts */}
          
          {mainTab === 'focus' && (
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start animate-fadeIn">
              {/* COLUMN 1: Commitments Board & Registry */}
              <div className="xl:col-span-4 space-y-6">
                <CommitmentsBoard
                  tasks={tasks}
                  selectedTask={selectedTask}
                  setSelectedTask={setSelectedTask}
                  isPrioritizing={isPrioritizing}
                  triggerAIPrioritization={triggerAIPrioritization}
                  categories={categories}
                  setCategories={setCategories}
                  hideCompleted={hideCompleted}
                  setHideCompleted={setHideCompleted}
                  onAddTask={async (taskData) => {
                    try {
                      const res = await customFetch('/api/tasks', {
                        method: 'POST',
                        body: JSON.stringify(taskData)
                      });
                      const data = await res.json();
                      setTasks(prev => [...prev, data]);
                      setSelectedTask(data);
                    } catch (e) {
                      console.error("Failed to add task on backend", e);
                      // Fallback to local state if server fails
                      const newTask: Task = {
                        id: 'task-' + Date.now(),
                        status: 'pending',
                        subtasks: [],
                        ...taskData,
                      };
                      setTasks(prev => [...prev, newTask]);
                      setSelectedTask(newTask);
                    }
                  }}
                  onDeleteTask={handleDeleteTask}
                  onUpdateTask={handleUpdateTask}
                  getHoursLeft={getHoursLeft}
                  formatCountdown={formatCountdown}
                  getCategoryColor={getCategoryColor}
                  timerTask={timerTask}
                  setTimerTask={setTimerTask}
                  timerSeconds={timerSeconds}
                  setTimerSeconds={setTimerSeconds}
                  timerActive={timerActive}
                  setTimerActive={setTimerActive}
                  pomodoroFocus={settings.pomodoroFocus}
                  timerMode={timerMode}
                  setTimerMode={setTimerMode}
                  pomodoroSession={pomodoroSession}
                  setPomodoroSession={setPomodoroSession}
                  pomodoroBreak={settings.pomodoroBreak}
                />
              </div>

              {/* COLUMN 2: Focused Action Zone */}
              <div className="xl:col-span-8 space-y-6">
                <FocusedActionZone
                  key={userId}
                  selectedTask={selectedTask}
                  getHoursLeft={getHoursLeft}
                  formatCountdown={formatCountdown}
                  getCategoryColor={getCategoryColor}
                  setTimerTask={setTimerTask}
                  setTimerSeconds={setTimerSeconds}
                  setTimerActive={setTimerActive}
                  pomodoroFocus={settings.pomodoroFocus}
                  onUpdateTask={handleUpdateTask}
                />
              </div>
            </div>
          )}

          {mainTab === 'calendar' && (
            <SurvivalCalendar
              wakeUpTime={wakeUpTime}
              setWakeUpTime={setWakeUpTime}
              sleepTime={sleepTime}
              setSleepTime={setSleepTime}
              hasOffice={hasOffice}
              setHasOffice={setHasOffice}
              officeStart={officeStart}
              setOfficeStart={setOfficeStart}
              officeEnd={officeEnd}
              setOfficeEnd={setOfficeEnd}
              transitMins={transitMins}
              setTransitMins={setTransitMins}
              lunchStart={lunchStart}
              setLunchStart={setLunchStart}
              lunchEnd={lunchEnd}
              setLunchEnd={setLunchEnd}
              dinnerStart={dinnerStart}
              setDinnerStart={setDinnerStart}
              dinnerEnd={dinnerEnd}
              setDinnerEnd={setDinnerEnd}
              calendarEvents={combinedCalendarEvents}
              onSaveEditedEvent={handleSaveEditedEvent}
              onDeleteEvent={handleDeleteEvent}
              onAddCustomEvent={handleAddCustomEvent}
              isGeneratingOptimalCal={isGeneratingOptimalCal}
              generateOptimalSchedule={generateOptimalSchedule}
              tasks={tasks}
              onUpdateTask={handleUpdateTask}
              setTimerTask={setTimerTask}
              setTimerSeconds={setTimerSeconds}
              setTimerActive={setTimerActive}
              setMainTab={setMainTab}
              setSelectedTask={setSelectedTask}
              pomodoroFocus={settings.pomodoroFocus}
            />
          )}

          {mainTab === 'copilot' && (
            <AIRecommendationsHabits
              tasks={tasks}
              recommendations={mergedRecommendations}
              onApproveRecommendation={handleApproveRecommendation}
              habits={habits}
              onAddHabit={handleAddHabit}
              onToggleHabit={handleToggleHabit}
              onDeleteHabit={handleDeleteHabit}
            />
          )}

          {mainTab === 'assistant' && (
            <CompanionConsole
              voiceMessages={voiceMessages}
              isVoiceLoading={isVoiceLoading}
              speechFeedback={speechFeedback}
              isListening={isListening}
              toggleListening={toggleListening}
              voiceInput={voiceInput}
              setVoiceInput={setVoiceInput}
              sendChatMessage={sendChatMessage}
            />
          )}

          {mainTab === 'settings' && (
            <SettingsPanel
              settings={settings}
              onUpdateSettings={handleUpdateSettings}
              categories={categories}
              onAddCategory={handleAddCategory}
              onDeleteCategory={handleDeleteCategory}
              userName={userName}
              setUserName={setUserName}
              wakeUpTime={wakeUpTime}
              setWakeUpTime={setWakeUpTime}
              sleepTime={sleepTime}
              setSleepTime={setSleepTime}
              hasOffice={hasOffice}
              setHasOffice={setHasOffice}
              officeStart={officeStart}
              setOfficeStart={setOfficeStart}
              officeEnd={officeEnd}
              setOfficeEnd={setOfficeEnd}
              transitMins={transitMins}
              setTransitMins={setTransitMins}
              lunchStart={lunchStart}
              setLunchStart={setLunchStart}
              lunchEnd={lunchEnd}
              setLunchEnd={setLunchEnd}
              dinnerStart={dinnerStart}
              setDinnerStart={setDinnerStart}
              dinnerEnd={dinnerEnd}
              setDinnerEnd={setDinnerEnd}
            />
          )}

          {mainTab === 'help' && (
            <HelpTutorial setMainTab={setMainTab} />
          )}

          {mainTab === 'about' && (
            <AboutPanel />
          )}

        </main>
      </div>
      
    </div>
  );
}
