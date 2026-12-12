const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  getWindowState: () => ipcRenderer.invoke('get-window-state'),
  toggleWidgetMode: (enabled) => ipcRenderer.send('toggle-widget-mode', enabled),
  setAlwaysOnTop: (enabled) => ipcRenderer.send('set-always-on-top', enabled),
  minimizeWindow: () => ipcRenderer.send('window-minimize'),
  closeWindow: () => ipcRenderer.send('window-close'),
  onWindowStateUpdated: (callback) => {
    const handler = (_event, state) => callback(state);
    ipcRenderer.on('window-state-updated', handler);
    return () => ipcRenderer.removeListener('window-state-updated', handler);
  },
});
