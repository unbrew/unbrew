import styles from './Dropzone.module.css';

const supportedExtensions = ['.jar', '.war', '.class', '.apk', '.zip'];

export interface DropzoneProps {
  dragging: boolean;
  onBrowse: () => void;
}

/**
 * The dashed drop target on the Welcome screen. Purely presentational —
 * the actual drag-and-drop events are handled at the window level by the
 * parent, which passes the resulting `dragging` state down.
 */
export default function Dropzone({ dragging, onBrowse }: DropzoneProps) {
  return (
    <button
      type="button"
      className={`${styles.dropzone}${dragging ? ` ${styles.dragging}` : ''}`}
      onClick={onBrowse}
    >
      <span className={`ico ${styles.icon}`}>
        {dragging ? 'download' : 'deployed_code'}
      </span>
      <div className={styles.title}>
        {dragging ? 'Release to decompile' : 'Drop a JAR to decompile'}
      </div>
      <div className={styles.sub}>
        or <span className={styles.browse}>click to browse</span> your machine
      </div>
      <div className={styles.chips}>
        {supportedExtensions.map((chip) => (
          <span key={chip} className={styles.chip}>
            {chip}
          </span>
        ))}
      </div>
    </button>
  );
}
