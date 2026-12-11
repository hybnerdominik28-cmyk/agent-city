const { app, BrowserWindow, ipcMain, dialog, shell } = require("electron");
const path = require("path");
const fs = require("fs/promises");

app.commandLine.appendSwitch("disable-http-cache");

function createWindow() {
  const win = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 980,
    minHeight: 640,
    backgroundColor: "#090b10",
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });
  win.loadFile("index.html");
}

app.whenReady().then(() => {
  createWindow();
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});

ipcMain.handle("select-folder", async () => {
  const result = await dialog.showOpenDialog({ properties: ["openDirectory"] });
  if (result.canceled) return null;
  return result.filePaths[0];
});

ipcMain.handle("load-state", async () => {
  const file = path.join(app.getPath("userData"), "agent-city-state.json");
  try { return JSON.parse(await fs.readFile(file, "utf8")); }
  catch { return null; }
});

ipcMain.handle("save-state", async (_event, state) => {
  const file = path.join(app.getPath("userData"), "agent-city-state.json");
  await fs.writeFile(file, JSON.stringify(state, null, 2), "utf8");
  return file;
});

ipcMain.handle("desktop-action", async (_event, action) => {
  if (!action || typeof action !== "object") throw new Error("Neplatná akce.");

  if (action.type === "open_url") {
    if (!/^https?:\/\//i.test(action.url || "")) throw new Error("Povolena jsou jen adresy http nebo https.");
    await shell.openExternal(action.url);
    return `Otevřena adresa ${action.url}`;
  }

  if (action.type === "open_folder") {
    const folder = action.path;
    if (!folder) throw new Error("Cesta k složce chybí.");
    await shell.openPath(folder);
    return `Otevřena složka ${folder}`;
  }

  if (action.type === "list_folder") {
    const folder = action.path;
    if (!folder) throw new Error("Cesta k složce chybí.");
    const entries = await fs.readdir(folder, { withFileTypes: true });
    return entries.slice(0, 100).map((entry) => `${entry.isDirectory() ? "[složka]" : "[soubor]"} ${entry.name}`).join("\n");
  }

  if (action.type === "create_folder") {
    const folder = action.path;
    if (!folder) throw new Error("Cesta k nové složce chybí.");
    await fs.mkdir(folder, { recursive: true });
    return `Vytvořena složka ${folder}`;
  }

  if (action.type === "write_file") {
    const filePath = action.path;
    if (!filePath) throw new Error("Cesta k souboru chybí.");
    if (typeof action.content !== "string") throw new Error("Obsah souboru chybí.");
    await fs.mkdir(path.dirname(filePath), { recursive: true });
    await fs.writeFile(filePath, action.content, "utf8");
    return `Vytvořen soubor ${filePath}`;
  }

  throw new Error("Akce není podporována.");
});
