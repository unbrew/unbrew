import { useState } from 'react';
import styles from './JavaRequiredModal.module.css';

export interface JavaRequiredModalProps {
  /** Called after the user locates a working java launcher. */
  onResolved: (version: string) => void;
  /** Called when the user dismisses the modal without resolving. */
  onClose: () => void;
}

/**
 * In-app replacement for the native "no Java" dialog: explains that a
 * runtime is needed and offers to locate a launcher or open the JDK
 * download page. The file picker itself is still native (invoked in the
 * main process); this component owns everything the user reads.
 *
 * Shown when a decompile/disassemble rejects with the NO_JRE marker.
 */
export default function JavaRequiredModal({
  onResolved,
  onClose,
}: JavaRequiredModalProps) {
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const locate = async () => {
    setBusy(true);
    setMessage(null);
    try {
      const result = await window.unbrew.locateJava();
      if (result.status === 'ok') {
        onResolved(result.version);
      } else if (result.status === 'invalid') {
        setMessage(
          "That file didn't run as java. Pick the java executable inside a JDK's bin folder.",
        );
      }
      // 'canceled' — leave the modal as it was.
    } finally {
      setBusy(false);
    }
  };

  const retry = async () => {
    setBusy(true);
    setMessage(null);
    try {
      const result = await window.unbrew.retryJava();
      if (result.status === 'ok') {
        onResolved(result.version);
      } else {
        setMessage('Still no Java runtime found. Install a JDK, then try again.');
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div
        className={styles.panel}
        role="dialog"
        aria-modal="true"
        aria-label="Java runtime required"
        onClick={(e) => e.stopPropagation()}
      >
        <div className={styles.header}>
          <span className={`ico ${styles.warnIcon}`}>warning</span>
          <div>
            <div className={styles.title}>Java runtime required</div>
            <div className={styles.detail}>
              unbrew needs a Java runtime to decompile. None was found on this
              machine — locate a java launcher yourself, or install a JDK
              (Temurin is a good default) and try again.
            </div>
          </div>
        </div>

        {message && <div className={styles.error}>{message}</div>}

        <div className={styles.actions}>
          <button className={styles.action} onClick={locate} disabled={busy}>
            <span className={`ico ${styles.actionIcon}`}>folder_open</span>
            <span>Locate java&hellip;</span>
          </button>
          <button
            className={styles.action}
            onClick={() => window.unbrew.openJdkDownload()}
            disabled={busy}
          >
            <span className={`ico ${styles.actionIcon}`}>download</span>
            <span>Get a JDK</span>
          </button>
        </div>

        <div className={styles.footer}>
          <button className={styles.cancel} onClick={onClose} disabled={busy}>
            Cancel
          </button>
          <button className={styles.retry} onClick={retry} disabled={busy}>
            {busy ? 'Checking…' : 'Try again'}
          </button>
        </div>
      </div>
    </div>
  );
}
