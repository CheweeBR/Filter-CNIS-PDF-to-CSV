const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("api", {
  selectPdf: () => ipcRenderer.invoke("select-pdf"),
  selectOutputDir: () => ipcRenderer.invoke("select-output-dir"),
  getDefaultOutputDir: () => ipcRenderer.invoke("get-default-output-dir"),
  processPdf: (payload) => ipcRenderer.invoke("process-pdf", payload),
  openFolder: (folderPath) => ipcRenderer.invoke("open-folder", folderPath),
  openPath: (filePath) => ipcRenderer.invoke("open-path", filePath),
});
