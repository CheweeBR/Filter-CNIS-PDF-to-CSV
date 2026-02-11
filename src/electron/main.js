const { app, BrowserWindow, ipcMain, dialog, shell } = require("electron");
const path = require("path");
const { run } = require("../app");
const fs = require("fs");

function createWindow() {
const win = new BrowserWindow({
  width: 1280,
  height: 820,
  minWidth: 1100,
  minHeight: 720,
  show: false,
  autoHideMenuBar: true,
  webPreferences: {
    preload: path.join(__dirname, "preload.js"),
  },
});

win.once("ready-to-show", () => {
  win.show();
});


  win.loadFile(path.join(__dirname, "index.html"));
}

app.whenReady().then(createWindow);

ipcMain.handle("select-pdf", async () => {
  const res = await dialog.showOpenDialog({
    title: "Selecione um PDF",
    properties: ["openFile"],
    filters: [{ name: "PDF", extensions: ["pdf"] }],
  });
  if (res.canceled || !res.filePaths?.[0]) return null;
  return res.filePaths[0];
});

ipcMain.handle("select-output-dir", async () => {
  const downloadsPath = app.getPath("downloads");
  const defaultDir = path.join(downloadsPath, "Filtro-CNIS");

  // 🔹 cria a pasta se não existir
  if (!fs.existsSync(defaultDir)) {
    fs.mkdirSync(defaultDir, { recursive: true });
  }

  const res = await dialog.showOpenDialog({
    title: "Selecione a pasta para salvar",
    defaultPath: defaultDir,
    properties: ["openDirectory", "createDirectory"],
  });

  if (res.canceled || !res.filePaths?.[0]) return null;
  return res.filePaths[0];
});

ipcMain.handle("get-default-output-dir", async () => {
  const downloadsPath = app.getPath("downloads");
  const defaultDir = path.join(downloadsPath, "Filtro-CNIS");

  if (!fs.existsSync(defaultDir)) {
    fs.mkdirSync(defaultDir, { recursive: true });
  }

  return defaultDir;
});

ipcMain.handle("open-folder", async (_evt, folderPath) => {
  if (!folderPath) return false;
  await shell.openPath(folderPath);
  return true;
});

ipcMain.handle("open-path", async (_evt, filePath) => {
  if (!filePath) return { ok: false, message: "Caminho vazio." };
  const result = await shell.openPath(filePath); // abre no app padrão (Excel, LibreOffice etc)
  if (result) return { ok: false, message: result }; // result = string com erro (ou "" se ok)
  return { ok: true };
});

ipcMain.handle("process-pdf", async (_evt, { pdfPath, outputDir } = {}) => {
  try {
    const result = await run(pdfPath, { outputDir });
    return { ok: true, data: result };
  } catch (err) {
    return {
      ok: false,
      message: err?.message || String(err),
      details: err?.stack || null,
    };
  }
});
