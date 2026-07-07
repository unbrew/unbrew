import { BrowserWindow, dialog } from 'electron';
import type { LocateJavaResult, RetryJavaResult } from '../shared/ipc';
import type { JreInfo } from './decompiler/jre';
import { detectJre, probeJavaInstall, resetDetectionCache } from './decompiler/jre';
import { loadSettings, updateSettings } from './settings';

export const JDK_DOWNLOAD_URL = 'https://adoptium.net/temurin/releases/';

/**
 * Validated result of the user's persisted javaPath override, so the
 * launcher isn't re-probed on every decompile. Keyed by path: editing
 * the override invalidates it.
 */
let overrideCache: { path: string; jre: JreInfo | null } | null = null;

const parentWindow = () =>
  BrowserWindow.getFocusedWindow() ?? BrowserWindow.getAllWindows()[0] ?? null;

const showOpen = (options: Electron.OpenDialogOptions) => {
  const win = parentWindow();
  return win ? dialog.showOpenDialog(win, options) : dialog.showOpenDialog(options);
};

/**
 * Checks the persisted javaPath override, validating it at most once
 * per path per app run.
 *
 * @returns runtime info when the override points at a working java,
 *          null when no override is set or it stopped working.
 */
async function resolveOverride(): Promise<JreInfo | null> {
  const { javaPath } = loadSettings();
  if (!javaPath) {
    return null;
  }

  if (overrideCache?.path !== javaPath) {
    overrideCache = { path: javaPath, jre: await probeJavaInstall(javaPath) };
  }

  return overrideCache.jre;
}

/**
 * Resolves the Java runtime for decompile operations without any UI:
 * the user's persisted override first, then auto-detection. Returns null
 * when neither yields a working runtime — the caller surfaces that to the
 * renderer, which prompts the user via the in-app modal.
 */
export async function resolveJre(): Promise<JreInfo | null> {
  return (await resolveOverride()) ?? (await detectJre());
}

/**
 * Opens the native file picker for the user to point at a java launcher,
 * validates the choice with a real `java -version` probe, and persists it
 * as the override when it works. Called by the renderer's "Java runtime
 * required" modal.
 *
 * The file picker itself must be native (no in-app equivalent exists);
 * everything the user reads about the outcome is rendered in-app from
 * this result.
 *
 * @returns whether a working launcher was chosen, the pick wasn't java,
 *          or the picker was dismissed.
 */
export async function locateJava(): Promise<LocateJavaResult> {
  const picked = await showOpen({
    title: 'Locate the java launcher',
    properties: ['openFile'],
    filters:
      process.platform === 'win32'
        ? [{ name: 'java launcher (java.exe)', extensions: ['exe'] }]
        : [],
  });
  if (picked.canceled || picked.filePaths.length === 0) {
    return { status: 'canceled' };
  }

  const jre = await probeJavaInstall(picked.filePaths[0]);
  if (!jre) {
    return { status: 'invalid' };
  }

  updateSettings({ javaPath: jre.javaPath });
  overrideCache = { path: jre.javaPath, jre };
  return { status: 'ok', version: jre.version };
}

/**
 * Re-runs runtime resolution from scratch, forgetting the cached "not
 * found" result so a JDK installed since the last attempt is discovered.
 * Backs the "Try again" action of the Java-required modal.
 *
 * @returns whether a runtime was found this time.
 */
export async function retryJava(): Promise<RetryJavaResult> {
  resetDetectionCache();
  const jre = await resolveJre();
  return jre ? { status: 'ok', version: jre.version } : { status: 'none' };
}
