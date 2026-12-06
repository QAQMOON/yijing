import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { BRAND_NAME, TOOL_NAV, getRandomBrandTagline } from '../data/siteConfig.js';
import { useAccount } from '../hooks/useAccount.js';
import { useTheme } from '../hooks/useTheme.js';
import styles from './Header.module.css';

const THEME_SWATCHES = {
  classic: '#e9dfd0',
  jade: '#dfe6d7',
  apricot: '#f0dfd1',
  pine: '#dce0d4',
  moon: '#dce4e6',
};

export default function Header() {
  const { pathname } = useLocation();
  const tagline = useMemo(() => getRandomBrandTagline(), []);
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [themeToast, setThemeToast] = useState('');
  const { themeId, setThemeId, themes } = useTheme();
  const { account } = useAccount();
  const navRef = useRef(null);
  const pillRef = useRef(null);
  const toastTimerRef = useRef(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 14);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => () => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
  }, []);

  useLayoutEffect(() => {
    const nav = navRef.current;
    const pill = pillRef.current;
    if (!nav || !pill) return undefined;

    const syncPill = () => {
      const activeLink = nav.querySelector(`.${styles.active}`);
      if (!activeLink) {
        pill.style.opacity = '0';
        return;
      }
      pill.style.opacity = '1';
      pill.style.width = `${activeLink.offsetWidth}px`;
      pill.style.transform = `translate3d(${activeLink.offsetLeft}px, 0, 0)`;
    };

    syncPill();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const resizeObserver = new ResizeObserver(syncPill);
    resizeObserver.observe(nav);
    return () => resizeObserver.disconnect();
  }, [pathname]);

  useEffect(() => {
    if (!menuOpen) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [menuOpen]);

  const handleThemeChange = (nextThemeId) => {
    setThemeId(nextThemeId);
    const matched = themes.find((item) => item.id === nextThemeId);
    if (matched) {
      setThemeToast(`纸色已切换 · ${matched.name}`);
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      toastTimerRef.current = setTimeout(() => setThemeToast(''), 1700);
    }
  };

  const renderThemeSelect = (className) => (
    <label className={className}>
      <span
        className={styles.themeSwatch}
        style={{ backgroundColor: THEME_SWATCHES[themeId] || THEME_SWATCHES.classic }}
        aria-hidden="true"
      />
      <span className={styles.themeLabel}>纸色</span>
      <span className={styles.themeSelectWrap}>
        <select
          aria-label="选择背景主题"
          className={styles.themeSelect}
          value={themeId}
          onChange={(event) => handleThemeChange(event.target.value)}
        >
          {themes.map((theme) => (
            <option key={theme.id} value={theme.id}>{theme.name}</option>
          ))}
        </select>
        <span className={styles.themeSelectArrow} aria-hidden="true" />
      </span>
    </label>
  );

  return (
    <>
      <header className={`${styles.header} ${scrolled ? styles.headerScrolled : ''} ${menuOpen ? styles.headerOpen : ''}`}>
        <div className={styles.inner}>
          <NavLink to="/" className={styles.logo} onClick={() => setMenuOpen(false)}>
            <span className={styles.logoSeal} aria-hidden="true">易</span>
            <span className={styles.wordmark}>
              <span className={styles.logoMain}>{BRAND_NAME}</span>
              <span className={styles.logoSub}>{tagline}</span>
            </span>
          </NavLink>
          <nav ref={navRef} className={styles.nav} aria-label="主要导航">
            <span ref={pillRef} className={styles.navPill} aria-hidden="true" />
            {TOOL_NAV.map((item) => (
              <NavLink key={item.to} to={item.to} onClick={() => setMenuOpen(false)} className={({ isActive }) => isActive ? `${styles.link} ${styles.active}` : styles.link}>
                {item.label}
              </NavLink>
            ))}
          </nav>
          <div className={styles.actions}>
            {renderThemeSelect(styles.themeControl)}
            <NavLink
              to="/account"
              onClick={() => setMenuOpen(false)}
              className={({ isActive }) => isActive ? `${styles.accountLink} ${styles.activeAccount}` : styles.accountLink}
            >
              {account ? `${account.credits}积分` : '登录'}
            </NavLink>
            <button
              type="button"
              className={`${styles.menuButton} ${menuOpen ? styles.menuButtonOpen : ''}`}
              aria-label={menuOpen ? '关闭导航' : '打开导航'}
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((value) => !value)}
            >
              <span />
              <span />
            </button>
          </div>
        </div>

        <div className={`${styles.menuOverlay} ${menuOpen ? styles.menuOverlayOpen : ''}`} aria-hidden={!menuOpen}>
          <div className={styles.menuInner}>
            <p className={styles.menuEyebrow}>易解 · 导航</p>
            <nav className={styles.mobileNav} aria-label="移动端导航">
              {TOOL_NAV.map((item, index) => (
                <NavLink key={item.to} to={item.to} style={{ '--menu-index': index }} onClick={() => setMenuOpen(false)}>
                  <span>{String(index + 1).padStart(2, '0')}</span>
                  <strong>{item.label}</strong>
                  <i aria-hidden="true">↗</i>
                </NavLink>
              ))}
            </nav>
            <div className={styles.menuFooter}>
              {renderThemeSelect(styles.mobileThemeControl)}
              <NavLink to="/account" className={styles.mobileAccountLink} onClick={() => setMenuOpen(false)}>
                {account ? `账户余额 ${account.credits} 积分` : '登录账户'}
                <span aria-hidden="true">↗</span>
              </NavLink>
            </div>
          </div>
        </div>
      </header>
      {themeToast && (
        <div className={styles.themeToast} role="status" aria-live="polite">
          <span
            className={styles.themeToastDot}
            style={{ backgroundColor: THEME_SWATCHES[themeId] || THEME_SWATCHES.classic }}
            aria-hidden="true"
          />
          <span>{themeToast}</span>
        </div>
      )}
    </>
  );
}
