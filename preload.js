const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("agentDesktop", {
  selectFolder: () => ipcRenderer.invoke("select-folder"),
  runAction: (action) => ipcRenderer.invoke("desktop-action", action),
  loadState: () => ipcRenderer.invoke("load-state"),
  saveState: (state) => ipcRenderer.invoke("save-state", state),
});
