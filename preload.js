const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("clipboardAPI", {
  onClipboardUpdate: (callback) => {
    ipcRenderer.on("clipboard-update", (_, text) => callback(text));
  },
  readText: () => ipcRenderer.invoke("clipboard-read"),
});

// File Storage API
contextBridge.exposeInMainWorld("fileAPI", {
  read: (filename) => ipcRenderer.invoke("file-read", filename),
  write: (filename, content) => ipcRenderer.invoke("file-write", filename, content),
  delete: (filename) => ipcRenderer.invoke("file-delete", filename),
  list: () => ipcRenderer.invoke("file-list"),
});

// Summarization API
contextBridge.exposeInMainWorld("summarizerAPI", {
  summarize: (text) => ipcRenderer.invoke("summarize-text", text),
});
