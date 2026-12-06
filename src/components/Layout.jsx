import { lazy, Suspense, useEffect, useLayoutEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import Header from './Header.jsx';
import Footer from './Footer.jsx';
import BottomNav from './BottomNav.jsx';
import PwaInstallPrompt from './PwaInstallPrompt.jsx';
import RouteTransitionBar from './RouteTransitionBar.jsx';
import styles from './Layout.module.css';

const MotionOrnaments = lazy(() => import('./MotionOrnaments.jsx'));

function ScrollToTop() {
  const { pathname } = useLocation();

  useLayoutEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [pathname]);

  return null;
}

export default function Layout({ children }) {
  const { pathname } = useLocation();
  const mainRef = useRef(null);
  const isZiweiResult = pathname === '/ziwei/chart';
  const isCompactChartRoute = pathname === '/liuyao'
    || pathname === '/daliuren'
    || pathname === '/qimen'
    || pathname === '/daliuren/display'
    || pathname === '/qimen/display'
    || pathname.startsWith('/liuyao/reading/');
  const isChartResult = pathname === '/bazi/result'
    || isZiweiResult
    || pathname === '/daliuren/display'
    || pathname === '/qimen/display'
    || pathname.startsWith('/liuyao/reading/');
  const useQuietTransition = isCompactChartRoute || isChartResult;

  useEffect(() => {
    const root = mainRef.current;
    if (!root) return undefined;

    const prefersReducedMotion = typeof window !== 'undefined'
      && typeof window.matchMedia === 'function'
      && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const skipReveal = isCompactChartRoute || prefersReducedMotion || typeof IntersectionObserver === 'undefined';
    const observed = new WeakSet();

    const observer = skipReveal
      ? null
      : new IntersectionObserver((entries) => {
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

    const registerElement = (element) => {
      if (element.closest('[data-reveal-skip]')) return;
      const semanticParent = element.parentElement?.closest('section, article, form');
      if (semanticParent && root.contains(semanticParent)) return;
      if (observed.has(element)) return;
      observed.add(element);
      if (skipReveal) {
        element.dataset.reveal = 'visible';
        return;
      }
      if (element.dataset.reveal === 'visible') return;
      element.dataset.reveal = 'pending';
      observer.observe(element);
    };

    const registerIn = (container) => {
      if (container.matches?.('section, article, form')) {
        registerElement(container);
      }
      container.querySelectorAll?.('section, article, form').forEach(registerElement);
    };

    registerIn(root);

    const mutations = new MutationObserver((records) => {
      for (const record of records) {
        for (const node of record.addedNodes) {
          if (node.nodeType === 1) {
            registerIn(node);
          }
        }
      }
    });
    mutations.observe(root, { childList: true, subtree: true });

    return () => {
      mutations.disconnect();
      observer?.disconnect();
    };
  }, [pathname, isCompactChartRoute]);

  return (
    <div className={styles.layout}>
      <ScrollToTop />
      <RouteTransitionBar />
      <Suspense fallback={null}>
        <MotionOrnaments />
      </Suspense>
      <a className={styles.skipLink} href="#main-content">跳到主要内容</a>
      <Header />
      <main
        id="main-content"
        ref={mainRef}
        className={`${styles.main} ${isChartResult ? styles.chartResultMain : ''} ${isCompactChartRoute ? styles.compactChartMain : ''} ${isZiweiResult ? styles.ziweiResultMain : ''}`}
      >
        <div key={pathname} className={useQuietTransition ? styles.pageStageQuiet : styles.pageStage}>
          {children}
        </div>
      </main>
      <Footer />
      <PwaInstallPrompt />
      <BottomNav />
    </div>
  );
}
