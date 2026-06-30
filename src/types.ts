export interface SubTask {
  id: string;
  title: string;
  completed: boolean;
}

export interface SurvivalStep {
  id: string;
  time: string;
  action: string;
  durationMinutes: number;
  completed: boolean;
}

export interface Task {
  id: string;
  title: string;
  description: string;
  deadline: string; // ISO string
  estimatedHours: number;
  priority: 'low' | 'medium' | 'high' | 'critical';
  status: 'pending' | 'in_progress' | 'completed' | 'missed';
  category: string;
  
  // Recurrence configuration
  recurrence?: 'none' | 'daily' | 'weekly' | 'monthly' | 'custom';
  recurrenceInterval?: number; // e.g., repeat every 2 days
  isRecurringParent?: boolean;
  recurringParentId?: string;

  // AI-generated attributes
  aiPriorityScore?: number; // 0 to 100
  aiReasoning?: string;
  subtasks: SubTask[];
  survivalPlan?: SurvivalStep[]; // Hourly checklist for critical tasks
  extensionDraft?: string;       // AI draft requesting an extension
  studyGuide?: string;           // AI resources, summaries, or flashcards
  suggestedSubtasks?: { title: string; estimatedMinutes: number }[];
}

export interface Habit {
  id: string;
  title: string;
  frequency: 'daily' | 'weekly';
  completedToday: boolean;
  streak: number;
  icon: string;
  purpose: string; // E.g., 'Stay hydrated', 'Mental reset'
}

export interface ProductivityRecommendation {
  id: string;
  title: string;
  description: string;
  impact: 'high' | 'medium';
  type: 'tactical' | 'mindset' | 'emergency' | 'recurrence';
  taskTitle?: string;
  category?: string;
  priority?: Task['priority'];
  estimatedHours?: number;
}

export type Recommendation = ProductivityRecommendation;

export interface CalendarEvent {
  id?: string;
  startTime: string;
  endTime: string;
  title: string;
  type: 'focus_task' | 'buffer' | 'routine';
  category?: string;
  colorClass: string;
  taskRefId?: string;
}

export interface VoiceMessage {
  id: string;
  sender: 'user' | 'ai';
  text: string;
  timestamp: string;
}
