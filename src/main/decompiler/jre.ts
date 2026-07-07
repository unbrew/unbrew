import { execFile } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

export interface JreInfo {
  /**
   * Path of the java launcher. Usually absolute; the bare command name
   * `java` when the runtime was resolved through PATH.
   */
  javaPath: string;

  /**
   * Absolute path of javap when a JDK is present. Null on plain JREs,
   * which ship the launcher but no development tools — bytecode
   * disassembly is unavailable in that case.
   */
  javapPath: string | null;

  /**
   * Human-readable runtime version as printed by `java -version`,
   * e.g. "26.0.1".
   */
  version: string;
}

/**
 * Directories commonly holding Java installs on each platform, used as a
 * fallback when neither JAVA_HOME nor PATH yields a runtime.
 */
const COMMON_INSTALL_ROOTS =
  process.platform === 'win32'
    ? [
        'C:\\Program Files\\Java',
        'C:\\Program Files\\Eclipse Adoptium',
        'C:\\Program Files\\Microsoft\\jdk',
        'C:\\Program Files\\Zulu',
      ]
    : ['/usr/lib/jvm', '/Library/Java/JavaVirtualMachines'];

const exeName = (base: string) =>
  process.platform === 'win32' ? `${base}.exe` : base;

/**
 * Checks whether the given launcher is a working Java by running
 * `java -version` and parsing the version out of its output.
 *
 * @param javaPath launcher path or bare command name to probe.
 * @returns the version string, or null when the launcher is missing,
 *          not executable, or prints something unrecognizable.
 */
async function probeJava(javaPath: string): Promise<string | null> {
  try {
    // `java -version` prints to stderr by long-standing convention.
    const { stderr } = await execFileAsync(javaPath, ['-version'], {
      timeout: 10_000,
    });

    const match = stderr.match(/version "([^"]+)"/);
    return match ? match[1] : null;
  } catch {
    return null;
  }
}

/**
 * Builds the list of java launchers to try, in order of preference:
 * JAVA_HOME first (explicit user intent), then PATH, then anything under
 * the platform's common install directories.
 */
function candidateJavaPaths(): string[] {
  const candidates: string[] = [];

  if (process.env.JAVA_HOME) {
    candidates.push(path.join(process.env.JAVA_HOME, 'bin', exeName('java')));
  }

  // Bare command name defers to PATH resolution.
  candidates.push('java');

  for (const root of COMMON_INSTALL_ROOTS) {
    try {
      for (const entry of fs.readdirSync(root)) {
        candidates.push(path.join(root, entry, 'bin', exeName('java')));
      }
    } catch {
      // Root doesn't exist on this machine — skip.
    }
  }

  return candidates;
}

/**
 * Finds javap belonging to the same install as the given java launcher,
 * falling back to any javap discoverable through the same candidate list.
 */
async function findJavap(javaPath: string): Promise<string | null> {
  const candidates: string[] = [];

  if (javaPath !== 'java') {
    candidates.push(path.join(path.dirname(javaPath), exeName('javap')));
  }

  candidates.push('javap');
  for (const candidate of candidateJavaPaths()) {
    if (candidate !== 'java') {
      candidates.push(path.join(path.dirname(candidate), exeName('javap')));
    }
  }

  for (const candidate of candidates) {
    try {
      await execFileAsync(candidate, ['-version'], { timeout: 10_000 });
      return candidate;
    } catch {
      // Not present or not runnable — try the next one.
    }
  }

  return null;
}

/**
 * Validates a specific java launcher and builds its runtime info. Used
 * for user-supplied paths (the "locate java" flow and the settings
 * override), where auto-detection is bypassed.
 *
 * @param javaPath path of the launcher to validate.
 * @returns runtime info when the launcher works, null otherwise.
 */
export async function probeJavaInstall(javaPath: string): Promise<JreInfo | null> {
  const version = await probeJava(javaPath);
  if (!version) {
    return null;
  }

  return {
    javaPath,
    javapPath: await findJavap(javaPath),
    version,
  };
}

let cached: JreInfo | null | undefined;

/**
 * Forgets any cached detection result so the next {@link detectJre} call
 * re-scans. Used by the "Try again" action, so a runtime installed after
 * the first failed scan is picked up without restarting the app.
 */
export function resetDetectionCache(): void {
  cached = undefined;
}

/**
 * Locates a usable Java runtime: JAVA_HOME first, then PATH, then common
 * install directories. The result is cached for the process lifetime.
 *
 * @returns runtime info, or null when no working java was found.
 */
export async function detectJre(): Promise<JreInfo | null> {
  if (cached !== undefined) {
    return cached;
  }

  for (const javaPath of candidateJavaPaths()) {
    const version = await probeJava(javaPath);
    if (!version) {
      continue;
    }

    cached = {
      javaPath,
      javapPath: await findJavap(javaPath),
      version,
    };

    return cached;
  }

  cached = null;
  return cached;
}
