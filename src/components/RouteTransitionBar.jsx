import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import styles from './RouteTransitionBar.module.css';

export default function RouteTransitionBar() {
  const { pathname } = useLocation();
  const barRef = useRef(null);
  const isFirstMount = useRef(true);

  useEffect(() => {
    if (isFirstMount.current) {
      isFirstMount.current = false;
      return;
    }
    const node = barRef.current;
    if (!node) return;
    node.classList.remove(styles.active);
    void node.offsetWidth;
    node.classList.add(styles.active);
  }, [pathname]);

  return (
    <div ref={barRef} className={styles.bar} aria-hidden="true">
      <span className={styles.glow} />
    </div>
  );
}
