import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useReadingHistory } from '../hooks/useReadingHistory.js';
import styles from './ChartShareBar.module.css';

async function copyToClipboard(text) {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();
  document.execCommand('copy');
  document.body.removeChild(textarea);
}

export default function ChartShareBar({
  summaryText,
  saveEntry,
  showSave = true,
}) {
  const location = useLocation();
  const { saveReading } = useReadingHistory();
  const [feedback, setFeedback] = useState('');
  const [saved, setSaved] = useState(false);
  const timerRef = useRef(null);

  useEffect(() => () => {
    if (timerRef.current) clearTimeout(timerRef.current);
  }, []);

  const flash = (msg) => {
    setFeedback(msg);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setFeedback(''), 2200);
  };

  const handleCopySummary = async () => {
    try {
      await copyToClipboard(summaryText);
      flash('已复制纯文本盘面摘要');
    } catch {
      flash('复制失败，请手动选中复制');
    }
  };

  const handleCopyLink = async () => {
    try {
      const shareUrl = typeof window !== 'undefined'
        ? window.location.href
        : `${location.pathname}${location.search}`;
      await copyToClipboard(shareUrl);
      flash('已复制盘面直达链接');
    } catch {
      flash('复制链接失败');
    }
  };

  const handleSave = () => {
    if (!saveEntry || saved) return;
    saveReading({
      url: `${location.pathname}${location.search}`,
      ...saveEntry,
    });
    setSaved(true);
    flash('已保存到我的卦历');
  };

  return (
    <div className={styles.bar} aria-label="盘面快捷操作">
      <div className={styles.actions}>
        <button type="button" className={styles.btn} onClick={handleCopySummary}>
          复制盘面摘要
        </button>
        <button type="button" className={styles.btn} onClick={handleCopyLink}>
          复制分享链接
        </button>
        {showSave && saveEntry && (
          saved ? (
            <Link to="/history" className={`${styles.btn} ${styles.btnSaved}`}>
              已存至卦历 · 去查看 ↗
            </Link>
          ) : (
            <button type="button" className={`${styles.btn} ${styles.btnAccent}`} onClick={handleSave}>
              保存到卦历
            </button>
          )
        )}
      </div>
      {feedback && <span className={styles.status} role="status" aria-live="polite">{feedback}</span>}
    </div>
  );
}
