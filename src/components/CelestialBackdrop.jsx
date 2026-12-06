import { useEffect, useRef } from 'react';
import { motionConfig } from '../lib/motion.js';
import styles from './CelestialBackdrop.module.css';

const TRIGRAMS = ['乾', '兑', '离', '震', '巽', '坎', '艮', '坤'];

export default function CelestialBackdrop() {
  const compassRef = useRef(null);

  useEffect(() => {
    const node = compassRef.current;
    if (!node || !motionConfig.shouldAnimate()) return undefined;

    let frame = 0;
    const sync = () => {
      frame = 0;
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const progress = Math.min(1, Math.max(0, window.scrollY / maxScroll));
      const rotate = progress * 52;
      const drift = -20 + progress * 66;
      node.style.transform = `translate3d(0, ${drift.toFixed(1)}px, 0) rotate(${rotate.toFixed(2)}deg)`;
    };

    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(sync);
    };

    sync();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  return (
    <div className={styles.backdrop} aria-hidden="true">
      <div className={styles.inkWash} />
      <div ref={compassRef} className={styles.compass}>
        <div className={styles.compassRays} />
        <div className={styles.compassCore}>
          <span>太极</span>
          <strong>易</strong>
        </div>
        {TRIGRAMS.map((trigram, index) => (
          <span
            key={trigram}
            className={styles.trigram}
            style={{ '--trigram-index': index }}
          >
            {trigram}
          </span>
        ))}
      </div>
      <div className={styles.cloudBand} />
      <div className={styles.sideScript}>观象 · 察变 · 明时</div>
    </div>
  );
}
