import {app, BrowserWindow, dialog, ipcMain, shell} from 'electron';
import path from 'node:path';
import type {EngineId, WindowControlAction} from '../shared/ipc';
import {ARTIFACT_EXTENSIONS, IPC, isArtifactPath} from '../shared/ipc';
import {openArtifact} from './artifacts';
import {DecompileSession} from './decompiler/session';
import {JDK_DOWNLOAD_URL, locateJava, resolveJre, retryJava} from './jre-resolver';
import {clearRecents, loadRecents} from './recents';

const ENGINE_IDS: EngineId[] = ['cfr', 'procyon', 'fernflower'];

/**
 * Class names received over IPC may only contain identifier characters,
 * dots, and `$`. Anything else is rejected before it can reach a java
 * command line as an argument.
 */
const CLASS_NAME_PATTERN = /^[A-Za-z0-9_$.]+$/;

const session = new DecompileSession(
  path.join(app.getAppPath(), 'vendor', 'engines'),
  resolveJre,
);

const handleOpenArtifactDialog = async (event: Electron.IpcMainInvokeEvent) => {
  const win = BrowserWindow.fromWebContents(event.sender);
  const options = {
    title: 'Open a Java artifact',
    properties: ['openFile' as const],
    filters: [
      {name: 'Java artifacts', extensions: [...ARTIFACT_EXTENSIONS]},
      {name: 'All files', extensions: ['*']},
    ],
  };

  const result = win
      ? await dialog.showOpenDialog(win, options)
      : await dialog.showOpenDialog(options);

  if (result.canceled || result.filePaths.length === 0) {
    return null;
  }

  openArtifact(session, result.filePaths[0]);
  return result.filePaths[0];
};

const handleOpenArtifactPath = (
    _event: Electron.IpcMainInvokeEvent,
    filePath: unknown,
) => {
  if (typeof filePath !== 'string' || !isArtifactPath(filePath)) {
    return false;
  }

  openArtifact(session, filePath);
  return true;
};

const handleDecompileClass = (
    _event: Electron.IpcMainInvokeEvent,
    className: unknown,
) => {
  return session.decompileClass(requireClassName(className));
};

const handleDisassembleClass = (
    _event: Electron.IpcMainInvokeEvent,
    className: unknown,
) => {
  return session.disassembleClass(requireClassName(className));
};

const handleSetEngine = (
    _event: Electron.IpcMainInvokeEvent,
    engineId: unknown,
) => {
  if (typeof engineId !== 'string' || !ENGINE_IDS.includes(engineId as EngineId)) {
    throw new Error(`unknown engine: ${String(engineId)}`);
  }

  session.setEngine(engineId as EngineId);
};

const handleWindowControl = (
    event: Electron.IpcMainInvokeEvent,
    action: WindowControlAction,
) => {
  const win = BrowserWindow.fromWebContents(event.sender);
  if (!win) {
    return;
  }

  handleWindowResize(win, action)
};

function requireClassName(className: unknown): string {
  if (typeof className !== 'string' || !CLASS_NAME_PATTERN.test(className)) {
    throw new Error(`invalid class name: ${String(className)}`);
  }

  return className;
}

function handleWindowResize(window: BrowserWindow, action: WindowControlAction): void {
  if (action === 'close') {
    window.close()
    return
  }

  if (action === 'minimize') {
    window.minimize()
    return
  }

  if (action === 'maximize' && window.isMaximized()) {
    window.unmaximize()
    return;
  }

  window.maximize()
}

export const registerIpcHandlers = () => {
  ipcMain.handle(IPC.OpenArtifactDialog, handleOpenArtifactDialog);
  ipcMain.handle(IPC.OpenArtifactPath, handleOpenArtifactPath);
  ipcMain.handle(IPC.GetOpenArtifact, () => session.getOpenArtifact());
  ipcMain.handle(IPC.ListClasses, () => session.listClasses());
  ipcMain.handle(IPC.DecompileClass, handleDecompileClass);
  ipcMain.handle(IPC.DisassembleClass, handleDisassembleClass);
  ipcMain.handle(IPC.GetEngines, () => ({
    engines: session.listEngines(),
    active: session.getEngine(),
  }));
  ipcMain.handle(IPC.SetEngine, handleSetEngine);
  ipcMain.handle(IPC.LocateJava, () => locateJava());
  ipcMain.handle(IPC.RetryJava, () => retryJava());
  ipcMain.handle(IPC.OpenJdkDownload, () => shell.openExternal(JDK_DOWNLOAD_URL));
  ipcMain.handle(IPC.GetVersion, () => app.getVersion());
  ipcMain.handle(IPC.ListRecents, () => loadRecents());
  ipcMain.handle(IPC.ClearRecents, () => clearRecents());
  ipcMain.handle(IPC.WindowControl, handleWindowControl);
};
