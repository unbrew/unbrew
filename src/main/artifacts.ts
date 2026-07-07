import type { ArtifactInfo } from '../shared/ipc';
import type { DecompileSession } from './decompiler/session';
import { recordRecent } from './recents';

/**
 * Opens an artifact into the decompile session: indexes its classes,
 * records it (with its class count) in the recents store.
 */
export const openArtifact = (session: DecompileSession, filePath: string): ArtifactInfo => {
  const artifact = session.open(filePath);
  recordRecent(artifact.path, artifact.classCount);
  return artifact;
};
