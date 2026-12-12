import { useState } from 'react';
import { Check, Copy, FolderTree, Terminal, X } from 'lucide-react';

interface ElectronPackageModalProps {
  open: boolean;
  onClose: () => void;
}

const FOLDER_STRUCTURE = `meridian-clock/
├── package.json          # Electron scripts & electron-builder targets (.exe / .dmg / .AppImage)
├── main.js               # Frameless transparent BrowserWindow, Always-on-Top & Tray IPC
├── preload.js            # Secure contextBridge API for renderer <-> main communication
├── index.html            # Semantic HTML5 layout (Orbital Clock, Pomodoro, World Clocks)
├── styles.css            # Glassmorphism, drag regions, and time-of-day breathing gradients
└── renderer.js           # 60fps orbital ring math, audio chime, and localStorage persistence`;

const TERMINAL_COMMANDS = `# 1. Navigate into the Electron desktop folder
cd electron-app

# 2. Install Electron and electron-builder
npm install

# 3. Launch the desktop app locally in development
npm start

# 4. Build standalone Windows installer (.exe) and portable executable
npm run dist:win

# 5. Build macOS (.dmg) or Linux (.AppImage / .deb)
npm run dist:mac
npm run dist:linux`;

const ELECTRON_SNIPPETS: Record<string, string> = {
  'package.json': `{
  "name": "meridian-clock",
  "version": "1.0.0",
  "description": "Minimalist orbital desktop clock, ambient Pomodoro timer, and glassmorphic widget.",
  "main": "main.js",
  "scripts": {
    "start": "electron .",
    "pack": "electron-builder --dir",
    "dist": "electron-builder",
    "dist:win": "electron-builder --win",
    "dist:mac": "electron-builder --mac",
    "dist:linux": "electron-builder --linux"
  },
  "devDependencies": {
    "electron": "^35.0.0",
    "electron-builder": "^25.1.8"
  },
  "build": {
    "appId": "com.meridian.desktopclock",
    "productName": "Meridian Clock",
    "directories": { "output": "dist-electron" },
    "files": ["main.js", "preload.js", "index.html", "styles.css", "renderer.js"],
    "win": {
      "target": [
        { "target": "nsis", "arch": ["x64", "arm64"] },
        { "target": "portable", "arch": ["x64"] }
      ],
      "artifactName": "\${productName}-Setup-\${version}.\${ext}"
    },
    "nsis": {
      "oneClick": false,
      "allowToChangeInstallationDirectory": true,
      "createDesktopShortcut": true
    },
    "mac": {
      "category": "public.app-category.productivity",
      "target": [{ "target": "dmg", "arch": ["universal"] }]
    },
    "linux": {
      "category": "Utility",
      "target": ["AppImage", "deb"]
    }
  }
}`,
  'main.js': `const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');

let mainWindow = null;
const STANDARD_SIZE = { width: 960, height: 680, minWidth: 760, minHeight: 560 };
const WIDGET_SIZE = { width: 420, height: 500, minWidth: 340, minHeight: 420 };

function createWindow() {
  mainWindow = new BrowserWindow({
    width: STANDARD_SIZE.width,
    height: STANDARD_SIZE.height,
    frame: false,
    transparent: true,
    backgroundColor: '#00000000',
    vibrancy: 'under-window',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });
  mainWindow.loadFile(path.join(__dirname, 'index.html'));
}

ipcMain.on('toggle-widget-mode', (_event, enabled) => {
  if (!mainWindow) return;
  if (enabled) {
    mainWindow.setAlwaysOnTop(true, 'floating');
    mainWindow.setMinimumSize(WIDGET_SIZE.minWidth, WIDGET_SIZE.minHeight);
    mainWindow.setSize(WIDGET_SIZE.width, WIDGET_SIZE.height, true);
  } else {
    mainWindow.setAlwaysOnTop(false);
    mainWindow.setMinimumSize(STANDARD_SIZE.minWidth, STANDARD_SIZE.minHeight);
    mainWindow.setSize(STANDARD_SIZE.width, STANDARD_SIZE.height, true);
  }
});

ipcMain.on('set-always-on-top', (_event, enabled) => {
  mainWindow?.setAlwaysOnTop(Boolean(enabled), enabled ? 'floating' : 'normal');
});
ipcMain.on('window-minimize', () => mainWindow?.minimize());
ipcMain.on('window-close', () => mainWindow?.close());

app.whenReady().then(createWindow);
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});`,
  'preload.js': `const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  getWindowState: () => ipcRenderer.invoke('get-window-state'),
  toggleWidgetMode: (enabled) => ipcRenderer.send('toggle-widget-mode', enabled),
  setAlwaysOnTop: (enabled) => ipcRenderer.send('set-always-on-top', enabled),
  minimizeWindow: () => ipcRenderer.send('window-minimize'),
  closeWindow: () => ipcRenderer.send('window-close'),
});`,
  'Terminal Commands': TERMINAL_COMMANDS,
};

export function ElectronPackageModal({ open, onClose }: ElectronPackageModalProps) {
  const tabs = Object.keys(ELECTRON_SNIPPETS);
  const [activeTab, setActiveTab] = useState<string>(tabs[0]);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  if (!open) return null;

  const handleCopy = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // Clipboard API fallback ignored
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Electron Desktop Package Source & Commands"
    >
      <div className="w-full max-w-3xl max-h-[88vh] flex flex-col rounded-2xl bg-[#0E131F] border border-white/15 text-slate-100 overflow-hidden shadow-2xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
          <div>
            <h2 className="font-display text-lg font-medium text-slate-50">
              Electron Desktop Kit
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              All source files are saved in <span className="font-mono-tabular text-slate-300">electron-app/</span> ready for electron-builder.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {/* Folder Structure */}
          <div>
            <div className="flex items-center gap-2 text-xs font-medium text-slate-300 mb-2">
              <FolderTree className="w-3.5 h-3.5 text-slate-400" />
              Project Folder Structure
            </div>
            <pre className="p-4 rounded-xl bg-black/40 border border-white/10 font-mono-tabular text-xs text-slate-300 overflow-x-auto leading-relaxed">
              {FOLDER_STRUCTURE}
            </pre>
          </div>

          {/* Code & Command Tabs */}
          <div>
            <div className="flex items-center justify-between gap-3 mb-2">
              <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-white/[0.04] border border-white/10">
                {tabs.map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setActiveTab(tab)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      activeTab === tab
                        ? 'bg-white/14 text-slate-50'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => handleCopy(ELECTRON_SNIPPETS[activeTab], activeTab)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/12 text-xs font-medium text-slate-200 hover:bg-white/10 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {copiedKey === activeTab ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    Copy
                  </>
                )}
              </button>
            </div>

            <pre className="p-4 rounded-xl bg-black/45 border border-white/10 font-mono-tabular text-xs text-slate-200 overflow-x-auto max-h-72 leading-relaxed">
              {ELECTRON_SNIPPETS[activeTab]}
            </pre>
          </div>

          <div className="flex items-center gap-2.5 text-xs text-slate-400 pt-1">
            <Terminal className="w-4 h-4 shrink-0 text-slate-400" />
            <span>
              Complete HTML5, CSS3, and renderer.js files are included in <span className="font-mono-tabular text-slate-300">/electron-app</span> and built for Windows NSIS, macOS DMG, and Linux AppImage.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
