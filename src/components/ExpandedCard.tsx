import React from 'react';
import {
  ArrowLeft,
  CheckSquare,
  Flame,
  Minimize2,
  Minus,
  Pause,
  Pin,
  PinOff,
  Play,
  RotateCcw,
  SkipForward,
  SlidersHorizontal,
  Target,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  DailyStats,
  ExpandedView,
  PHASE_META,
  Phase,
  PomodoroSettings,
  TaskItem,
} from '../types';
import { formatTime } from '../hooks/usePomodoro';
import { TaskPanel } from './TaskPanel';
import { SettingsPanel } from './SettingsPanel';

interface ExpandedCardProps {
  view: ExpandedView;
  onChangeView: (view: ExpandedView) => void;
  phase: Phase;
  remainingSeconds: number;
  progress: number;
  isRunning: boolean;
  completedInCycle: number;
  settings: PomodoroSettings;
  tasks: TaskItem[];
  activeTask: TaskItem | null;
  activeTaskId: string | null;
  stats: DailyStats;
  onToggleRunning: () => void;
  onReset: () => void;
  onSkip: () => void;
  onSelectPhase: (phase: Phase) => void;
  onUpdateSettings: (patch: Partial<PomodoroSettings>) => void;
  onSelectActiveTask: (id: string | null) => void;
  onAddTask: (title: string) => void;
  onToggleTaskComplete: (id: string) => void;
  onDeleteTask: (id: string) => void;
  onClearCompletedTasks: () => void;
  onSwitchCompact: () => void;
  onHideToTray: () => void;
  onQuit: () => void;
}

const PHASES: Phase[] = ['focus', 'shortBreak', 'longBreak'];

export const ExpandedCard: React.FC<ExpandedCardProps> = ({
  view,
  onChangeView,
  phase,
  remainingSeconds,
  progress,
  isRunning,
  completedInCycle,
  settings,
  tasks,
  activeTask,
  activeTaskId,
  stats,
  onToggleRunning,
  onReset,
  onSkip,
  onSelectPhase,
  onUpdateSettings,
  onSelectActiveTask,
  onAddTask,
  onToggleTaskComplete,
  onDeleteTask,
  onClearCompletedTasks,
  onSwitchCompact,
  onHideToTray,
  onQuit,
}) => {
  const meta = PHASE_META[phase];
  const pendingTaskCount = tasks.filter((t) => !t.completed).length;

  // Ring geometry
  const ringSize = 172;
  const strokeWidth = 6;
  const radius = (ringSize - strokeWidth * 2) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - progress);

  return (
    <div className="card-shell liquid-glass">
      <div className="glass-caustic card-caustic-a" aria-hidden="true" />
      <div className="glass-caustic card-caustic-b" aria-hidden="true" />
      <div className="glass-sheen card-sheen" aria-hidden="true" />

      {/* Header (draggable) */}
      <header className="card-header drag-region">
        <div className="header-left">
          {view !== 'timer' ? (
            <button
              type="button"
              className="back-btn no-drag"
              onClick={() => onChangeView('timer')}
            >
              <ArrowLeft size={14} />
              <span>{view === 'tasks' ? 'Tasks' : 'Settings'}</span>
            </button>
          ) : (
            <div className="brand-badge">
              <span className={`brand-dot ${isRunning ? 'is-pulsing' : ''}`} />
              <span className="brand-title">Pomo</span>
            </div>
          )}
        </div>

        <div className="header-actions no-drag">
          <button
            type="button"
            className={`icon-btn ${settings.alwaysOnTop ? 'is-accent' : ''}`}
            onClick={() => onUpdateSettings({ alwaysOnTop: !settings.alwaysOnTop })}
            title={settings.alwaysOnTop ? 'Always on top: ON' : 'Always on top: OFF'}
            aria-label="Toggle always on top"
          >
            {settings.alwaysOnTop ? <Pin size={13} /> : <PinOff size={13} />}
          </button>

          <button
            type="button"
            className={`icon-btn ${view === 'tasks' ? 'is-active' : ''}`}
            onClick={() => onChangeView(view === 'tasks' ? 'timer' : 'tasks')}
            title="Tasks"
            aria-label="Tasks"
          >
            <CheckSquare size={13} />
            {pendingTaskCount > 0 && <span className="icon-badge">{pendingTaskCount}</span>}
          </button>

          <button
            type="button"
            className={`icon-btn ${view === 'settings' ? 'is-active' : ''}`}
            onClick={() => onChangeView(view === 'settings' ? 'timer' : 'settings')}
            title="Settings"
            aria-label="Settings"
          >
            <SlidersHorizontal size={13} />
          </button>

          <button
            type="button"
            className="icon-btn"
            onClick={onSwitchCompact}
            title="Compact pill mode"
            aria-label="Switch to compact pill"
          >
            <Minimize2 size={13} />
          </button>

          <button
            type="button"
            className="icon-btn"
            onClick={onHideToTray}
            title="Hide to system tray"
            aria-label="Hide to system tray"
          >
            <Minus size={14} />
          </button>
        </div>
      </header>

      {/* Live mini timer bar when viewing Tasks or Settings */}
      {view !== 'timer' && (
        <div className="mini-strip no-drag">
          <div className="mini-strip-left" onClick={() => onChangeView('timer')}>
            <span className={`mini-dot ${isRunning ? 'is-pulsing' : ''}`} />
            <span className="mini-strip-phase">{meta.label}</span>
            <span className="mini-strip-time">{formatTime(remainingSeconds)}</span>
          </div>
          <button
            type="button"
            className="mini-strip-btn"
            onClick={onToggleRunning}
            title={isRunning ? 'Pause' : 'Start'}
          >
            {isRunning ? <Pause size={12} fill="currentColor" /> : <Play size={12} fill="currentColor" />}
          </button>
        </div>
      )}

      {/* Main Content */}
      {view === 'timer' && (
        <main className="timer-body">
          {/* Phase Switcher */}
          <div className="phase-tabs no-drag" role="tablist" aria-label="Timer phase">
            {PHASES.map((p) => (
              <button
                key={p}
                type="button"
                role="tab"
                aria-selected={phase === p}
                className={`phase-tab ${phase === p ? 'is-selected' : ''}`}
                onClick={() => onSelectPhase(p)}
              >
                {PHASE_META[p].shortLabel}
              </button>
            ))}
          </div>

          {/* Circular Progress Ring */}
          <div className="ring-container">
            <div className="ring-glass-well" aria-hidden="true" />
            <svg
              width={ringSize}
              height={ringSize}
              viewBox={`0 0 ${ringSize} ${ringSize}`}
              className="timer-svg"
            >
              <defs>
                <linearGradient id="liquidRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="var(--accent)" stopOpacity="1" />
                  <stop offset="100%" stopColor="var(--accent)" stopOpacity="0.62" />
                </linearGradient>
              </defs>
              <circle
                cx={ringSize / 2}
                cy={ringSize / 2}
                r={radius}
                className="ring-track"
                strokeWidth={strokeWidth}
                fill="none"
              />
              <circle
                cx={ringSize / 2}
                cy={ringSize / 2}
                r={radius}
                className="ring-progress ring-glow"
                stroke="url(#liquidRingGrad)"
                strokeWidth={strokeWidth}
                fill="none"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                strokeLinecap="round"
                transform={`rotate(-90 ${ringSize / 2} ${ringSize / 2})`}
              />
            </svg>

            <div className="ring-center">
              <span className="timer-digits">{formatTime(remainingSeconds)}</span>
              <span className="timer-phase-label">{meta.label}</span>
              <div
                className="cycle-dots"
                title={`${completedInCycle} of ${settings.longBreakInterval} focus sessions until long break`}
              >
                {Array.from({ length: settings.longBreakInterval }).map((_, i) => (
                  <span
                    key={i}
                    className={`cycle-dot ${i < completedInCycle ? 'is-filled' : ''}`}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Active Focus Task Chip */}
          <button
            type="button"
            className={`active-task-chip no-drag ${activeTask ? 'has-task' : ''}`}
            onClick={() => onChangeView('tasks')}
            title="Click to manage focus tasks"
          >
            <Target size={13} className="chip-icon" />
            <span className="chip-text">
              {activeTask ? activeTask.title : 'Pick a focus task...'}
            </span>
          </button>

          {/* Controls */}
          <div className="controls-row no-drag">
            <button
              type="button"
              className="control-secondary"
              onClick={onReset}
              title="Reset timer"
              aria-label="Reset timer"
            >
              <RotateCcw size={15} />
            </button>

            <button
              type="button"
              className={`control-primary ${isRunning ? 'is-running' : ''}`}
              onClick={onToggleRunning}
            >
              {isRunning ? (
                <>
                  <Pause size={16} fill="currentColor" />
                  <span>Pause</span>
                </>
              ) : (
                <>
                  <Play size={16} fill="currentColor" />
                  <span>Start</span>
                </>
              )}
            </button>

            <button
              type="button"
              className="control-secondary"
              onClick={onSkip}
              title="Skip to next phase"
              aria-label="Skip phase"
            >
              <SkipForward size={15} />
            </button>
          </div>

          {/* Today's Stats Footer */}
          <footer className="card-footer no-drag">
            <div className="stats-summary">
              <Flame size={13} className="stats-icon" />
              <span>
                Today: <strong>{stats.completedPomodoros}</strong>{' '}
                {stats.completedPomodoros === 1 ? 'pomo' : 'pomos'} ·{' '}
                <strong>{stats.focusMinutes}m</strong>
              </span>
            </div>

            <button
              type="button"
              className="icon-btn mute-btn"
              onClick={() => onUpdateSettings({ soundEnabled: !settings.soundEnabled })}
              title={settings.soundEnabled ? 'Mute chimes' : 'Unmute chimes'}
              aria-label={settings.soundEnabled ? 'Mute chimes' : 'Unmute chimes'}
            >
              {settings.soundEnabled ? <Volume2 size={13} /> : <VolumeX size={13} />}
            </button>
          </footer>
        </main>
      )}

      {view === 'tasks' && (
        <TaskPanel
          tasks={tasks}
          activeTaskId={activeTaskId}
          onSelectActive={onSelectActiveTask}
          onAddTask={onAddTask}
          onToggleComplete={onToggleTaskComplete}
          onDeleteTask={onDeleteTask}
          onClearCompleted={onClearCompletedTasks}
        />
      )}

      {view === 'settings' && (
        <SettingsPanel
          settings={settings}
          onUpdateSettings={onUpdateSettings}
          onQuit={onQuit}
        />
      )}
    </div>
  );
};
