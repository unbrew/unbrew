import { recordRecent } from './recents';

export const openArtifact = (filePath: string) => {
  recordRecent(filePath);

  // Only log for now until we actually set up the logic for it
  console.log(`[unbrew] artifact selected: ${filePath}`);
};
