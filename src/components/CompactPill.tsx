import React from 'react';
import { Maximize2, Pause, Play } from 'lucide-react';
import { PHASE_META, Phase } from '../types';
import { formatTime } from '../hooks/usePomodoro';

interface CompactPillProps {
  phase: Phase;
  remainingSeconds: number;
  progress: number;
  isRunning: boolean;
  onToggleRunning: () => void;
  onExpand: () => void;
}

export const CompactPill: React.FC<CompactPillProps> = ({
  phase,
  remainingSeconds,
  progress,
  isRunning,
  onToggleRunning,
  onExpand,
}) => {
  const meta = PHASE_META[phase];
  const radius = 10;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - progress);

  return (
    <div className="pill-shell liquid-glass drag-region" data-running={isRunning}>
      <div className="glass-caustic pill-caustic" aria-hidden="true" />
      <div className="glass-sheen pill-sheen" aria-hidden="true" />
      <div className="pill-left">
        <div className="pill-ring-wrap" aria-hidden="true">
          <svg width="26" height="26" viewBox="0 0 26 26">
            <circle
              cx="13"
              cy="13"
              r={radius}
              className="ring-track"
              strokeWidth="2.5"
              fill="none"
            />
            <circle
              cx="13"
              cy="13"
              r={radius}
              className="ring-progress"
              strokeWidth="2.5"
              fill="none"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              strokeLinecap="round"
              transform="rotate(-90 13 13)"
            />
          </svg>
          <span className={`pill-dot ${isRunning ? 'is-pulsing' : ''}`} />
        </div>

        <div className="pill-time-group">
          <span className="pill-time">{formatTime(remainingSeconds)}</span>
          <span className="pill-phase">{meta.shortLabel}</span>
        </div>
      </div>

      <div className="pill-actions no-drag">
        <button
          type="button"
          className="pill-play-btn"
          onClick={onToggleRunning}
          title={isRunning ? 'Pause' : 'Start'}
          aria-label={isRunning ? 'Pause timer' : 'Start timer'}
        >
          {isRunning ? <Pause size={13} fill="currentColor" /> : <Play size={13} fill="currentColor" />}
        </button>

        <button
          type="button"
          className="icon-btn"
          onClick={onExpand}
          title="Expand widget"
          aria-label="Expand widget"
        >
          <Maximize2 size={13} />
        </button>
      </div>
    </div>
  );
};
