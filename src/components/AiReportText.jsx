import { useState } from 'react';
import styles from './AiReadingPanel.module.css';

const HIGHLIGHT_SECTIONS = new Set(['结论', '行动建议', '风险提醒', '合参依据']);

function parseParagraph(paragraph) {
  const match = paragraph.trim().match(/^【([^】]{1,16})】([\s\S]*)$/);
  if (!match) return { heading: '', body: paragraph };
  return {
    heading: match[1].trim(),
    body: match[2].trim(),
  };
}

export default function AiReportText({ text, showCopy = true, className = '' }) {
  const [copied, setCopied] = useState(false);

  if (!text) return null;

  const paragraphs = String(text)
    .split(/\n{2,}/)
    .map((item) => item.trim())
    .filter(Boolean);

  const handleCopy = async () => {
    if (typeof navigator === 'undefined' || !navigator.clipboard?.writeText) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <article className={`${styles.reportBody} ${className}`.trim()}>
      {showCopy && (
        <div className={styles.reportToolbar}>
          <button type="button" className={styles.copyButton} onClick={handleCopy}>
            {copied ? '已复制全文' : '复制报告'}
          </button>
        </div>
      )}
      {paragraphs.map((paragraph, index) => {
        const { heading, body } = parseParagraph(paragraph);
        const key = `${index}-${paragraph.slice(0, 24)}`;
        if (heading) {
          const isHighlight = HIGHLIGHT_SECTIONS.has(heading);
          return (
            <div key={key} className={`${styles.sectionBlock} ${isHighlight ? styles.sectionHighlight : ''}`}>
              <h3 className={styles.sectionHeading}>【{heading}】</h3>
              {body && <p>{body}</p>}
            </div>
          );
        }
        return <p key={key}>{paragraph}</p>;
      })}
    </article>
  );
}
