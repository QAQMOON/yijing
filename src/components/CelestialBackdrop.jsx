'use client';

import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react';
import { motionConfig } from '../lib/motion.js';
import styles from './CelestialBackdrop.module.css';

const TRIGRAMS = ['乾', '兑', '离', '震', '巽', '坎', '艮', '坤'];

export default function CelestialBackdrop() {
  const prefersReduced = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const rotate = useTransform(scrollYProgress, [0, 1], [0, 52]);
  const drift = useTransform(scrollYProgress, [0, 1], [-20, 46]);
  const canAnimate = !prefersReduced && motionConfig.shouldAnimate();

  return (
    <div className={styles.backdrop} aria-hidden="true">
      <div className={styles.inkWash} />
      <motion.div
        className={styles.compass}
        style={canAnimate ? { rotate, y: drift } : undefined}
      >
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
      </motion.div>
      <div className={styles.cloudBand} />
      <div className={styles.sideScript}>观象 · 察变 · 明时</div>
    </div>
  );
}
