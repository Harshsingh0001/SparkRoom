const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  isElectron: true,
  platform: process.platform,
  notify: (title, body) => ipcRenderer.send('desktop:notify', { title, body }),
  setUnreadBadge: (count) => ipcRenderer.send('desktop:unread', count),
  listFolderImages: (folderPath) => ipcRenderer.invoke('desktop:list-folder-images', folderPath),
  pickFolderImages: () => ipcRenderer.invoke('desktop:pick-folder-images'),
  readFileBase64: (filePath) => ipcRenderer.invoke('desktop:read-file-base64', filePath),
});
