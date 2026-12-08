import {
  app,
  BrowserWindow,
  ipcMain,
  Menu,
  nativeImage,
  Notification,
  screen,
  Tray,
} from 'electron';
import path from 'node:path';

interface SyncedTrayState {
  timeText: string;
  phaseLabel: string;
  isRunning: boolean;
  isCompact: boolean;
  alwaysOnTop: boolean;
}

const APP_ID = 'com.pomodoro.widget';
const INITIAL_WIDTH = 336;
const INITIAL_HEIGHT = 444;

let mainWindow: BrowserWindow | null = null;
let tray: Tray | null = null;
let isQuitting = false;

let trayState: SyncedTrayState = {
  timeText: '25:00',
  phaseLabel: 'Focus',
  isRunning: false,
  isCompact: false,
  alwaysOnTop: true,
};

function getAssetPath(filename: string): string {
  if (app.isPackaged) {
    return path.join(process.resourcesPath, filename);
  }
  return path.join(__dirname, '..', 'build', filename);
}

function sendTrayAction(action: string): void {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('widget:tray-action', action);
  }
}

function showWidget(): void {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  if (!mainWindow.isVisible()) {
    mainWindow.show();
  }
  mainWindow.focus();
  updateTrayMenu();
}

function toggleWidgetVisibility(): void {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  if (mainWindow.isVisible()) {
    mainWindow.hide();
  } else {
    mainWindow.show();
    mainWindow.focus();
  }
  updateTrayMenu();
}

function updateTrayMenu(): void {
  if (!tray) return;

  const isVisible = Boolean(mainWindow && !mainWindow.isDestroyed() && mainWindow.isVisible());
  const statusSuffix = trayState.isRunning ? 'Running' : 'Paused';
  tray.setToolTip(`Pomo Widget — ${trayState.phaseLabel} ${trayState.timeText} (${statusSuffix})`);

  const contextMenu = Menu.buildFromTemplate([
    {
      label: `${trayState.phaseLabel}  ·  ${trayState.timeText}`,
      enabled: false,
    },
    { type: 'separator' },
    {
      label: isVisible ? 'Hide Widget' : 'Show Widget',
      click: () => toggleWidgetVisibility(),
    },
    {
      label: trayState.isRunning ? 'Pause Timer' : 'Start Timer',
      click: () => sendTrayAction('toggle-running'),
    },
    {
      label: 'Reset Timer',
      click: () => sendTrayAction('reset'),
    },
    {
      label: 'Skip Phase',
      click: () => sendTrayAction('skip'),
    },
    { type: 'separator' },
    {
      label: trayState.isCompact ? 'Switch to Expanded Card' : 'Switch to Compact Pill',
      click: () => {
        showWidget();
        sendTrayAction('toggle-compact');
      },
    },
    {
      label: 'Always on Top',
      type: 'checkbox',
      checked: trayState.alwaysOnTop,
      click: (item) => {
        trayState.alwaysOnTop = item.checked;
        if (mainWindow && !mainWindow.isDestroyed()) {
          mainWindow.setAlwaysOnTop(item.checked, 'floating');
        }
        sendTrayAction(item.checked ? 'pin-on' : 'pin-off');
        updateTrayMenu();
      },
    },
    { type: 'separator' },
    {
      label: 'Quit Pomo Widget',
      click: () => {
        isQuitting = true;
        app.quit();
      },
    },
  ]);

  tray.setContextMenu(contextMenu);
}

function createTray(): void {
  const iconPath = getAssetPath('tray-icon.png');
  const icon = nativeImage.createFromPath(iconPath);
  tray = new Tray(icon.isEmpty() ? nativeImage.createEmpty() : icon);

  tray.on('click', () => {
    toggleWidgetVisibility();
  });

  tray.on('double-click', () => {
    showWidget();
  });

  updateTrayMenu();
}

function createWindow(): void {
  const primaryDisplay = screen.getPrimaryDisplay();
  const { x: waX, y: waY, width: waW } = primaryDisplay.workArea;

  const startX = Math.max(waX + 16, waX + waW - INITIAL_WIDTH - 24);
  const startY = waY + 24;

  mainWindow = new BrowserWindow({
    width: INITIAL_WIDTH,
    height: INITIAL_HEIGHT,
    x: startX,
    y: startY,
    frame: false,
    transparent: true,
    hasShadow: false,
    resizable: false,
    maximizable: false,
    minimizable: false,
    fullscreenable: false,
    skipTaskbar: true,
    alwaysOnTop: true,
    backgroundColor: '#00000000',
    icon: getAssetPath('icon.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      backgroundThrottling: false,
    },
  });

  mainWindow.setAlwaysOnTop(true, 'floating');

  const devUrl = process.env.VITE_DEV_SERVER_URL;
  if (devUrl) {
    mainWindow.loadURL(devUrl);
  } else {
    mainWindow.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  }

  mainWindow.on('close', (event) => {
    if (!isQuitting) {
      event.preventDefault();
      mainWindow?.hide();
      updateTrayMenu();
    }
  });

  mainWindow.on('show', () => updateTrayMenu());
  mainWindow.on('hide', () => updateTrayMenu());

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

function resizeWindowAnchored(targetWidth: number, targetHeight: number): void {
  if (!mainWindow || mainWindow.isDestroyed()) return;

  const width = Math.max(160, Math.round(targetWidth));
  const height = Math.max(56, Math.round(targetHeight));
  const current = mainWindow.getBounds();
  const display = screen.getDisplayMatching(current);
  const wa = display.workArea;

  // Keep right edge anchored if widget is on the right half of the display
  const centerX = current.x + current.width / 2;
  const onRightHalf = centerX > wa.x + wa.width / 2;

  let nextX = onRightHalf ? current.x + (current.width - width) : current.x;
  let nextY = current.y;

  // Clamp neatly inside the display work area
  if (nextX + width > wa.x + wa.width) {
    nextX = wa.x + wa.width - width;
  }
  if (nextX < wa.x) {
    nextX = wa.x;
  }
  if (nextY + height > wa.y + wa.height) {
    nextY = wa.y + wa.height - height;
  }
  if (nextY < wa.y) {
    nextY = wa.y;
  }

  mainWindow.setResizable(true);
  mainWindow.setBounds(
    {
      x: Math.round(nextX),
      y: Math.round(nextY),
      width,
      height,
    },
    false
  );
  mainWindow.setResizable(false);
}

function registerIpcHandlers(): void {
  ipcMain.handle('widget:set-size', (_event, width: number, height: number) => {
    resizeWindowAnchored(width, height);
  });

  ipcMain.handle('widget:set-always-on-top', (_event, flag: boolean) => {
    trayState.alwaysOnTop = Boolean(flag);
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.setAlwaysOnTop(Boolean(flag), 'floating');
    }
    updateTrayMenu();
  });

  ipcMain.handle('widget:hide', () => {
    mainWindow?.hide();
    updateTrayMenu();
  });

  ipcMain.handle('widget:quit', () => {
    isQuitting = true;
    app.quit();
  });

  ipcMain.handle('widget:notify', (_event, payload: { title: string; body: string }) => {
    if (!Notification.isSupported()) return;
    const notif = new Notification({
      title: payload.title,
      body: payload.body,
      icon: getAssetPath('icon.png'),
      silent: true,
    });
    notif.on('click', () => {
      showWidget();
    });
    notif.show();
  });

  ipcMain.on('widget:sync-state', (_event, nextState: SyncedTrayState) => {
    trayState = { ...trayState, ...nextState };
    updateTrayMenu();
  });
}

const gotSingleInstanceLock = app.requestSingleInstanceLock();

if (!gotSingleInstanceLock) {
  app.quit();
} else {
  app.setAppUserModelId(APP_ID);

  app.on('second-instance', () => {
    showWidget();
  });

  app.whenReady().then(() => {
    registerIpcHandlers();
    createWindow();
    createTray();
  });

  app.on('before-quit', () => {
    isQuitting = true;
  });

  app.on('window-all-closed', () => {
    // Keep alive in system tray on Windows until user chooses Quit
  });
}
