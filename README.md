# Pomo Widget

Pomo Widget is a floating desktop Pomodoro timer for Windows with an Apple Liquid Glass interface.

## Overview

This application runs as a frameless desktop widget built with Electron, React, Vite, and TypeScript. It stays out of the Windows taskbar and operates from the system tray. Use the widget to manage focus sessions, breaks, and daily tasks directly on your desktop.

## Features

- **Two display modes**: Switch between a compact pill and an expanded card.
- **Liquid Glass appearance**: Choose between **Dark** and **Clear Light** glass tints, and adjust the **Frost** opacity slider from 30% to 92%.
- **Customizable Pomodoro cycle**: Set durations for Focus (default 25 min), Short Break (default 5 min), Long Break (default 15 min), and Long Break interval (default 4 sessions).
- **Drift-free timer engine**: Track remaining time from system timestamps so background throttling does not affect accuracy.
- **Task list and daily statistics**: Add tasks, select one active focus task, mark completed tasks, and record daily completed sessions and focus minutes locally.
- **Audio chimes and Windows notifications**: Play a synthesized chime and show a Windows desktop notification when a phase ends.
- **System tray control**: Hide or show the widget with a click, or use the right-click menu to start, pause, reset, skip, switch modes, or toggle Always on Top.

## Install the Ready-to-Use Application (Windows)

1. Open the [release/Pomo Widget Setup 1.0.0.exe](release/Pomo%20Widget%20Setup%201.0.0.exe) file in this repository.
2. Select **Download raw file** to save the installer to your computer.
3. Double-click `Pomo Widget Setup 1.0.0.exe`.
4. Follow the installer prompts to choose an install directory and create Start Menu and Desktop shortcuts.
5. Open **Pomo Widget** from the Start Menu or Desktop shortcut.

## Operation

### Move and Resize the Widget

- Drag the header bar of the expanded card or any open area of the compact pill to move the widget.
- Select the **Minimize** icon to switch to the compact pill.
- Select the **Expand** icon on the compact pill to open the expanded card.
- Select the **Pin** icon to keep the widget above other windows.
- Select the **Hide** (`-`) icon to hide the widget to the system tray.

### Control the Timer

1. Select a phase tab (**Focus**, **Short**, or **Long**).
2. Select **Start** to begin the countdown.
3. Select **Pause** to stop the countdown without losing remaining time.
4. Select **Reset** to restore the full duration of the current phase.
5. Select **Skip** to move to the next phase immediately.

### Manage Tasks

1. Select the **Tasks** icon in the header bar.
2. Enter a task name in the input field and select `+`.
3. Select a task title to set it as the active focus task.
4. Select the checkbox next to a task to mark it as complete.
5. Select **Clear completed** to remove finished tasks.

### Adjust Settings

1. Select the **Settings** icon in the header bar.
2. Set durations and auto-start options for breaks and focus sessions.
3. Adjust chime volume or select **Test** to preview the completion sound.
4. Select **Dark** or **Clear Light** under **Liquid Glass**, and move the **Frost** slider to change translucency.

## Build from Source

### Requirements

- Node.js 18 or newer
- npm

### Run in Development Mode

1. Clone the repository:
   ```powershell
   git clone https://github.com/notwebe/pomodoro-app.git
   cd pomodoro-app
   ```
2. Install dependencies:
   ```powershell
   npm install
   ```
3. Start the development server and Electron window:
   ```powershell
   npm run dev
   ```

### Build the Windows Installer

Run the build script to compile TypeScript, bundle the React interface, and package the NSIS installer:

```powershell
npm run build:win
```

The output installer appears at `release/Pomo Widget Setup 1.0.0.exe`.

## Project Structure

```text
pomodoro-app/
├── build/                 # Generated PNG and ICO icons
├── electron/              # Electron main process, tray menu, and IPC preload
├── release/               # Ready-to-use Windows NSIS installer (.exe)
├── scripts/               # Icon generator script
├── src/
│   ├── components/        # CompactPill, ExpandedCard, TaskPanel, SettingsPanel
│   ├── hooks/             # Drift-free Pomodoro state and persistence hook
│   ├── styles/            # Apple Liquid Glass CSS theme system
│   └── utils/             # Web Audio synthesized chime generator
└── package.json           # Scripts and electron-builder configuration
```
