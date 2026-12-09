const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  isDesktopExe: true,
  saveClonesToFolder: (files) => ipcRenderer.invoke('pdf-cloner:save-to-folder', files),
});
