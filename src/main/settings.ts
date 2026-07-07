import { app } from 'electron';
import fs from 'node:fs';
import path from 'node:path';

/**
 * User-adjustable application settings persisted to disk. Grows as the
 * settings surface grows (M5); every field is optional so older files
 * stay readable.
 */
export interface AppSettings {
  /**
   * User-chosen java launcher, set through the "locate java" dialog or
   * (later) the Decompiler settings tab. Takes precedence over
   * auto-detection when present.
   */
  javaPath?: string;
}

const settingsFile = () => path.join(app.getPath('userData'), 'settings.json');

/**
 * Reads the persisted settings, tolerating a missing or corrupt file by
 * falling back to defaults.
 */
export const loadSettings = (): AppSettings => {
  try {
    const parsed = JSON.parse(fs.readFileSync(settingsFile(), 'utf8'));
    return typeof parsed === 'object' && parsed !== null ? parsed : {};
  } catch {
    return {};
  }
};

/**
 * Merges the given fields into the persisted settings. Passing
 * `undefined` for a field removes it.
 *
 * @param patch the fields to change; unmentioned fields are kept.
 */
export const updateSettings = (patch: Partial<AppSettings>) => {
  const merged: AppSettings = { ...loadSettings(), ...patch };
  for (const key of Object.keys(merged) as (keyof AppSettings)[]) {
    if (merged[key] === undefined) {
      delete merged[key];
    }
  }

  fs.writeFileSync(settingsFile(), JSON.stringify(merged, null, 2));
};
