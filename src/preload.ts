import { contextBridge, ipcRenderer, webUtils } from 'electron';
import type {
  ArtifactInfo,
  DecompileResult,
  EngineId,
  EngineInfo,
  LocateJavaResult,
  RecentArtifact,
  RetryJavaResult,
  WindowControlAction,
} from './shared/ipc';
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
   * Returns the currently open artifact (path, name, class list), or
   * `null` when nothing has been opened this session.
   */
  getOpenArtifact: (): Promise<ArtifactInfo | null> =>
    ipcRenderer.invoke(IPC.GetOpenArtifact),

  /**
   * Lists the fully qualified names of all top-level classes in the open
   * artifact, sorted alphabetically. Empty when no artifact is open.
   */
  listClasses: (): Promise<string[]> => ipcRenderer.invoke(IPC.ListClasses),

  /**
   * Decompiles one class of the open artifact with the active engine.
   *
   * Results are cached per engine, so repeat calls for the same class are
   * instant (`fromCache: true`). Rejects when no artifact is open, the
   * engine jar is missing, or no Java runtime could be found.
   *
   * @param className fully qualified class name, e.g. `"com.example.Foo"`.
   * @returns the decompiled source plus engine and timing metadata.
   */
  decompileClass: (className: string): Promise<DecompileResult> =>
    ipcRenderer.invoke(IPC.DecompileClass, className),

  /**
   * Produces a javap-style bytecode disassembly (`javap -c -p`) of one
   * class of the open artifact.
   *
   * Rejects when no artifact is open or when only a JRE (no javap) is
   * installed.
   *
   * @param className fully qualified class name, e.g. `"com.example.Foo"`.
   * @returns the raw javap output.
   */
  disassembleClass: (className: string): Promise<string> =>
    ipcRenderer.invoke(IPC.DisassembleClass, className),

  /**
   * Lists the bundled decompiler engines with their versions and
   * availability, plus which one is currently active.
   */
  getEngines: (): Promise<{ engines: EngineInfo[]; active: EngineId }> =>
    ipcRenderer.invoke(IPC.GetEngines),

  /**
   * Switches the active decompiler engine. The engine's cache is cleared,
   * so subsequent {@link decompileClass} calls re-decompile fresh.
   *
   * @param engineId `'cfr'`, `'procyon'`, or `'fernflower'`.
   */
  setEngine: (engineId: EngineId): Promise<void> =>
    ipcRenderer.invoke(IPC.SetEngine, engineId),

  /**
   * Opens the native file picker for the user to locate a java launcher,
   * validates it, and — on success — persists it as the runtime unbrew
   * uses. Backs the "Locate java…" action of the Java-required modal.
   *
   * @returns whether a working launcher was chosen, the pick wasn't java,
   *          or the picker was dismissed.
   */
  locateJava: (): Promise<LocateJavaResult> => ipcRenderer.invoke(IPC.LocateJava),

  /**
   * Re-runs Java auto-detection, discovering a runtime installed since
   * the last attempt. Backs the "Try again" action of the Java-required
   * modal.
   *
   * @returns whether a runtime was found this time.
   */
  retryJava: (): Promise<RetryJavaResult> => ipcRenderer.invoke(IPC.RetryJava),

  /**
   * Opens the JDK download page in the user's browser. Backs the "Get a
   * JDK" action of the Java-required modal.
   */
  openJdkDownload: (): Promise<void> => ipcRenderer.invoke(IPC.OpenJdkDownload),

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
