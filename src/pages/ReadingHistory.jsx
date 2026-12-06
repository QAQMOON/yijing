import { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import Seo from '../components/Seo.jsx';
import { useReadingHistory } from '../hooks/useReadingHistory.js';
import { HEXAGRAMS } from '../data/hexagrams.js';
import { getHexagramFullName } from '../utils/liuyaoMeta.js';
import styles from './ReadingHistory.module.css';

const FILTER_OPTIONS = [
  { value: 'all', label: '全部' },
  { value: 'daily', label: '每日一卦' },
  { value: 'liuyao', label: '六爻' },
  { value: 'bazi', label: '八字' },
  { value: 'ziwei', label: '紫微' },
  { value: 'daliuren', label: '大六壬' },
  { value: 'qimen', label: '奇门' },
];

const TYPE_LABELS = {
  daily: '每日一卦',
  coin: '六爻',
  liuyao: '六爻',
  bazi: '八字',
  ziwei: '紫微',
  daliuren: '大六壬',
  qimen: '奇门',
};

function normalizeCategory(type) {
  if (type === 'coin' || type === 'liuyao') return 'liuyao';
  return TYPE_LABELS[type] ? type : 'liuyao';
}

export default function ReadingHistory() {
  const { readings, deleteReading, updateNote, exportJSON, importJSON } = useReadingHistory();
  const fileRef = useRef(null);
  const [message, setMessage] = useState('');
  const [filter, setFilter] = useState('all');
  const [query, setQuery] = useState('');

  const filteredReadings = useMemo(() => {
    const keyword = query.trim().toLowerCase();
    return readings.filter((reading) => {
      if (filter !== 'all' && normalizeCategory(reading.type) !== filter) return false;
      if (!keyword) return true;
      const hex = reading.hexagramId ? HEXAGRAMS.find((h) => h.id === reading.hexagramId) : null;
      const hay = [
        reading.title,
        reading.summary,
        reading.note,
        reading.date,
        hex ? getHexagramFullName(hex) : '',
        TYPE_LABELS[reading.type],
      ].filter(Boolean).join(' ').toLowerCase();
      return hay.includes(keyword);
    });
  }, [readings, filter, query]);

  const handleImport = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const count = await importJSON(file);
      setMessage(`成功导入 ${count} 条记录`);
    } catch {
      setMessage('文件格式错误，请选择易解导出的 JSON 备份。');
    }
    e.target.value = '';
  };

  return (
    <div className={styles.page}>
      <Seo
        title="我的卦历 · 本地排盘记录 · 易解"
        description="易解卦历在浏览器本地保存每日一卦与六爻、八字、紫微、大六壬、奇门排盘记录，支持分类筛选、搜索笔记与导入导出备份。"
        path="/history"
      />
      <div className={styles.header}>
        <h1 className={styles.title}>我的卦历</h1>
        <p className={styles.subtitle}>五术排盘记录 · 日积月累</p>
      </div>
      <div className={styles.divider} />

      {readings.length === 0 ? (
        <div className={styles.empty}>
          <p className={styles.emptyIcon}>☷</p>
          <p>尚无排盘记录</p>
          <p className={styles.emptyHint}>在首页每日一卦，或任意六爻、八字、紫微、大六壬、奇门排盘结果页点击「保存到卦历」即可归档于此</p>
          <Link to="/liuyao" className={styles.emptyBtn}>去起一卦 →</Link>
        </div>
      ) : (
        <>
          <div className={styles.controls}>
            <div className={styles.filterBar} role="tablist" aria-label="按术数筛选">
              {FILTER_OPTIONS.map((item) => (
                <button
                  key={item.value}
                  type="button"
                  role="tab"
                  aria-selected={filter === item.value}
                  className={`${styles.filterBtn} ${filter === item.value ? styles.filterActive : ''}`}
                  onClick={() => setFilter(item.value)}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <div className={styles.toolbar}>
              <input
                type="search"
                className={styles.searchInput}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="搜索卦名、盘面或笔记..."
                aria-label="搜索卦历记录"
              />
              <button type="button" className={styles.toolBtn} onClick={exportJSON}>导出备份</button>
              <button type="button" className={styles.toolBtn} onClick={() => fileRef.current?.click()}>导入恢复</button>
              <input ref={fileRef} type="file" accept=".json" style={{ display: 'none' }} onChange={handleImport} />
            </div>
          </div>

          {message && <p className={styles.message} role="status">{message}</p>}

          {filteredReadings.length === 0 ? (
            <div className={styles.emptyFiltered}>
              <p>当前筛选条件下暂无匹配的排盘记录</p>
            </div>
          ) : (
            <div className={styles.list}>
              {filteredReadings.map((reading) => {
                const hex = reading.hexagramId ? HEXAGRAMS.find((h) => h.id === reading.hexagramId) : null;
                const displayTitle = reading.title || (hex ? getHexagramFullName(hex) : `第${reading.hexagramId || 1}卦`);
                const targetUrl = reading.url || (reading.hexagramId ? `/liuyao/hexagram/${reading.hexagramId}` : '/liuyao');
                const badgeLabel = TYPE_LABELS[reading.type] || '排盘';

                return (
                  <div key={reading.id} className={styles.item}>
                    <div className={styles.itemLeft}>
                      <span className={styles.date}>{reading.date}</span>
                      <span className={styles.type}>{badgeLabel}</span>
                      <div className={styles.itemMain}>
                        <Link to={targetUrl} className={styles.hexName}>
                          {displayTitle}
                        </Link>
                        {reading.summary && <p className={styles.summary}>{reading.summary}</p>}
                      </div>
                    </div>
                    <div className={styles.itemRight}>
                      <input
                        type="text"
                        className={styles.noteInput}
                        placeholder="添加笔记..."
                        defaultValue={reading.note || ''}
                        onBlur={(e) => updateNote(reading.id, e.target.value)}
                      />
                      <button type="button" className={styles.delBtn} onClick={() => deleteReading(reading.id)} title="删除" aria-label="删除此条记录">
                        ×
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}
