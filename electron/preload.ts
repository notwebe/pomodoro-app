import { contextBridge, ipcRenderer } from 'electron';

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

const widgetAPI = {
  setSize: (width: number, height: number): Promise<void> =>
    ipcRenderer.invoke('widget:set-size', width, height),

  setAlwaysOnTop: (flag: boolean): Promise<void> =>
    ipcRenderer.invoke('widget:set-always-on-top', flag),

  hide: (): Promise<void> => ipcRenderer.invoke('widget:hide'),

  quit: (): Promise<void> => ipcRenderer.invoke('widget:quit'),

  notify: (title: string, body: string): Promise<void> =>
    ipcRenderer.invoke('widget:notify', { title, body }),

  syncState: (state: SyncedTrayState): void => {
    ipcRenderer.send('widget:sync-state', state);
  },

  onTrayAction: (callback: (action: TrayAction) => void): (() => void) => {
    const listener = (_event: Electron.IpcRendererEvent, action: TrayAction) => {
      callback(action);
    };
    ipcRenderer.on('widget:tray-action', listener);
    return () => {
      ipcRenderer.removeListener('widget:tray-action', listener);
    };
  },
};

contextBridge.exposeInMainWorld('widgetAPI', widgetAPI);
