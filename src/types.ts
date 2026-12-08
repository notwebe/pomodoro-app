export type Phase = 'focus' | 'shortBreak' | 'longBreak';

export type ExpandedView = 'timer' | 'tasks' | 'settings';

export type GlassTheme = 'dark' | 'light';

export interface PomodoroSettings {
  focusMinutes: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
  longBreakInterval: number;
  autoStartBreaks: boolean;
  autoStartFocus: boolean;
  soundEnabled: boolean;
  volume: number; // 0 to 1
  opacity: number; // 0.30 to 0.92
  glassTheme: GlassTheme;
  alwaysOnTop: boolean;
}

export interface TaskItem {
  id: string;
  title: string;
  completed: boolean;
  pomodorosDone: number;
  createdAt: number;
}

export interface DailyStats {
  dateKey: string; // YYYY-MM-DD local date
  completedPomodoros: number;
  focusMinutes: number;
}

export interface SyncedTrayState {
  timeText: string;
  phaseLabel: string;
  isRunning: boolean;
  isCompact: boolean;
  alwaysOnTop: boolean;
}

export type TrayAction =
  | 'toggle-running'
  | 'toggle-compact'
  | 'reset'
  | 'skip'
  | 'pin-on'
  | 'pin-off';

export interface WidgetAPI {
  setSize: (width: number, height: number) => Promise<void>;
  setAlwaysOnTop: (flag: boolean) => Promise<void>;
  hide: () => Promise<void>;
  quit: () => Promise<void>;
  notify: (title: string, body: string) => Promise<void>;
  syncState: (state: SyncedTrayState) => void;
  onTrayAction: (callback: (action: TrayAction) => void) => () => void;
}

declare global {
  interface Window {
    widgetAPI?: WidgetAPI;
  }
}

export const DEFAULT_SETTINGS: PomodoroSettings = {
  focusMinutes: 25,
  shortBreakMinutes: 5,
  longBreakMinutes: 15,
  longBreakInterval: 4,
  autoStartBreaks: false,
  autoStartFocus: false,
  soundEnabled: true,
  volume: 0.7,
  opacity: 0.64,
  glassTheme: 'dark',
  alwaysOnTop: true,
};

export const PHASE_META: Record<
  Phase,
  {
    label: string;
    shortLabel: string;
    accent: string;
    accentSoft: string;
    causticA: string;
    causticB: string;
  }
> = {
  focus: {
    label: 'Focus',
    shortLabel: 'Focus',
    accent: '#FF6961',
    accentSoft: 'rgba(255, 105, 97, 0.32)',
    causticA: 'rgba(255, 110, 96, 0.30)',
    causticB: 'rgba(255, 179, 107, 0.20)',
  },
  shortBreak: {
    label: 'Short Break',
    shortLabel: 'Short',
    accent: '#30D158',
    accentSoft: 'rgba(48, 209, 88, 0.30)',
    causticA: 'rgba(48, 209, 88, 0.28)',
    causticB: 'rgba(100, 210, 255, 0.22)',
  },
  longBreak: {
    label: 'Long Break',
    shortLabel: 'Long',
    accent: '#5AC8FA',
    accentSoft: 'rgba(90, 200, 250, 0.32)',
    causticA: 'rgba(90, 200, 250, 0.30)',
    causticB: 'rgba(175, 130, 255, 0.22)',
  },
};
