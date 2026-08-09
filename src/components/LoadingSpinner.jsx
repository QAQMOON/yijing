import styles from './LoadingSpinner.module.css';

export default function LoadingSpinner() {
  return (
    <div className={styles.wrapper} role="status" aria-live="polite">
      <div className={styles.symbol} aria-hidden="true">
        <span />
        <span />
        <span />
      </div>
      <p className={styles.text}>正在理序</p>
    </div>
  );
}
