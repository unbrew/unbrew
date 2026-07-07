import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { RecentArtifact } from '../shared/ipc';
import Dropzone from './components/Dropzone';
import RecentsList from './components/RecentsList';
import Titlebar from './components/Titlebar';
import { shortcut } from './utils/platform';
import styles from './Welcome.module.css';

interface WelcomeProps {
  theme: 'dark' | 'light';
  onSetTheme: (theme: 'dark' | 'light') => void;
}

export default function Welcome({ theme, onSetTheme }: WelcomeProps) {
  const [version, setVersion] = useState('');
  const [recents, setRecents] = useState<RecentArtifact[]>([]);
  const [dragging, setDragging] = useState(false);
  const dragDepth = useRef(0);

  const refreshRecents = useCallback(() => {
    window.unbrew
      .listRecents()
      .then(setRecents);
  }, []);

  useEffect(() => {
    window.unbrew
      .getVersion()
      .then(setVersion);

    refreshRecents();
  }, [refreshRecents]);

  const browse = useCallback(async () => {
    const opened = await window.unbrew.openArtifactDialog();
    if (!opened) {
      return
    }

    refreshRecents();
  }, [refreshRecents]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'o') {
        e.preventDefault();
        browse();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [browse]);

  const onDragEnter = (e: React.DragEvent) => {
    e.preventDefault();

    dragDepth.current += 1;
    setDragging(true);
  };

  const onDragLeave = (e: React.DragEvent) => {
    e.preventDefault();

    dragDepth.current = Math.max(0, dragDepth.current - 1);
    if (dragDepth.current !== 0) {
      return
    }

    setDragging(false);
  };

  const onDrop = async (e: React.DragEvent) => {
    e.preventDefault();

    // Update the drag state
    dragDepth.current = 0;
    setDragging(false);

    const file = e.dataTransfer.files[0];
    if (!file) {
      return;
    }

    const opened = await window.unbrew.openArtifactPath(
      window.unbrew.getPathForFile(file),
    );

    if (!opened) {
      return
    }

    refreshRecents();
  };

  const openRecent = async (recent: RecentArtifact) => {
    const opened = await window.unbrew.openArtifactPath(recent.path);
    if (!opened) {
      return
    }

    refreshRecents();
  };

  const clearRecents = async () => {
    await window.unbrew.clearRecents();
    setRecents([]);
  };

  return (
    <div
      className={styles.welcome}
      onDragOver={(e) => e.preventDefault()}
      onDragEnter={onDragEnter}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
    >
      <Titlebar theme={theme} onSetTheme={onSetTheme} />

      <div className={`${styles.scroll} ub-scroll`}>
        <div className={styles.column}>
          <section className={styles.hero}>
            <img className={styles.heroIcon} src="/unbrew-icon.svg" alt="unbrew" />
            <div className={styles.heroName}>unbrew</div>
            <div className={styles.heroTagline}>Decompile any JAR back to readable Java.</div>
          </section>

          <Dropzone dragging={dragging} onBrowse={browse} />
          <RecentsList recents={recents} onOpen={openRecent} onClear={clearRecents} />
        </div>
      </div>

      <footer className={styles.footer}>
        <span className={styles.hint}>
          Open <kbd>{shortcut('O')}</kbd>
        </span>
        <span className={styles.hint}>
          Commands <kbd>{shortcut('K')}</kbd>
        </span>
        <span className={styles.version}>unbrew {version} · open source</span>
      </footer>
    </div>
  );
}

