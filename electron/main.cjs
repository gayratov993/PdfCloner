const { app, BrowserWindow, dialog, ipcMain } = require('electron');
const fs = require('node:fs');
const path = require('node:path');

function createMainWindow() {
  const win = new BrowserWindow({
    width: 1360,
    height: 860,
    minWidth: 1024,
    minHeight: 700,
    title: 'PDF Cloner',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  if (process.env.ELECTRON_START_URL) {
    win.loadURL(process.env.ELECTRON_START_URL);
  } else {
    win.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  }
}

ipcMain.handle('pdf-cloner:save-to-folder', async (_event, files) => {
  const result = await dialog.showOpenDialog({
    title: 'PDF fayllarni saqlash papkasini tanlang',
    properties: ['openDirectory', 'createDirectory'],
  });

  if (result.canceled || result.filePaths.length === 0) {
    return { canceled: true, savedCount: 0, folderPath: null };
  }

  const folderPath = result.filePaths[0];
  let savedCount = 0;

  for (const file of files) {
    const safeName = path.basename(file.filename);
    const destPath = path.join(folderPath, safeName);
    const buffer = Buffer.from(file.bytes);
    await fs.promises.writeFile(destPath, buffer);
    savedCount += 1;
  }

  return { canceled: false, savedCount, folderPath };
});

app.whenReady().then(() => {
  createMainWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
