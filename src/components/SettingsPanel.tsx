import React from 'react';
import { Bell, Power, Volume2, VolumeX } from 'lucide-react';
import { PomodoroSettings } from '../types';
import { playChime } from '../utils/audio';

interface SettingsPanelProps {
  settings: PomodoroSettings;
  onUpdateSettings: (patch: Partial<PomodoroSettings>) => void;
  onQuit: () => void;
}

function clampInt(raw: string, min: number, max: number, fallback: number): number {
  const parsed = Number.parseInt(raw, 10);
  if (Number.isNaN(parsed)) return fallback;
  return Math.max(min, Math.min(max, parsed));
}

export const SettingsPanel: React.FC<SettingsPanelProps> = ({
  settings,
  onUpdateSettings,
  onQuit,
}) => {
  return (
    <div className="panel-body settings-scroll no-drag">
      <div className="settings-section">
        <div className="settings-label-row">
          <span className="settings-section-title">Durations (min)</span>
        </div>
        <div className="duration-grid">
          <label className="duration-field">
            <span>Focus</span>
            <input
              type="number"
              min={1}
              max={120}
              value={settings.focusMinutes}
              onChange={(e) =>
                onUpdateSettings({
                  focusMinutes: clampInt(e.target.value, 1, 120, settings.focusMinutes),
                })
              }
            />
          </label>
          <label className="duration-field">
            <span>Short</span>
            <input
              type="number"
              min={1}
              max={60}
              value={settings.shortBreakMinutes}
              onChange={(e) =>
                onUpdateSettings({
                  shortBreakMinutes: clampInt(e.target.value, 1, 60, settings.shortBreakMinutes),
                })
              }
            />
          </label>
          <label className="duration-field">
            <span>Long</span>
            <input
              type="number"
              min={1}
              max={90}
              value={settings.longBreakMinutes}
              onChange={(e) =>
                onUpdateSettings({
                  longBreakMinutes: clampInt(e.target.value, 1, 90, settings.longBreakMinutes),
                })
              }
            />
          </label>
        </div>

        <div className="setting-row compact-row">
          <span className="setting-name">Long break every</span>
          <div className="stepper">
            <button
              type="button"
              onClick={() =>
                onUpdateSettings({
                  longBreakInterval: Math.max(2, settings.longBreakInterval - 1),
                })
              }
              aria-label="Decrease interval"
            >
              -
            </button>
            <span>{settings.longBreakInterval} sessions</span>
            <button
              type="button"
              onClick={() =>
                onUpdateSettings({
                  longBreakInterval: Math.min(8, settings.longBreakInterval + 1),
                })
              }
              aria-label="Increase interval"
            >
              +
            </button>
          </div>
        </div>
      </div>

      <div className="settings-section">
        <span className="settings-section-title">Automation</span>
        <label className="setting-row toggle-row">
          <span className="setting-name">Auto-start breaks</span>
          <input
            type="checkbox"
            className="toggle-input"
            checked={settings.autoStartBreaks}
            onChange={(e) => onUpdateSettings({ autoStartBreaks: e.target.checked })}
          />
        </label>
        <label className="setting-row toggle-row">
          <span className="setting-name">Auto-start focus</span>
          <input
            type="checkbox"
            className="toggle-input"
            checked={settings.autoStartFocus}
            onChange={(e) => onUpdateSettings({ autoStartFocus: e.target.checked })}
          />
        </label>
      </div>

      <div className="settings-section">
        <div className="settings-label-row">
          <span className="settings-section-title">Sound & Alerts</span>
          <button
            type="button"
            className="chip-btn"
            onClick={() => playChime('focusComplete', settings.volume)}
            disabled={!settings.soundEnabled || settings.volume <= 0}
          >
            <Bell size={11} />
            Test
          </button>
        </div>

        <label className="setting-row toggle-row">
          <span className="setting-name">Chime on completion</span>
          <input
            type="checkbox"
            className="toggle-input"
            checked={settings.soundEnabled}
            onChange={(e) => onUpdateSettings({ soundEnabled: e.target.checked })}
          />
        </label>

        <div className="slider-row">
          <span className="slider-icon">
            {settings.soundEnabled && settings.volume > 0 ? (
              <Volume2 size={14} />
            ) : (
              <VolumeX size={14} />
            )}
          </span>
          <input
            type="range"
            min={0}
            max={100}
            value={Math.round(settings.volume * 100)}
            disabled={!settings.soundEnabled}
            onChange={(e) =>
              onUpdateSettings({ volume: Number(e.target.value) / 100 })
            }
          />
          <span className="slider-val">{Math.round(settings.volume * 100)}%</span>
        </div>
      </div>

      <div className="settings-section">
        <span className="settings-section-title">Liquid Glass</span>

        <div className="setting-row">
          <span className="setting-name">Glass tint</span>
          <div className="glass-theme-switch" role="group" aria-label="Glass tint">
            <button
              type="button"
              className={settings.glassTheme === 'dark' ? 'is-selected' : ''}
              onClick={() => onUpdateSettings({ glassTheme: 'dark' })}
            >
              Dark
            </button>
            <button
              type="button"
              className={settings.glassTheme === 'light' ? 'is-selected' : ''}
              onClick={() => onUpdateSettings({ glassTheme: 'light' })}
            >
              Clear Light
            </button>
          </div>
        </div>

        <div className="slider-row">
          <span className="setting-name">Frost</span>
          <input
            type="range"
            min={30}
            max={92}
            value={Math.round(settings.opacity * 100)}
            onChange={(e) =>
              onUpdateSettings({ opacity: Number(e.target.value) / 100 })
            }
          />
          <span className="slider-val">{Math.round(settings.opacity * 100)}%</span>
        </div>

        <label className="setting-row toggle-row">
          <span className="setting-name">Always on top</span>
          <input
            type="checkbox"
            className="toggle-input"
            checked={settings.alwaysOnTop}
            onChange={(e) => onUpdateSettings({ alwaysOnTop: e.target.checked })}
          />
        </label>
      </div>

      <button type="button" className="quit-btn" onClick={onQuit}>
        <Power size={13} />
        Quit Pomo Widget
      </button>
    </div>
  );
};
