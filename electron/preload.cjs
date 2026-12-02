// electron/preload.js
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  savePdfDialog: (defaultName) => ipcRenderer.invoke('save-pdf-dialog', defaultName),
  platform: process.platform,
});
