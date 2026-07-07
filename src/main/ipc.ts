import {app, BrowserWindow, dialog, ipcMain} from 'electron';
import type {WindowControlAction} from '../shared/ipc';
import {ARTIFACT_EXTENSIONS, IPC, isArtifactPath} from '../shared/ipc';
import {openArtifact} from './artifacts';
import {clearRecents, loadRecents} from './recents';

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

  openArtifact(result.filePaths[0]);
  return result.filePaths[0];
};

const handleOpenArtifactPath = (
    _event: Electron.IpcMainInvokeEvent,
    filePath: unknown,
) => {
  if (typeof filePath !== 'string' || !isArtifactPath(filePath)) {
    return false;
  }

  openArtifact(filePath);
  return true;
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
  ipcMain.handle(IPC.GetVersion, () => app.getVersion());
  ipcMain.handle(IPC.ListRecents, () => loadRecents());
  ipcMain.handle(IPC.ClearRecents, () => clearRecents());
  ipcMain.handle(IPC.WindowControl, handleWindowControl);
};
