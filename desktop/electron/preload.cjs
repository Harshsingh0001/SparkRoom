const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  isElectron: true,
  platform: process.platform,
  notify: (title, body) => ipcRenderer.send('desktop:notify', { title, body }),
  setUnreadBadge: (count) => ipcRenderer.send('desktop:unread', count),
  listFolderImages: (folderPath) => ipcRenderer.invoke('desktop:list-folder-images', folderPath),
  pickFolderImages: () => ipcRenderer.invoke('desktop:pick-folder-images'),
  readFileBase64: (filePath) => ipcRenderer.invoke('desktop:read-file-base64', filePath),
  installUpdate: () => ipcRenderer.send('desktop:install-update'),
  onUpdateStatus: (cb) => {
    const handler = (_event, info) => cb(info);
    ipcRenderer.on('desktop:update-status', handler);
    return () => ipcRenderer.removeListener('desktop:update-status', handler);
  },
});
