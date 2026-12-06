import { lazy, Suspense, useEffect, useLayoutEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import Header from './Header.jsx';
import Footer from './Footer.jsx';
import BottomNav from './BottomNav.jsx';
import PwaInstallPrompt from './PwaInstallPrompt.jsx';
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

  useEffect(() => {
    const root = mainRef.current;
    if (!root || typeof IntersectionObserver === 'undefined') return undefined;

    const observed = new WeakSet();
    const skipInitialReveal = root.classList.contains(styles.compactChartMain);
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
        if (skipInitialReveal) {
          element.dataset.reveal = 'visible';
          return;
        }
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
      <ScrollToTop />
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
        {children}
      </main>
      <Footer />
      <PwaInstallPrompt />
      <BottomNav />
    </div>
  );
}
