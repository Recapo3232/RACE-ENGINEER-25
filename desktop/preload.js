"use strict";
const { contextBridge, ipcRenderer } = require("electron");
const c = (cmd, a, b) => ipcRenderer.sendSync("re", cmd, a, b);
contextBridge.exposeInMainWorld("RE", {
  status: () => c("status"), laps: (a) => c("laps", String(a)), trace: (id) => c("trace", String(id)),
  start: () => c("start"), stop: () => c("stop"), clearData: () => c("clearData"), importLaps: (j) => c("importLaps", String(j)), version: () => c("version"),
  toast: (m) => c("toast", String(m)), copy: (t) => c("copy", String(t)), saveFile: (n, s) => c("saveFile", String(n), String(s)), platform: () => "pc"
});
