import { useCallback, useEffect, useRef, useState } from 'react';
import {
  DailyStats,
  DEFAULT_SETTINGS,
  Phase,
  PomodoroSettings,
  TaskItem,
} from '../types';
import { playChime } from '../utils/audio';

const STORAGE_KEYS = {
  settings: 'pomo_widget_settings_v1',
  tasks: 'pomo_widget_tasks_v1',
  activeTaskId: 'pomo_widget_active_task_v1',
  stats: 'pomo_widget_stats_v1',
};

function getTodayKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function getDurationSeconds(phase: Phase, settings: PomodoroSettings): number {
  switch (phase) {
    case 'focus':
      return Math.max(1, settings.focusMinutes) * 60;
    case 'shortBreak':
      return Math.max(1, settings.shortBreakMinutes) * 60;
    case 'longBreak':
      return Math.max(1, settings.longBreakMinutes) * 60;
  }
}

export function formatTime(totalSeconds: number): string {
  const clamped = Math.max(0, Math.ceil(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function usePomodoro() {
  const [settings, setSettings] = useState<PomodoroSettings>(() => ({
    ...DEFAULT_SETTINGS,
    ...loadJson<Partial<PomodoroSettings>>(STORAGE_KEYS.settings, {}),
  }));

  const [tasks, setTasks] = useState<TaskItem[]>(() =>
    loadJson<TaskItem[]>(STORAGE_KEYS.tasks, [])
  );

  const [activeTaskId, setActiveTaskId] = useState<string | null>(() =>
    loadJson<string | null>(STORAGE_KEYS.activeTaskId, null)
  );

  const [stats, setStats] = useState<DailyStats>(() => {
    const today = getTodayKey();
    const saved = loadJson<DailyStats | null>(STORAGE_KEYS.stats, null);
    if (saved && saved.dateKey === today) {
      return saved;
    }
    return { dateKey: today, completedPomodoros: 0, focusMinutes: 0 };
  });

  const [phase, setPhase] = useState<Phase>('focus');
  const [isRunning, setIsRunning] = useState(false);
  const [completedInCycle, setCompletedInCycle] = useState(0);
  const [remainingSeconds, setRemainingSeconds] = useState<number>(() =>
    getDurationSeconds('focus', settings)
  );

  // Refs for drift-free countdown and fresh state inside interval
  const endTimestampRef = useRef<number | null>(null);
  const settingsRef = useRef(settings);
  const phaseRef = useRef(phase);
  const completedInCycleRef = useRef(completedInCycle);
  const activeTaskIdRef = useRef(activeTaskId);
  const tasksRef = useRef(tasks);

  useEffect(() => {
    settingsRef.current = settings;
    localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(settings));
  }, [settings]);

  useEffect(() => {
    tasksRef.current = tasks;
    localStorage.setItem(STORAGE_KEYS.tasks, JSON.stringify(tasks));
  }, [tasks]);

  useEffect(() => {
    activeTaskIdRef.current = activeTaskId;
    localStorage.setItem(STORAGE_KEYS.activeTaskId, JSON.stringify(activeTaskId));
  }, [activeTaskId]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.stats, JSON.stringify(stats));
  }, [stats]);

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  useEffect(() => {
    completedInCycleRef.current = completedInCycle;
  }, [completedInCycle]);

  const totalSeconds = getDurationSeconds(phase, settings);
  const progress =
    totalSeconds > 0
      ? Math.max(0, Math.min(1, 1 - remainingSeconds / totalSeconds))
      : 0;

  const completeCurrentPhase = useCallback((wasSkipped: boolean) => {
    const currentPhase = phaseRef.current;
    const curSettings = settingsRef.current;
    let nextPhase: Phase;
    let nextCycleCount = completedInCycleRef.current;

    if (currentPhase === 'focus') {
      if (!wasSkipped) {
        const focusMins = curSettings.focusMinutes;
        const today = getTodayKey();
        setStats((prev) =>
          prev.dateKey === today
            ? {
                dateKey: today,
                completedPomodoros: prev.completedPomodoros + 1,
                focusMinutes: prev.focusMinutes + focusMins,
              }
            : {
                dateKey: today,
                completedPomodoros: 1,
                focusMinutes: focusMins,
              }
        );

        const activeId = activeTaskIdRef.current;
        if (activeId) {
          setTasks((prev) =>
            prev.map((t) =>
              t.id === activeId ? { ...t, pomodorosDone: t.pomodorosDone + 1 } : t
            )
          );
        }

        nextCycleCount += 1;
        if (nextCycleCount >= curSettings.longBreakInterval) {
          nextPhase = 'longBreak';
          nextCycleCount = 0;
        } else {
          nextPhase = 'shortBreak';
        }
      } else {
        nextPhase = 'shortBreak';
      }
    } else {
      nextPhase = 'focus';
    }

    setCompletedInCycle(nextCycleCount);
    setPhase(nextPhase);
    const nextDuration = getDurationSeconds(nextPhase, curSettings);
    setRemainingSeconds(nextDuration);

    if (!wasSkipped) {
      if (curSettings.soundEnabled) {
        playChime(
          currentPhase === 'focus' ? 'focusComplete' : 'breakComplete',
          curSettings.volume
        );
      }

      const activeTask = tasksRef.current.find((t) => t.id === activeTaskIdRef.current);
      const title =
        currentPhase === 'focus'
          ? 'Focus session complete'
          : currentPhase === 'longBreak'
            ? 'Long break finished'
            : 'Short break finished';
      const body =
        currentPhase === 'focus'
          ? nextPhase === 'longBreak'
            ? `Great streak! Time for a ${curSettings.longBreakMinutes}m long break.`
            : `Nice work${activeTask ? ` on "${activeTask.title}"` : ''}! Take a ${curSettings.shortBreakMinutes}m break.`
          : `Ready for another ${curSettings.focusMinutes}m focus block${activeTask ? ` on "${activeTask.title}"` : ''}?`;

      void window.widgetAPI?.notify(title, body);
    }

    const shouldAutoStart =
      !wasSkipped &&
      (nextPhase === 'focus'
        ? curSettings.autoStartFocus
        : curSettings.autoStartBreaks);

    if (shouldAutoStart) {
      endTimestampRef.current = Date.now() + nextDuration * 1000;
      setIsRunning(true);
    } else {
      endTimestampRef.current = null;
      setIsRunning(false);
    }
  }, []);

  // Drift-free ticker
  useEffect(() => {
    if (!isRunning) return;

    if (endTimestampRef.current === null) {
      endTimestampRef.current = Date.now() + remainingSeconds * 1000;
    }

    const tick = () => {
      if (endTimestampRef.current === null) return;
      const msLeft = endTimestampRef.current - Date.now();
      if (msLeft <= 0) {
        endTimestampRef.current = null;
        completeCurrentPhase(false);
      } else {
        setRemainingSeconds(msLeft / 1000);
      }
    };

    const interval = window.setInterval(tick, 200);
    return () => window.clearInterval(interval);
  }, [isRunning, completeCurrentPhase]);

  const toggleRunning = useCallback(() => {
    setIsRunning((prev) => {
      if (prev) {
        if (endTimestampRef.current !== null) {
          const left = Math.max(0, (endTimestampRef.current - Date.now()) / 1000);
          setRemainingSeconds(left);
        }
        endTimestampRef.current = null;
        return false;
      }
      endTimestampRef.current = Date.now() + remainingSeconds * 1000;
      return true;
    });
  }, [remainingSeconds]);

  const resetTimer = useCallback(() => {
    endTimestampRef.current = null;
    setIsRunning(false);
    setRemainingSeconds(getDurationSeconds(phaseRef.current, settingsRef.current));
  }, []);

  const skipPhase = useCallback(() => {
    endTimestampRef.current = null;
    completeCurrentPhase(true);
  }, [completeCurrentPhase]);

  const selectPhase = useCallback((nextPhase: Phase) => {
    endTimestampRef.current = null;
    setIsRunning(false);
    setPhase(nextPhase);
    setRemainingSeconds(getDurationSeconds(nextPhase, settingsRef.current));
  }, []);

  const updateSettings = useCallback(
    (patch: Partial<PomodoroSettings>) => {
      setSettings((prev) => {
        const next = { ...prev, ...patch };
        // If timer is paused and at full duration (or duration changed for active phase while paused), sync remaining time
        if (!isRunning) {
          const prevFull = getDurationSeconds(phaseRef.current, prev);
          const nextFull = getDurationSeconds(phaseRef.current, next);
          if (prevFull !== nextFull) {
            setRemainingSeconds(nextFull);
          }
        }
        return next;
      });
    },
    [isRunning]
  );

  const addTask = useCallback((title: string) => {
    const trimmed = title.trim();
    if (!trimmed) return;
    const newTask: TaskItem = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      title: trimmed,
      completed: false,
      pomodorosDone: 0,
      createdAt: Date.now(),
    };
    setTasks((prev) => [newTask, ...prev]);
    setActiveTaskId((current) => current ?? newTask.id);
  }, []);

  const toggleTaskComplete = useCallback((id: string) => {
    setTasks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t))
    );
  }, []);

  const deleteTask = useCallback((id: string) => {
    setTasks((prev) => prev.filter((t) => t.id !== id));
    setActiveTaskId((current) => (current === id ? null : current));
  }, []);

  const clearCompletedTasks = useCallback(() => {
    setTasks((prev) => {
      const remaining = prev.filter((t) => !t.completed);
      setActiveTaskId((current) =>
        remaining.some((t) => t.id === current) ? current : null
      );
      return remaining;
    });
  }, []);

  const activeTask = tasks.find((t) => t.id === activeTaskId) ?? null;

  // Ensure daily stats roll over if widget stays open past midnight
  useEffect(() => {
    const checkDate = window.setInterval(() => {
      const today = getTodayKey();
      setStats((prev) =>
        prev.dateKey === today
          ? prev
          : { dateKey: today, completedPomodoros: 0, focusMinutes: 0 }
      );
    }, 60_000);
    return () => window.clearInterval(checkDate);
  }, []);

  return {
    settings,
    updateSettings,
    phase,
    isRunning,
    remainingSeconds,
    totalSeconds,
    progress,
    completedInCycle,
    tasks,
    activeTask,
    activeTaskId,
    setActiveTaskId,
    addTask,
    toggleTaskComplete,
    deleteTask,
    clearCompletedTasks,
    stats,
    toggleRunning,
    resetTimer,
    skipPhase,
    selectPhase,
  };
}
