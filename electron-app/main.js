const { app, BrowserWindow, ipcMain, Menu, Tray, nativeImage } = require('electron');
const path = require('path');

let mainWindow = null;
let tray = null;

const STANDARD_SIZE = { width: 960, height: 680, minWidth: 760, minHeight: 560 };
const WIDGET_SIZE = { width: 420, height: 500, minWidth: 340, minHeight: 420 };

let appState = {
  widgetMode: false,
  alwaysOnTop: false,
};

function createWindow() {
  mainWindow = new BrowserWindow({
    width: STANDARD_SIZE.width,
    height: STANDARD_SIZE.height,
    minWidth: STANDARD_SIZE.minWidth,
    minHeight: STANDARD_SIZE.minHeight,
    frame: false,
    transparent: true,
    backgroundColor: '#00000000',
    hasShadow: true,
    resizable: true,
    vibrancy: 'under-window', // macOS glassmorphism vibrancy
    visualEffectState: 'active',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  mainWindow.loadFile(path.join(__dirname, 'index.html'));

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

function applyWidgetMode(enabled) {
  if (!mainWindow) return;
  appState.widgetMode = Boolean(enabled);

  if (appState.widgetMode) {
    appState.alwaysOnTop = true;
    mainWindow.setAlwaysOnTop(true, 'floating');
    mainWindow.setMinimumSize(WIDGET_SIZE.minWidth, WIDGET_SIZE.minHeight);
    mainWindow.setSize(WIDGET_SIZE.width, WIDGET_SIZE.height, true);
    mainWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  } else {
    appState.alwaysOnTop = false;
    mainWindow.setAlwaysOnTop(false);
    mainWindow.setVisibleOnAllWorkspaces(false);
    mainWindow.setMinimumSize(STANDARD_SIZE.minWidth, STANDARD_SIZE.minHeight);
    mainWindow.setSize(STANDARD_SIZE.width, STANDARD_SIZE.height, true);
  }

  mainWindow.webContents.send('window-state-updated', { ...appState });
}

function applyAlwaysOnTop(enabled) {
  if (!mainWindow) return;
  appState.alwaysOnTop = Boolean(enabled);
  mainWindow.setAlwaysOnTop(appState.alwaysOnTop, appState.alwaysOnTop ? 'floating' : 'normal');
  mainWindow.webContents.send('window-state-updated', { ...appState });
}

function createTray() {
  const icon = nativeImage.createEmpty();
  tray = new Tray(icon);
  tray.setToolTip('Meridian Clock');

  const contextMenu = Menu.buildFromTemplate([
    {
      label: 'Show Meridian',
      click: () => {
        if (mainWindow) {
          mainWindow.show();
          mainWindow.focus();
        }
      },
    },
    {
      label: 'Toggle Widget Mode',
      type: 'checkbox',
      checked: appState.widgetMode,
      click: (item) => applyWidgetMode(item.checked),
    },
    {
      label: 'Always on Top',
      type: 'checkbox',
      checked: appState.alwaysOnTop,
      click: (item) => applyAlwaysOnTop(item.checked),
    },
    { type: 'separator' },
    { label: 'Quit', role: 'quit' },
  ]);

  tray.setContextMenu(contextMenu);
}

ipcMain.handle('get-window-state', () => ({ ...appState }));

ipcMain.on('toggle-widget-mode', (_event, enabled) => {
  applyWidgetMode(enabled);
});

ipcMain.on('set-always-on-top', (_event, enabled) => {
  applyAlwaysOnTop(enabled);
});

ipcMain.on('window-minimize', () => {
  if (mainWindow) mainWindow.minimize();
});

ipcMain.on('window-close', () => {
  if (mainWindow) mainWindow.close();
});

app.whenReady().then(() => {
  createWindow();
  if (process.platform === 'darwin' || process.platform === 'win32') {
    try {
      createTray();
    } catch {
      // Tray icon fallback when no PNG asset is bundled yet
    }
  }

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
