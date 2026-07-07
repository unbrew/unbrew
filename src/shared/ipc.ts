export const IPC = {
  OpenArtifactDialog: 'unbrew:open-artifact-dialog',
  OpenArtifactPath: 'unbrew:open-artifact-path',
  GetVersion: 'unbrew:get-version',
  ListRecents: 'unbrew:list-recents',
  ClearRecents: 'unbrew:clear-recents',
  WindowControl: 'unbrew:window-control',
} as const;

export const ARTIFACT_EXTENSIONS = ['jar', 'war', 'class', 'apk', 'zip'] as const;

export type WindowControlAction = 'minimize' | 'maximize' | 'close';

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
