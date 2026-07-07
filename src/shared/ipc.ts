export const IPC = {
  OpenArtifactDialog: 'unbrew:open-artifact-dialog',
  OpenArtifactPath: 'unbrew:open-artifact-path',
  GetOpenArtifact: 'unbrew:get-open-artifact',
  ListClasses: 'unbrew:list-classes',
  DecompileClass: 'unbrew:decompile-class',
  DisassembleClass: 'unbrew:disassemble-class',
  GetEngines: 'unbrew:get-engines',
  SetEngine: 'unbrew:set-engine',
  LocateJava: 'unbrew:locate-java',
  RetryJava: 'unbrew:retry-java',
  OpenJdkDownload: 'unbrew:open-jdk-download',
  GetVersion: 'unbrew:get-version',
  ListRecents: 'unbrew:list-recents',
  ClearRecents: 'unbrew:clear-recents',
  WindowControl: 'unbrew:window-control',
} as const;

export const ARTIFACT_EXTENSIONS = ['jar', 'war', 'class', 'apk', 'zip'] as const;

/**
 * Marker carried by the error a decompile/disassemble call rejects with
 * when no Java runtime is available. The renderer matches on it to show
 * the "Java runtime required" modal instead of a generic failure.
 */
export const NO_JRE_ERROR = 'unbrew:no-jre';

export type WindowControlAction = 'minimize' | 'maximize' | 'close';

/**
 * Outcome of the "locate java" flow: the user picked a working launcher,
 * picked something that isn't java, or dismissed the file picker.
 */
export type LocateJavaResult =
  | { status: 'ok'; version: string }
  | { status: 'invalid' }
  | { status: 'canceled' };

/**
 * Outcome of re-running auto-detection ("Try again"): a runtime was
 * found this time, or still none is available.
 */
export type RetryJavaResult =
  | { status: 'ok'; version: string }
  | { status: 'none' };

export type EngineId = 'cfr' | 'procyon' | 'fernflower';

export interface EngineInfo {
  id: EngineId;
  name: string;
  version: string;
  available: boolean;
}

export interface ArtifactInfo {
  path: string;
  name: string;
  classes: string[];
  classCount: number;
}

export interface DecompileResult {
  className: string;
  engine: EngineId;
  source: string;
  timeMs: number;
  fromCache: boolean;
}

export interface RecentArtifact {
  path: string;
  name: string;
  openedAt: number;
  classCount?: number;
}

export function isArtifactPath(filePath: string): boolean {
  const ext = filePath.split('.').pop()?.toLowerCase() ?? '';
  return (ARTIFACT_EXTENSIONS as readonly string[]).includes(ext);
}
