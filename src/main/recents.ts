import { app } from 'electron';
import fs from 'node:fs';
import path from 'node:path';
import type { RecentArtifact } from '../shared/ipc';

const MAX_RECENTS = 8;

const recentsFile = () => path.join(app.getPath('userData'), 'recents.json');

const saveRecents = (recents: RecentArtifact[]) => {
  fs.writeFileSync(recentsFile(), JSON.stringify(recents, null, 2));
};

export const loadRecents = (): RecentArtifact[] => {
  try {
    const parsed = JSON.parse(fs.readFileSync(recentsFile(), 'utf8'));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

export const clearRecents = () => {
  saveRecents([]);
};

export const recordRecent = (filePath: string, classCount?: number) => {
  const recents = loadRecents().filter((r) => r.path !== filePath);

  recents.unshift({
    path: filePath,
    name: path.basename(filePath),
    openedAt: Date.now(),
    classCount,
  });

  saveRecents(recents.slice(0, MAX_RECENTS));
};
