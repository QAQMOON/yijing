'use client';

import { motion, useReducedMotion, useScroll } from 'motion/react';
import styles from './ScrollProgress.module.css';

export default function ScrollProgress() {
  const { scrollYProgress } = useScroll();
  const prefersReduced = useReducedMotion();

  if (prefersReduced) return null;

  return (
    <motion.div
      className={styles.progress}
      style={{ scaleX: scrollYProgress }}
      aria-hidden="true"
    />
  );
}
