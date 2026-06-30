import React, { useState, useEffect } from 'react';
import { 
  Palette, 
  Layers, 
  Clock, 
  User, 
  Calendar, 
  Plus, 
  Trash2, 
  Volume2, 
  VolumeX, 
  Sparkles, 
  Save, 
  Coffee, 
  ShieldAlert, 
  BookOpen, 
  Activity,
  Check
} from 'lucide-react';
import { 
  ACCENT_COLORS, 
  CANVAS_ATMOSPHERES, 
  AccentColor, 
  CanvasAtmosphere, 
  AiTone, 
  AppSettings 
} from '../utils/theme';

interface SettingsPanelProps {
  settings: AppSettings;
  onUpdateSettings: (newSettings: Partial<AppSettings>) => void;
  categories: string[];
  onAddCategory: (cat: string) => void;
  onDeleteCategory: (cat: string) => void;
  
  // User Profile
  userName: string;
  setUserName: (name: string) => void;
  
  // Routine settings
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
}

export const SettingsPanel: React.FC<SettingsPanelProps> = ({
  settings,
  onUpdateSettings,
  categories,
  onAddCategory,
  onDeleteCategory,
  userName,
  setUserName,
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
}) => {
  const [newCatName, setNewCatName] = useState('');
  const [saveFeedback, setSaveFeedback] = useState(false);
  const [localName, setLocalName] = useState(userName);

  useEffect(() => {
    setLocalName(userName);
  }, [userName]);

  const handleAddCategorySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newCatName.trim();
    if (trimmed) {
      onAddCategory(trimmed);
      setNewCatName('');
    }
  };

  const triggerSaveFeedback = () => {
    setSaveFeedback(true);
    setTimeout(() => setSaveFeedback(false), 2000);
  };

  return (
    <div className="max-w-6xl mx-auto w-full space-y-8 pb-16 animate-fadeIn">
      
      {/* Intro Panel */}
      <div className="bg-gradient-to-r from-amber-500/10 via-transparent to-transparent border border-white/5 rounded-3xl p-6 lg:p-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-light text-white tracking-tight flex items-center gap-2">
              <Palette className="w-5 h-5 text-amber-500" />
              Settings & Customization
            </h2>
            <p className="text-xs text-slate-400 mt-1 max-w-xl">
              Customize your theme, tailor your visual layout, adjust focus sessions, and schedule your routine.
            </p>
          </div>
          
          <button
            onClick={() => {
              triggerSaveFeedback();
            }}
            className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-black font-semibold text-xs rounded-xl tracking-wider transition-colors inline-flex items-center gap-2 shadow-lg shadow-amber-500/10 cursor-pointer self-start md:self-auto"
          >
            <Save className="w-4 h-4" />
            {saveFeedback ? 'SETTINGS SAVED' : 'SAVE CONFIGURATION'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* LEFT COLUMN: VISUAL DESIGN & CUSTOMIZATION */}
        <div className="lg:col-span-7 space-y-8">
          
          {/* Section 1: Visual Accent Presets */}
          <div className="bg-black/20 border border-white/5 rounded-3xl p-6 space-y-4">
            <h3 className="text-xs font-semibold uppercase tracking-widest text-slate-300 flex items-center gap-2">
              <Palette className="w-4 h-4 text-amber-500" />
              Accent Palette Selector
            </h3>
            
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {ACCENT_COLORS.map((color) => {
                const isSelected = settings.accentColor === color.id;
                return (
                  <button
                    key={color.id}
                    onClick={() => {
                      onUpdateSettings({ accentColor: color.id });
                      triggerSaveFeedback();
                    }}
                    className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer flex flex-col gap-2 relative ${
                      isSelected 
                        ? 'border-amber-500/40 bg-amber-500/5 shadow-[0_0_12px_rgba(245,158,11,0.05)]' 
                        : 'border-white/5 bg-white/[0.02] hover:bg-white/5 hover:border-white/10'
                    }`}
                  >
                    <div className="flex justify-between items-center">
                      <div className={`w-3.5 h-3.5 rounded-full ${color.class} border border-white/20`} />
                      {isSelected && (
                        <div className="w-4 h-4 rounded-full bg-amber-500 flex items-center justify-center">
                          <Check className="w-2.5 h-2.5 text-black stroke-[3]" />
                        </div>
                      )}
                    </div>
                    <span className="text-[11px] font-semibold text-slate-200 mt-1">{color.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Section 2: Space Canvas Theme */}
          <div className="bg-black/20 border border-white/5 rounded-3xl p-6 space-y-4">
            <h3 className="text-xs font-semibold uppercase tracking-widest text-slate-300 flex items-center gap-2">
              <Layers className="w-4 h-4 text-amber-500" />
              Canvas Theme
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {CANVAS_ATMOSPHERES.map((atm) => {
                const isSelected = settings.canvasAtmosphere === atm.id;
                return (
                  <button
                    key={atm.id}
                    onClick={() => {
                      onUpdateSettings({ canvasAtmosphere: atm.id });
                      triggerSaveFeedback();
                    }}
                    className={`p-4 rounded-2xl border text-left transition-all cursor-pointer flex flex-col gap-1.5 ${
                      isSelected 
                        ? 'border-amber-500/40 bg-amber-500/5 shadow-[0_0_12px_rgba(245,158,11,0.05)]' 
                        : 'border-white/5 bg-white/[0.02] hover:bg-white/5 hover:border-white/10'
                    }`}
                  >
                    <div className="flex justify-between items-center w-full">
                      <span className="text-[11px] font-semibold text-white">{atm.name}</span>
                      {isSelected && (
                        <span className="px-1.5 py-0.5 rounded text-[8px] font-mono bg-amber-500/10 text-amber-400 border border-amber-500/20">
                          ACTIVE
                        </span>
                      )}
                    </div>
                    <p className="text-[9px] text-slate-500 leading-normal">{atm.desc}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Section 3: Pomodoro Focus Timer Settings */}
          <div className="bg-black/20 border border-white/5 rounded-3xl p-6 space-y-5">
            <h3 className="text-xs font-semibold uppercase tracking-widest text-slate-300 flex items-center gap-2">
              <Clock className="w-4 h-4 text-amber-500" />
              Focus Timer Settings
            </h3>
            
            <div className="space-y-4">
              {/* Focus duration */}
              <div className="space-y-2">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-400 font-medium">Focus duration</span>
                  <span className="text-amber-400 font-semibold font-mono">{settings.pomodoroFocus} minutes</span>
                </div>
                <input
                  type="range"
                  min="5"
                  max="90"
                  step="5"
                  value={settings.pomodoroFocus}
                  onChange={(e) => {
                    onUpdateSettings({ pomodoroFocus: parseInt(e.target.value) });
                  }}
                  className="w-full accent-amber-500 h-1 bg-white/5 rounded-lg appearance-none cursor-pointer"
                />
                <div className="flex justify-between text-[9px] font-mono text-slate-500">
                  <span>5m (Quick Focus)</span>
                  <span>25m (Default)</span>
                  <span>45m (Deep Focus)</span>
                  <span>90m (Extended Focus)</span>
                </div>
              </div>

              {/* Break duration */}
              <div className="space-y-2">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-400 font-medium">Break duration</span>
                  <span className="text-amber-400 font-semibold font-mono">{settings.pomodoroBreak} minutes</span>
                </div>
                <input
                  type="range"
                  min="2"
                  max="30"
                  step="1"
                  value={settings.pomodoroBreak}
                  onChange={(e) => {
                    onUpdateSettings({ pomodoroBreak: parseInt(e.target.value) });
                  }}
                  className="w-full accent-amber-500 h-1 bg-white/5 rounded-lg appearance-none cursor-pointer"
                />
                <div className="flex justify-between text-[9px] font-mono text-slate-500">
                  <span>2m (Breathing)</span>
                  <span>5m (Standard)</span>
                  <span>15m (Mindful stretch)</span>
                  <span>30m (Full recharge)</span>
                </div>
              </div>

              {/* Audio and Alerts */}
              <div className="pt-2 border-t border-white/5 flex items-center justify-between">
                <div>
                  <div className="text-xs font-semibold text-slate-200">Alert Audio Triggers</div>
                  <div className="text-[10px] text-slate-500">Enable sound alerts on interval completions</div>
                </div>
                
                <button
                  onClick={() => {
                    onUpdateSettings({ pomodoroSound: !settings.pomodoroSound });
                    triggerSaveFeedback();
                  }}
                  className={`p-2.5 rounded-xl border transition-all cursor-pointer ${
                    settings.pomodoroSound
                      ? 'bg-amber-500/10 border-amber-500/30 text-amber-400 shadow-[0_0_10px_rgba(245,158,11,0.05)]'
                      : 'bg-white/5 border-white/10 text-slate-500 hover:text-slate-300'
                  }`}
                >
                  {settings.pomodoroSound ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
                </button>
              </div>
            </div>
          </div>

          {/* Section 4: AI Voice Tone */}
          <div className="bg-black/20 border border-white/5 rounded-3xl p-6 space-y-4">
            <h3 className="text-xs font-semibold uppercase tracking-widest text-slate-300 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-500" />
              AI Assistant Tone Settings
            </h3>
            
            <div className="space-y-3">
              {[
                { 
                  id: 'academic' as AiTone, 
                  name: 'Calm Coach', 
                  desc: 'Focuses on reducing stress, managing time, structured study guidance, and calming breathing reminders.',
                  icon: <BookOpen className="w-4 h-4 text-emerald-400" />
                },
                { 
                  id: 'drill' as AiTone, 
                  name: 'Energetic Motivator', 
                  desc: 'Provides high energy motivation, focus enforcement, active countdown reminders, and efficient scheduling.',
                  icon: <ShieldAlert className="w-4 h-4 text-rose-400" />
                },
                { 
                  id: 'stoic' as AiTone, 
                  name: 'Stoic Mindful Guard', 
                  desc: 'Maintains perspective-oriented thinking, philosophical calm, peaceful focus sessions, and durable quietude.',
                  icon: <Activity className="w-4 h-4 text-sky-400" />
                }
              ].map((tone) => {
                const isSelected = settings.aiTone === tone.id;
                return (
                  <button
                    key={tone.id}
                    onClick={() => {
                      onUpdateSettings({ aiTone: tone.id });
                      triggerSaveFeedback();
                    }}
                    className={`w-full p-4 rounded-2xl border text-left flex gap-3.5 transition-all cursor-pointer ${
                      isSelected 
                        ? 'border-amber-500/40 bg-amber-500/5 shadow-[0_0_12px_rgba(245,158,11,0.05)]' 
                        : 'border-white/5 bg-white/[0.02] hover:bg-white/5'
                    }`}
                  >
                    <div className="p-2.5 rounded-xl bg-white/5 h-fit mt-0.5">
                      {tone.icon}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-semibold text-white">{tone.name}</span>
                        {isSelected && (
                          <span className="w-4 h-4 rounded-full bg-amber-500 flex items-center justify-center">
                            <Check className="w-2.5 h-2.5 text-black stroke-[3]" />
                          </span>
                        )}
                      </div>
                      <p className="text-[10px] text-slate-500 mt-1 leading-relaxed">{tone.desc}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

        </div>

        {/* RIGHT COLUMN: ROUTINE & CATEGORIES */}
        <div className="lg:col-span-5 space-y-8">
          
          {/* Section: User Profile Settings */}
          <div className="bg-black/20 border border-white/5 rounded-3xl p-6 space-y-4">
            <h3 className="text-xs font-semibold uppercase tracking-widest text-slate-300 flex items-center gap-2">
              <User className="w-4 h-4 text-amber-500" />
              User Profile Settings
            </h3>
            <p className="text-[10px] text-slate-500 leading-normal">
              Enter your name to customize your dashboard welcoming banners.
            </p>
            <div className="space-y-1">
              <label className="text-[9px] uppercase font-mono tracking-widest text-slate-400">Your Name</label>
              <input
                type="text"
                placeholder="Enter your name..."
                value={localName}
                onChange={(e) => setLocalName(e.target.value)}
                onBlur={() => {
                  const trimmed = localName.trim();
                  if (trimmed && trimmed !== userName) {
                    setUserName(trimmed);
                  }
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    const trimmed = localName.trim();
                    if (trimmed && trimmed !== userName) {
                      setUserName(trimmed);
                    }
                  }
                }}
                className="w-full bg-black/60 border border-white/5 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-amber-500/40"
              />
            </div>
          </div>
          
          {/* Section 5: Routine Time Settings */}
          <div className="bg-black/20 border border-white/5 rounded-3xl p-6 space-y-4">
            <h3 className="text-xs font-semibold uppercase tracking-widest text-slate-300 flex items-center gap-2">
              <Calendar className="w-4 h-4 text-amber-500" />
              Routine Settings
            </h3>
            
            <p className="text-[10px] text-slate-500 leading-normal">
              These settings dictate how the scheduler schedules free slots in your routine for your tasks.
            </p>

            <div className="space-y-3.5 pt-2">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[9px] uppercase font-mono tracking-widest text-slate-400">Wake Up Time</label>
                  <input
                    type="time"
                    value={wakeUpTime}
                    onChange={(e) => setWakeUpTime(e.target.value)}
                    className="w-full bg-black/60 border border-white/5 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-amber-500/40"
                  />
                </div>
                
                <div className="space-y-1">
                  <label className="text-[9px] uppercase font-mono tracking-widest text-slate-400">Sleep Time</label>
                  <input
                    type="time"
                    value={sleepTime}
                    onChange={(e) => setSleepTime(e.target.value)}
                    className="w-full bg-black/60 border border-white/5 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-amber-500/40"
                  />
                </div>
              </div>

              {/* Office/School commitments toggle */}
              <div className="p-3 bg-white/[0.02] border border-white/5 rounded-xl space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-[11px] font-semibold text-slate-200">Core Academic/Office Blocks</div>
                    <div className="text-[9px] text-slate-500">Lock times away from auto scheduling</div>
                  </div>
                  <input
                    type="checkbox"
                    checked={hasOffice}
                    onChange={(e) => setHasOffice(e.target.checked)}
                    className="w-4 h-4 rounded accent-amber-500 cursor-pointer"
                  />
                </div>

                {hasOffice && (
                  <div className="grid grid-cols-2 gap-2 animate-fadeIn pt-1.5 border-t border-white/5">
                    <div>
                      <label className="text-[8px] uppercase font-mono tracking-widest text-slate-400">Office Start</label>
                      <input
                        type="time"
                        value={officeStart}
                        onChange={(e) => setOfficeStart(e.target.value)}
                        className="w-full bg-black/60 border border-white/5 rounded-md px-2 py-1 text-[10px] text-white focus:outline-none focus:border-amber-500/40"
                      />
                    </div>
                    <div>
                      <label className="text-[8px] uppercase font-mono tracking-widest text-slate-400">Office End</label>
                      <input
                        type="time"
                        value={officeEnd}
                        onChange={(e) => setOfficeEnd(e.target.value)}
                        className="w-full bg-black/60 border border-white/5 rounded-md px-2 py-1 text-[10px] text-white focus:outline-none focus:border-amber-500/40"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Lunch & Dinner Break times */}
              <div className="p-3 bg-white/[0.02] border border-white/5 rounded-xl space-y-2">
                <div className="text-[11px] font-semibold text-slate-200">Meal & Break Settings</div>
                
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <div>
                    <label className="text-[8px] uppercase font-mono tracking-widest text-slate-400">Lunch Starts</label>
                    <input
                      type="time"
                      value={lunchStart}
                      onChange={(e) => setLunchStart(e.target.value)}
                      className="w-full bg-black/60 border border-white/5 rounded-md px-2 py-1 text-[10px] text-white focus:outline-none focus:border-amber-500/40"
                    />
                  </div>
                  <div>
                    <label className="text-[8px] uppercase font-mono tracking-widest text-slate-400">Lunch Ends</label>
                    <input
                      type="time"
                      value={lunchEnd}
                      onChange={(e) => setLunchEnd(e.target.value)}
                      className="w-full bg-black/60 border border-white/5 rounded-md px-2 py-1 text-[10px] text-white focus:outline-none focus:border-amber-500/40"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-1">
                  <div>
                    <label className="text-[8px] uppercase font-mono tracking-widest text-slate-400">Dinner Starts</label>
                    <input
                      type="time"
                      value={dinnerStart}
                      onChange={(e) => setDinnerStart(e.target.value)}
                      className="w-full bg-black/60 border border-white/5 rounded-md px-2 py-1 text-[10px] text-white focus:outline-none focus:border-amber-500/40"
                    />
                  </div>
                  <div>
                    <label className="text-[8px] uppercase font-mono tracking-widest text-slate-400">Dinner Ends</label>
                    <input
                      type="time"
                      value={dinnerEnd}
                      onChange={(e) => setDinnerEnd(e.target.value)}
                      className="w-full bg-black/60 border border-white/5 rounded-md px-2 py-1 text-[10px] text-white focus:outline-none focus:border-amber-500/40"
                    />
                  </div>
                </div>
              </div>

              {/* Transit minute slider */}
              <div className="space-y-1.5 pt-1">
                <div className="flex justify-between text-[10px]">
                  <span className="text-slate-400">Estimated Commute / Transit Time</span>
                  <span className="text-amber-400 font-mono">{transitMins} mins</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="120"
                  step="5"
                  value={transitMins}
                  onChange={(e) => setTransitMins(parseInt(e.target.value))}
                  className="w-full accent-amber-500 h-1 bg-white/5 rounded-lg appearance-none cursor-pointer"
                />
              </div>

            </div>
          </div>

          {/* Section 6: Manage Categories */}
          <div className="bg-black/20 border border-white/5 rounded-3xl p-6 space-y-4">
            <h3 className="text-xs font-semibold uppercase tracking-widest text-slate-300 flex items-center gap-2">
              <Plus className="w-4 h-4 text-amber-500" />
              Manage Categories
            </h3>
            
            <p className="text-[10px] text-slate-500 leading-normal">
              Add or remove categories to help organize your schedule.
            </p>

            <form onSubmit={handleAddCategorySubmit} className="flex gap-2">
              <input
                type="text"
                placeholder="E.g., Research, Research, Gym..."
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
                className="flex-1 bg-black/60 border border-white/5 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-amber-500/40"
              />
              <button
                type="submit"
                disabled={!newCatName.trim()}
                className="px-3.5 py-2 bg-white hover:bg-slate-200 text-slate-950 font-semibold text-xs rounded-xl flex items-center gap-1 transition-colors disabled:opacity-40 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Add
              </button>
            </form>

            <div className="space-y-1.5 max-h-[180px] overflow-y-auto pr-1">
              {categories.map((cat) => (
                <div 
                  key={cat} 
                  className="flex items-center justify-between px-3.5 py-2 bg-white/[0.02] border border-white/5 hover:bg-white/[0.04] rounded-xl text-xs transition-colors"
                >
                  <span className="text-slate-200 font-medium">{cat}</span>
                  <button
                    type="button"
                    onClick={() => {
                      onDeleteCategory(cat);
                      triggerSaveFeedback();
                    }}
                    className="p-1 rounded text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
                    title={`Delete category: ${cat}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

        </div>

      </div>

    </div>
  );
};
