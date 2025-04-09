const { contextBridge, ipcRenderer } = require('electron');

// Expose protected methods that allow the renderer process to use
// the ipcRenderer without exposing the entire object
contextBridge.exposeInMainWorld(
  'electronAPI', {
    // Add any methods you want to expose to your webapp here
    // Example: get app version
    getAppVersion: () => ipcRenderer.invoke('get-app-version'),
    
    // Example: open file dialog
    openFile: () => ipcRenderer.invoke('dialog:openFile'),
    
    // You can add more methods as needed for your application
  }
); 