function getPlatform() : NodeJS.Platform {
  return window.unbrew.platform
}

export function isMac() : boolean {
  return getPlatform() === 'darwin';
}

export function isWindows() : boolean {
  return getPlatform() === 'win32';
}

export function isLinux() : boolean {
  return getPlatform() === 'linux';
}

/**
 * Display label of the primary modifier key: `⌘` on macOS, `Ctrl` elsewhere
 * (the actual key handling accepts both — see the keydown handlers).
 */
export function modKey() : string {
  return isMac() ? '⌘' : 'Ctrl';
}

/**
 * Formats a keyboard shortcut for display in hints and menus, following
 * each platform's convention: `⌘O` on macOS (no separator), `Ctrl O`
 * elsewhere.
 *
 * @param key the non-modifier key of the shortcut, e.g. `"O"`.
 * @returns the platform-formatted shortcut label.
 */
export function shortcut(key: string) : string {
  return isMac() ? `${modKey()}${key}` : `${modKey()} + ${key}`;
}
