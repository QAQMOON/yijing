import { lazy, Suspense, useEffect, useRef } from 'react';
import Header from './Header.jsx';
import Footer from './Footer.jsx';
import BottomNav from './BottomNav.jsx';
import PwaInstallPrompt from './PwaInstallPrompt.jsx';
import styles from './Layout.module.css';

const MotionOrnaments = lazy(() => import('./MotionOrnaments.jsx'));

export default function Layout({ children }) {
  const mainRef = useRef(null);

  useEffect(() => {
    const root = mainRef.current;
    if (!root || typeof IntersectionObserver === 'undefined') return undefined;

    const observed = new WeakSet();
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.dataset.reveal = 'visible';
          observer.unobserve(entry.target);
        }
      });
    }, {
      rootMargin: '0px 0px -8% 0px',
      threshold: 0.08,
    });

    const register = () => {
      root.querySelectorAll('section, article, form').forEach((element) => {
        if (element.closest('[data-reveal-skip]')) return;
        const semanticParent = element.parentElement?.closest('section, article, form');
        if (semanticParent && root.contains(semanticParent)) return;
        if (observed.has(element)) return;
        observed.add(element);
        element.dataset.reveal = 'pending';
        observer.observe(element);
      });
    };

    register();
    const mutations = new MutationObserver(register);
    mutations.observe(root, { childList: true, subtree: true });

    return () => {
      mutations.disconnect();
      observer.disconnect();
    };
  }, []);

  return (
    <div className={styles.layout}>
      <Suspense fallback={null}>
        <MotionOrnaments />
      </Suspense>
      <a className={styles.skipLink} href="#main-content">跳到主要内容</a>
      <Header />
      <main id="main-content" ref={mainRef} className={styles.main}>{children}</main>
      <Footer />
      <PwaInstallPrompt />
      <BottomNav />
    </div>
  );
}
