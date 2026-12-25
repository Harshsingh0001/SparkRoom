const { app, BrowserWindow, ipcMain, Notification, Tray, Menu, nativeImage, dialog } = require('electron');
const fs = require('node:fs');
const path = require('node:path');

const isDev = !app.isPackaged && process.env.NODE_ENV !== 'production';
let mainWindow = null;
let tray = null;
let isQuitting = false;

const gotTheLock = app.requestSingleInstanceLock();
if (!gotTheLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.show();
      mainWindow.focus();
    }
  });
}

// Register pulselink:// custom protocol for invite links
if (process.defaultApp) {
  if (process.argv.length >= 2) {
    app.setAsDefaultProtocolClient('pulselink', process.execPath, [path.resolve(process.argv[1])]);
  }
} else {
  app.setAsDefaultProtocolClient('pulselink');
}

function createTrayIcon() {
  // 16x16 violet badge PNG base64 for system tray
  const base64 =
    'iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAAWUlEQVR42mP8z8Dwn4EIwEisQTAaBaNRAAT/GcDgP4j/n0HwPz0M+A/i/6ebAf///483AxgYGBiI8cNoFIxGQbQw4D8DEQbgNwD/GahgAJlGcQ+MZgIAjJg4E27S55sAAAAASUVORK5CYII=';
  return nativeImage.createFromDataURL(`data:image/png;base64,${base64}`);
}

function createTray() {
  tray = new Tray(createTrayIcon());
  const contextMenu = Menu.buildFromTemplate([
    {
      label: 'Open SparkRoom',
      click: () => {
        if (mainWindow) {
          mainWindow.show();
          mainWindow.focus();
        }
      },
    },
    { type: 'separator' },
    {
      label: 'Quit SparkRoom',
      click: () => {
        isQuitting = true;
        app.quit();
      },
    },
  ]);
  tray.setToolTip('SparkRoom Desktop');
  tray.setContextMenu(contextMenu);
  tray.on('double-click', () => {
    if (mainWindow) {
      mainWindow.show();
      mainWindow.focus();
    }
  });
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1260,
    height: 800,
    minWidth: 940,
    minHeight: 620,
    title: 'SparkRoom Desktop',
    backgroundColor: '#09090d',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  mainWindow.setMenuBarVisibility(false);

  const devUrl = 'http://localhost:5180';
  if (isDev && process.env.ELECTRON_LOAD_DIST !== 'true') {
    mainWindow.loadURL(devUrl).catch(() => {
      mainWindow.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
    });
  } else {
    mainWindow.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  }

  // Minimize to System Tray instead of closing completely
  mainWindow.on('close', (event) => {
    if (!isQuitting) {
      event.preventDefault();
      mainWindow.hide();
    }
  });
}

ipcMain.on('desktop:notify', (_event, { title, body }) => {
  if (Notification.isSupported()) {
    const n = new Notification({ title, body });
    n.on('click', () => {
      if (mainWindow) {
        mainWindow.show();
        if (mainWindow.isMinimized()) mainWindow.restore();
        mainWindow.focus();
      }
    });
    n.show();
  }
});

ipcMain.on('desktop:unread', (_event, count) => {
  const n = Number(count || 0);
  if (tray) {
    tray.setToolTip(n > 0 ? `SparkRoom Desktop (${n} unread)` : 'SparkRoom Desktop');
  }
  if (mainWindow) {
    mainWindow.setTitle(n > 0 ? `(${n}) SparkRoom Desktop` : 'SparkRoom Desktop');
  }
});

const IMG_EXTS = new Set(['.png', '.jpg', '.jpeg', '.gif', '.webp']);

function scanImagesInDir(dirPath) {
  const target = dirPath && fs.existsSync(dirPath) ? dirPath : app.getPath('pictures');
  if (!fs.existsSync(target)) return { folderPath: target, images: [] };
  const entries = fs.readdirSync(target, { withFileTypes: true });
  const images = [];
  for (const ent of entries) {
    if (!ent.isFile()) continue;
    const ext = path.extname(ent.name).toLowerCase();
    if (!IMG_EXTS.has(ext)) continue;
    const fullPath = path.join(target, ent.name);
    try {
      const stat = fs.statSync(fullPath);
      if (stat.size > 15 * 1024 * 1024) continue;
      const buf = fs.readFileSync(fullPath);
      const mime = ext === '.png' ? 'image/png' : ext === '.gif' ? 'image/gif' : ext === '.webp' ? 'image/webp' : 'image/jpeg';
      images.push({ name: ent.name, path: fullPath, mime, dataUrl: `data:${mime};base64,${buf.toString('base64')}` });
      if (images.length >= 48) break;
    } catch {}
  }
  return { folderPath: target, images };
}

ipcMain.handle('desktop:list-folder-images', (_event, folderPath) => {
  return scanImagesInDir(folderPath);
});

ipcMain.handle('desktop:pick-folder-images', async () => {
  const res = await dialog.showOpenDialog(mainWindow, {
    title: 'Select Local Image Folder',
    defaultPath: app.getPath('pictures'),
    properties: ['openDirectory'],
  });
  if (res.canceled || !res.filePaths?.[0]) return null;
  return scanImagesInDir(res.filePaths[0]);
});

ipcMain.handle('desktop:read-file-base64', (_event, filePath) => {
  const buf = fs.readFileSync(filePath);
  return buf.toString('base64');
});

app.whenReady().then(() => {
  createTray();
  createWindow();

  if (app.isPackaged) {
    try {
      const { autoUpdater } = require('electron-updater');
      autoUpdater.autoDownload = true;
      autoUpdater.on('update-available', (info) => {
        mainWindow?.webContents.send('desktop:update-status', { status: 'available', version: info.version });
      });
      autoUpdater.on('download-progress', (prog) => {
        mainWindow?.webContents.send('desktop:update-status', { status: 'downloading', percent: Math.round(prog.percent || 0) });
      });
      autoUpdater.on('update-downloaded', (info) => {
        mainWindow?.webContents.send('desktop:update-status', { status: 'ready', version: info.version });
      });
      ipcMain.on('desktop:install-update', () => {
        isQuitting = true;
        autoUpdater.quitAndInstall();
      });
      autoUpdater.checkForUpdatesAndNotify().catch(() => {});
    } catch {}
  }

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
    else mainWindow?.show();
  });
});

app.on('before-quit', () => {
  isQuitting = true;
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin' && isQuitting) app.quit();
});
