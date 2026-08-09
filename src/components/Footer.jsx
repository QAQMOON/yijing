import { Link } from 'react-router-dom';
import { BRAND_NAME, FOOTER_NAV } from '../data/siteConfig.js';
import styles from './Footer.module.css';

export default function Footer() {
  return (
    <footer className={styles.footer}>
      <div className={styles.inner}>
        <div className={styles.brandBlock}>
          <span>YIJIE · 易理工具</span>
          <strong>{BRAND_NAME}</strong>
        </div>
        <div className={styles.statement}>
          <p className={styles.text}>易与天地准，故能弥纶天地之道</p>
          <p>先排清楚，再谈判断。传统术数内容仅供文化研究与决策参考。</p>
        </div>
        <div className={styles.footerMeta}>
          <p className={styles.copy}>© {new Date().getFullYear()} {BRAND_NAME} · 卦命合参</p>
          <nav className={styles.links} aria-label="页脚链接">
            {FOOTER_NAV.map((item) => (
              <Link key={item.to} to={item.to}>{item.label}</Link>
            ))}
          </nav>
        </div>
      </div>
    </footer>
  );
}
