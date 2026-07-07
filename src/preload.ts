import { contextBridge, ipcRenderer, webUtils } from 'electron';
import type { RecentArtifact, WindowControlAction } from './shared/ipc';
import { IPC } from './shared/ipc';

const api = {
  /**
   * Opens the native "open file" dialog in the main process, filtered to the
   * supported artifact extensions (.jar, .war, .class, .apk, .zip).
   *
   * Opening a file through the dialog also records it in the recents store.
   *
   * @returns the absolute path of the chosen file, or `null` if the user
   *          canceled the dialog.
   */
  openArtifactDialog: (): Promise<string | null> => ipcRenderer.invoke(IPC.OpenArtifactDialog),

  /**
   * Asks the main process to open an artifact by its absolute path. Used for
   * drag-and-drop and for re-opening entries from the recents list.
   *
   * The path is validated in the main process; opening a supported file also
   * records it in the recents store.
   *
   * @param filePath absolute path of the file to open.
   * @returns `true` if the file is a supported artifact and was accepted,
   *          `false` otherwise.
   */
  openArtifactPath: (filePath: string): Promise<boolean> => ipcRenderer.invoke(IPC.OpenArtifactPath, filePath),

  /**
   * Resolves the on-disk path of a {@link File} dropped onto the window.
   *
   * Sandboxed renderers cannot read `File.path` directly, so this goes
   * through Electron's `webUtils` bridge. Synchronous.
   *
   * @param file a `File` taken from a drop event's `dataTransfer.files`.
   * @returns the absolute filesystem path backing the dropped file.
   */
  getPathForFile: (file: File): string => webUtils.getPathForFile(file),

  /**
   * Reads the application version from the main process
   * (`app.getVersion()`, which reflects the `version` in package.json).
   *
   * @returns the semver version string, e.g. `"0.1.0"`.
   */
  getVersion: (): Promise<string> => ipcRenderer.invoke(IPC.GetVersion),

  /**
   * Loads the persisted list of recently opened artifacts, most recent
   * first.
   *
   * @returns the stored {@link RecentArtifact} entries; empty if nothing has
   *          been opened yet or the store is unreadable.
   */
  listRecents: (): Promise<RecentArtifact[]> => ipcRenderer.invoke(IPC.ListRecents),

  /**
   * Empties the persisted recents store. Backs the "Clear" action on the
   * Welcome screen's RECENT list.
   */
  clearRecents: (): Promise<void> => ipcRenderer.invoke(IPC.ClearRecents),

  /**
   * Performs a window-chrome action on the window that made the call. The
   * app is frameless, so the custom titlebar's traffic-light buttons use
   * this instead of native controls.
   *
   * @param action `'minimize'`, `'maximize'` (toggles maximize/restore), or
   *               `'close'`.
   */
  windowControl: (action: WindowControlAction): Promise<void> => ipcRenderer.invoke(IPC.WindowControl, action),
  platform: process.platform,
};

contextBridge.exposeInMainWorld('unbrew', api);

export type UnbrewApi = typeof api;
