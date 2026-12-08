import React, { useEffect, useState } from 'react';
import { ExpandedView, PHASE_META } from './types';
import { formatTime, usePomodoro } from './hooks/usePomodoro';
import { CompactPill } from './components/CompactPill';
import { ExpandedCard } from './components/ExpandedCard';

const COMPACT_SIZE = { width: 232, height: 72 };
const EXPANDED_SIZE = { width: 336, height: 460 };

export const App: React.FC = () => {
  const [isCompact, setIsCompact] = useState(false);
  const [view, setView] = useState<ExpandedView>('timer');

  const pomo = usePomodoro();
  const meta = PHASE_META[pomo.phase];
  const timeText = formatTime(pomo.remainingSeconds);

  // Sync window size with mode
  useEffect(() => {
    const target = isCompact ? COMPACT_SIZE : EXPANDED_SIZE;
    void window.widgetAPI?.setSize(target.width, target.height);
  }, [isCompact]);

  // Sync always-on-top setting with Electron BrowserWindow
  useEffect(() => {
    void window.widgetAPI?.setAlwaysOnTop(pomo.settings.alwaysOnTop);
  }, [pomo.settings.alwaysOnTop]);

  // Sync live state to system tray tooltip & context menu
  useEffect(() => {
    window.widgetAPI?.syncState({
      timeText,
      phaseLabel: meta.label,
      isRunning: pomo.isRunning,
      isCompact,
      alwaysOnTop: pomo.settings.alwaysOnTop,
    });
  }, [timeText, meta.label, pomo.isRunning, isCompact, pomo.settings.alwaysOnTop]);

  // Listen to system tray menu actions
  useEffect(() => {
    const unsubscribe = window.widgetAPI?.onTrayAction((action) => {
      switch (action) {
        case 'toggle-running':
          pomo.toggleRunning();
          break;
        case 'toggle-compact':
          setIsCompact((prev) => !prev);
          break;
        case 'reset':
          pomo.resetTimer();
          break;
        case 'skip':
          pomo.skipPhase();
          break;
        case 'pin-on':
          pomo.updateSettings({ alwaysOnTop: true });
          break;
        case 'pin-off':
          pomo.updateSettings({ alwaysOnTop: false });
          break;
      }
    });
    return () => unsubscribe?.();
  }, [pomo.toggleRunning, pomo.resetTimer, pomo.skipPhase, pomo.updateSettings]);

  const themeVars = {
    '--accent': meta.accent,
    '--accent-soft': meta.accentSoft,
    '--caustic-a': meta.causticA,
    '--caustic-b': meta.causticB,
    '--glass-alpha': String(pomo.settings.opacity),
  } as React.CSSProperties;

  return (
    <div
      className="widget-viewport"
      data-glass={pomo.settings.glassTheme}
      style={themeVars}
    >
      {isCompact ? (
        <CompactPill
          phase={pomo.phase}
          remainingSeconds={pomo.remainingSeconds}
          progress={pomo.progress}
          isRunning={pomo.isRunning}
          onToggleRunning={pomo.toggleRunning}
          onExpand={() => setIsCompact(false)}
        />
      ) : (
        <ExpandedCard
          view={view}
          onChangeView={setView}
          phase={pomo.phase}
          remainingSeconds={pomo.remainingSeconds}
          progress={pomo.progress}
          isRunning={pomo.isRunning}
          completedInCycle={pomo.completedInCycle}
          settings={pomo.settings}
          tasks={pomo.tasks}
          activeTask={pomo.activeTask}
          activeTaskId={pomo.activeTaskId}
          stats={pomo.stats}
          onToggleRunning={pomo.toggleRunning}
          onReset={pomo.resetTimer}
          onSkip={pomo.skipPhase}
          onSelectPhase={pomo.selectPhase}
          onUpdateSettings={pomo.updateSettings}
          onSelectActiveTask={pomo.setActiveTaskId}
          onAddTask={pomo.addTask}
          onToggleTaskComplete={pomo.toggleTaskComplete}
          onDeleteTask={pomo.deleteTask}
          onClearCompletedTasks={pomo.clearCompletedTasks}
          onSwitchCompact={() => setIsCompact(true)}
          onHideToTray={() => void window.widgetAPI?.hide()}
          onQuit={() => void window.widgetAPI?.quit()}
        />
      )}
    </div>
  );
};
