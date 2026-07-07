import styles from './Titlebar.module.css';

export interface TitlebarProps {
  theme: 'dark' | 'light';
  onSetTheme: (theme: 'dark' | 'light') => void;
}

/**
 * Frameless-window titlebar: draggable strip with macOS-style traffic
 * lights on the left (wired to real window controls) and the theme
 * toggle on the right.
 */
export default function Titlebar({ theme, onSetTheme }: TitlebarProps) {
  return (
    <header className={styles.titlebar}>
      <div className={styles.lights}>
        <button
          className={`${styles.light} ${styles.close}`}
          aria-label="Close"
          onClick={() => window.unbrew.windowControl('close')}
        />
        <button
          className={`${styles.light} ${styles.min}`}
          aria-label="Minimize"
          onClick={() => window.unbrew.windowControl('minimize')}
        />
        <button
          className={`${styles.light} ${styles.max}`}
          aria-label="Maximize"
          onClick={() => window.unbrew.windowControl('maximize')}
        />
      </div>
      <div className={styles.spacer} />
      <div className={styles.actions}>
        <button
          className={`ico ${styles.iconBtn}${theme === 'light' ? ` ${styles.on}` : ''}`}
          title="Light theme"
          onClick={() => onSetTheme('light')}
        >
          light_mode
        </button>
        <button
          className={`ico ${styles.iconBtn}${theme === 'dark' ? ` ${styles.on}` : ''}`}
          title="Dark theme"
          onClick={() => onSetTheme('dark')}
        >
          dark_mode
        </button>
      </div>
    </header>
  );
}
