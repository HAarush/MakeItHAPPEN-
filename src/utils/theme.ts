export interface ThemeClasses {
  accent: string;
  text: string;
  textMedium: string;
  textLight: string;
  bg: string;
  bgHover: string;
  bgMuted: string;
  bgMutedHover: string;
  border: string;
  borderHover: string;
  borderActive: string;
  shadow: string;
  ring: string;
  focusBorder: string;
  glow: string;
  accentGlow: string;
  pulseGlow: string;
  scrollBg: string;
  gradientFrom: string;
}

export type AccentColor = 'amber' | 'emerald' | 'indigo' | 'rose' | 'cyan' | 'orange';
export type CanvasAtmosphere = 'carbon' | 'navy' | 'forest' | 'nebula' | 'contrast' | 'warm';
export type AiTone = 'academic' | 'drill' | 'stoic';

export interface AppSettings {
  accentColor: AccentColor;
  canvasAtmosphere: CanvasAtmosphere;
  pomodoroFocus: number; // in minutes
  pomodoroBreak: number; // in minutes
  pomodoroSound: boolean;
  aiTone: AiTone;
}

export const DEFAULT_SETTINGS: AppSettings = {
  accentColor: 'amber',
  canvasAtmosphere: 'carbon',
  pomodoroFocus: 25,
  pomodoroBreak: 5,
  pomodoroSound: true,
  aiTone: 'academic'
};

export const ACCENT_COLORS: { id: AccentColor; name: string; hex: string; class: string }[] = [
  { id: 'amber', name: 'Amber Apocalypse', hex: '#f59e0b', class: 'bg-amber-500' },
  { id: 'emerald', name: 'Emerald Sanctuary', hex: '#10b981', class: 'bg-emerald-500' },
  { id: 'indigo', name: 'Cosmic Indigo', hex: '#6366f1', class: 'bg-indigo-500' },
  { id: 'rose', name: 'Crimson Emergency', hex: '#f43f5e', class: 'bg-rose-500' },
  { id: 'cyan', name: 'Nordic Cyber', hex: '#06b6d4', class: 'bg-cyan-500' },
  { id: 'orange', name: 'Solar Flare', hex: '#f97316', class: 'bg-orange-500' }
];

export const CANVAS_ATMOSPHERES: { id: CanvasAtmosphere; name: string; desc: string; bgClass: string; gradientClass: string }[] = [
  { 
    id: 'carbon', 
    name: 'Carbon Slate', 
    desc: 'The original pure tactical dark carbon interface',
    bgClass: 'bg-[#050507]', 
    gradientClass: 'from-[#050507] via-[#09090f] to-[#050507]' 
  },
  { 
    id: 'navy', 
    name: 'Deep Ocean Navy', 
    desc: 'Calm underwater interface with cool blue depth',
    bgClass: 'bg-[#02040a]', 
    gradientClass: 'from-[#02040a] via-[#050c18] to-[#02040a]' 
  },
  { 
    id: 'forest', 
    name: 'Midnight Forest', 
    desc: 'Cortisol-lowering organic green shadow canvas',
    bgClass: 'bg-[#030604]', 
    gradientClass: 'from-[#030604] via-[#061208] to-[#030604]' 
  },
  { 
    id: 'nebula', 
    name: 'Cosmic Nebula', 
    desc: 'Deep galactic space atmosphere with cosmic tones',
    bgClass: 'bg-[#050308]', 
    gradientClass: 'from-[#050308] via-[#10071a] to-[#050308]' 
  },
  { 
    id: 'contrast', 
    name: 'Absolute Pitch Black', 
    desc: 'Maximum contrast OLED pitch black background',
    bgClass: 'bg-[#000000]', 
    gradientClass: 'from-[#000000] via-[#020202] to-[#000000]' 
  },
  { 
    id: 'warm', 
    name: 'Warm Obsidian', 
    desc: 'Earthy, eyes-easy basalt and warm sepia undertones',
    bgClass: 'bg-[#0c0a09]', 
    gradientClass: 'from-[#0c0a09] via-[#140f0c] to-[#0c0a09]' 
  }
];

export const getThemeClasses = (color: AccentColor): ThemeClasses => {
  switch (color) {
    case 'emerald':
      return {
        accent: 'emerald',
        text: 'text-emerald-400',
        textMedium: 'text-emerald-500',
        textLight: 'text-emerald-300',
        bg: 'bg-emerald-500',
        bgHover: 'hover:bg-emerald-600',
        bgMuted: 'bg-emerald-500/10',
        bgMutedHover: 'hover:bg-emerald-500/20',
        border: 'border-emerald-500/20',
        borderHover: 'hover:border-emerald-500/40',
        borderActive: 'border-emerald-500/50',
        shadow: 'shadow-emerald-500/20',
        ring: 'focus:ring-emerald-500',
        focusBorder: 'focus:border-emerald-500/40',
        glow: 'shadow-[0_0_12px_rgba(16,185,129,0.08)]',
        accentGlow: 'shadow-[0_0_20px_rgba(16,185,129,0.15)]',
        pulseGlow: 'shadow-[0_0_8px_rgba(16,185,129,0.6)]',
        scrollBg: 'bg-emerald-950/20',
        gradientFrom: 'from-emerald-600 to-emerald-400',
      };
    case 'indigo':
      return {
        accent: 'indigo',
        text: 'text-indigo-400',
        textMedium: 'text-indigo-500',
        textLight: 'text-indigo-300',
        bg: 'bg-indigo-500',
        bgHover: 'hover:bg-indigo-600',
        bgMuted: 'bg-indigo-500/10',
        bgMutedHover: 'hover:bg-indigo-500/20',
        border: 'border-indigo-500/20',
        borderHover: 'hover:border-indigo-500/40',
        borderActive: 'border-indigo-500/50',
        shadow: 'shadow-indigo-500/20',
        ring: 'focus:ring-indigo-500',
        focusBorder: 'focus:border-indigo-500/40',
        glow: 'shadow-[0_0_12px_rgba(99,102,241,0.08)]',
        accentGlow: 'shadow-[0_0_20px_rgba(99,102,241,0.15)]',
        pulseGlow: 'shadow-[0_0_8px_rgba(99,102,241,0.6)]',
        scrollBg: 'bg-indigo-950/20',
        gradientFrom: 'from-indigo-600 to-indigo-400',
      };
    case 'rose':
      return {
        accent: 'rose',
        text: 'text-rose-400',
        textMedium: 'text-rose-500',
        textLight: 'text-rose-300',
        bg: 'bg-rose-500',
        bgHover: 'hover:bg-rose-600',
        bgMuted: 'bg-rose-500/10',
        bgMutedHover: 'hover:bg-rose-500/20',
        border: 'border-rose-500/20',
        borderHover: 'hover:border-rose-500/40',
        borderActive: 'border-rose-500/50',
        shadow: 'shadow-rose-500/20',
        ring: 'focus:ring-rose-500',
        focusBorder: 'focus:border-rose-500/40',
        glow: 'shadow-[0_0_12px_rgba(244,63,94,0.08)]',
        accentGlow: 'shadow-[0_0_20px_rgba(244,63,94,0.15)]',
        pulseGlow: 'shadow-[0_0_8px_rgba(244,63,94,0.6)]',
        scrollBg: 'bg-rose-950/20',
        gradientFrom: 'from-rose-600 to-rose-400',
      };
    case 'cyan':
      return {
        accent: 'cyan',
        text: 'text-cyan-400',
        textMedium: 'text-cyan-500',
        textLight: 'text-cyan-300',
        bg: 'bg-cyan-500',
        bgHover: 'hover:bg-cyan-600',
        bgMuted: 'bg-cyan-500/10',
        bgMutedHover: 'hover:bg-cyan-500/20',
        border: 'border-cyan-500/20',
        borderHover: 'hover:border-cyan-500/40',
        borderActive: 'border-cyan-500/50',
        shadow: 'shadow-cyan-500/20',
        ring: 'focus:ring-cyan-500',
        focusBorder: 'focus:border-cyan-500/40',
        glow: 'shadow-[0_0_12px_rgba(6,182,212,0.08)]',
        accentGlow: 'shadow-[0_0_20px_rgba(6,182,212,0.15)]',
        pulseGlow: 'shadow-[0_0_8px_rgba(6,182,212,0.6)]',
        scrollBg: 'bg-cyan-950/20',
        gradientFrom: 'from-cyan-600 to-cyan-400',
      };
    case 'orange':
      return {
        accent: 'orange',
        text: 'text-orange-400',
        textMedium: 'text-orange-500',
        textLight: 'text-orange-300',
        bg: 'bg-orange-500',
        bgHover: 'hover:bg-orange-600',
        bgMuted: 'bg-orange-500/10',
        bgMutedHover: 'hover:bg-orange-500/20',
        border: 'border-orange-500/20',
        borderHover: 'hover:border-orange-500/40',
        borderActive: 'border-orange-500/50',
        shadow: 'shadow-orange-500/20',
        ring: 'focus:ring-orange-500',
        focusBorder: 'focus:border-orange-500/40',
        glow: 'shadow-[0_0_12px_rgba(249,115,22,0.08)]',
        accentGlow: 'shadow-[0_0_20px_rgba(249,115,22,0.15)]',
        pulseGlow: 'shadow-[0_0_8px_rgba(249,115,22,0.6)]',
        scrollBg: 'bg-orange-950/20',
        gradientFrom: 'from-orange-600 to-orange-400',
      };
    case 'amber':
    default:
      return {
        accent: 'amber',
        text: 'text-amber-400',
        textMedium: 'text-amber-500',
        textLight: 'text-amber-300',
        bg: 'bg-amber-500',
        bgHover: 'hover:bg-amber-600',
        bgMuted: 'bg-amber-500/10',
        bgMutedHover: 'hover:bg-amber-500/20',
        border: 'border-amber-500/20',
        borderHover: 'hover:border-amber-500/40',
        borderActive: 'border-amber-500/50',
        shadow: 'shadow-amber-500/20',
        ring: 'focus:ring-amber-500',
        focusBorder: 'focus:border-amber-500/40',
        glow: 'shadow-[0_0_12px_rgba(245,158,11,0.08)]',
        accentGlow: 'shadow-[0_0_20px_rgba(245,158,11,0.15)]',
        pulseGlow: 'shadow-[0_0_8px_rgba(245,158,11,0.6)]',
        scrollBg: 'bg-amber-950/20',
        gradientFrom: 'from-amber-600 to-amber-400',
      };
  }
};
