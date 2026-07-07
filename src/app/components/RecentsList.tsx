import type { RecentArtifact } from '../../shared/ipc';
import { relativeTime } from '../utils/relative-time';
import styles from './RecentsList.module.css';

function parentDir(filePath: string): string {
  const normalized = filePath.replace(/\\/g, '/');
  return normalized.slice(0, normalized.lastIndexOf('/')) || normalized;
}

export interface RecentsListProps {
  recents: RecentArtifact[];
  onOpen: (recent: RecentArtifact) => void;
  onClear: () => void;
}

/**
 * The RECENT section of the Welcome screen: one row per previously opened
 * artifact (badge, name, optional class count, parent directory, relative
 * time), plus the Clear action. Renders nothing when there are no entries.
 */
export default function RecentsList({ recents, onOpen, onClear }: RecentsListProps) {
  if (recents.length === 0) {
    return null;
  }

  return (
    <section className={styles.recents}>
      <div className={styles.header}>
        <span className={styles.label}>RECENT</span>
        <button className={styles.clear} onClick={onClear}>
          Clear
        </button>
      </div>
      {recents.map((recent) => (
        <button key={recent.path} className={styles.recent} onClick={() => onOpen(recent)}>
          <span className={styles.badge}>
            <span className={`ico ${styles.badgeIcon}`}>deployed_code</span>
          </span>
          <span className={styles.info}>
            <span className={styles.title}>
              <span className={styles.name}>{recent.name}</span>
              {recent.classCount !== undefined && (
                <span className={styles.classes}>
                  {recent.classCount.toLocaleString()} classes
                </span>
              )}
            </span>
            <span className={styles.path}>{parentDir(recent.path)}</span>
          </span>
          <span className={styles.when}>{relativeTime(recent.openedAt)}</span>
        </button>
      ))}
    </section>
  );
}
