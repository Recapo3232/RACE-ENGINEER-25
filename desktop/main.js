/* Race Engineer 25 · versión de escritorio (Windows). Misma app que la de Android, con la telemetría recibida por la PC. */
"use strict";
const { app, BrowserWindow, ipcMain, dialog, clipboard, Notification, shell, Menu } = require("electron");
const path = require("path");
const fs = require("fs");
const os = require("os");
const { Telemetry } = require("./telemetry");

const PORT = 20777;
let win = null, tel = null;

function localIp() {
  const c = [];
  for (const [name, list] of Object.entries(os.networkInterfaces())) {
    for (const a of list || []) {
      if (a.family !== "IPv4" || a.internal) continue;
      if (/vethernet|virtual|vmware|vbox|hyper-v|loopback|wsl|docker/i.test(name)) continue;
      c.push(a.address);
    }
  }
  return c.find(x => /^192\.168\./.test(x)) || c.find(x => /^10\./.test(x)) || c.find(x => /^172\.(1[6-9]|2\d|3[01])\./.test(x)) || c[0] || "";
}

if (!app.requestSingleInstanceLock()) app.quit();
app.on("second-instance", () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });

app.whenReady().then(() => {
  Menu.setApplicationMenu(null);
  tel = new Telemetry(path.join(app.getPath("userData"), "telemetria"));
  tel.start(PORT);
  win = new BrowserWindow({
    width: 1400, height: 900, minWidth: 380, minHeight: 600, backgroundColor: "#0b0b0d", title: "Race Engineer 25",
    icon: path.join(__dirname, "icon.png"), autoHideMenuBar: true, show: false,
    webPreferences: { preload: path.join(__dirname, "preload.js"), contextIsolation: true, sandbox: false, autoplayPolicy: "no-user-gesture-required" }
  });
  win.once("ready-to-show", () => win.show());
  win.webContents.setWindowOpenHandler(({ url }) => { shell.openExternal(url); return { action: "deny" }; });
  win.loadFile(path.join(__dirname, "app", "index.html"));
  if (process.env.RE25_SELFTEST) win.webContents.on("did-finish-load", () => setTimeout(async () => {
    const r = await win.webContents.executeJavaScript(process.env.RE25_SELFTEST_JS || `(async()=>{document.querySelector('.igo')&&document.querySelector('.igo').click();await new Promise(r=>setTimeout(r,800));go('live');await new Promise(r=>setTimeout(r,600));return JSON.stringify({st:JSON.parse(RE.status()),laps:JSON.parse(RE.laps("0")).length,h2:document.querySelector('#main h2').textContent,txt:document.querySelector('#lvs').textContent.slice(0,160)})})()`);
    console.log("SELFTEST " + r); await win.webContents.capturePage().then(i => fs.writeFileSync("/tmp/e.png", i.toPNG())); app.quit();
  }, +process.env.RE25_SELFTEST));
});
app.on("window-all-closed", () => { if (tel) tel.stop(); app.quit(); });

ipcMain.on("re", (e, cmd, a, b) => {
  try {
    switch (cmd) {
      case "status": e.returnValue = tel.statusJson(Date.now(), localIp(), PORT); break;
      case "laps": e.returnValue = tel.store.lapsAfter(+a || 0); break;
      case "trace": e.returnValue = tel.store.trace(a); break;
      case "start": tel.start(PORT); e.returnValue = ""; break;
      case "stop": tel.stop(); e.returnValue = ""; break;
      case "clearData": tel.store.clear(); e.returnValue = ""; break;
      case "importLaps": e.returnValue = tel.store.importLaps(String(a || "")); break;
      case "version": e.returnValue = app.getVersion(); break;
      case "toast": try { new Notification({ title: "Race Engineer 25", body: String(a) }).show(); } catch (x) {} e.returnValue = ""; break;
      case "copy": clipboard.writeText(String(a || "")); e.returnValue = ""; break;
      case "saveFile": {
        const safe = String(a || "archivo.json").replace(/[^\w.\-]+/g, "_");
        const f = dialog.showSaveDialogSync(win, { defaultPath: path.join(app.getPath("downloads"), safe), filters: [{ name: "JSON", extensions: ["json"] }] });
        if (!f) { e.returnValue = "Guardado cancelado"; break; }
        fs.writeFileSync(f, String(b || ""), "utf8");
        e.returnValue = "Guardado en " + f;
        break;
      }
      default: e.returnValue = "";
    }
  } catch (err) { e.returnValue = cmd === "status" ? "{}" : ""; }
});
