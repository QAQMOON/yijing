import { useState } from 'react';
import Seo from '../../components/Seo.jsx';
import { useNavigate } from 'react-router-dom';
import { toChinaDateTimeInputValue } from '../../utils/dateTime.js';
import styles from './DaLiuRenHome.module.css';

export default function DaLiuRenHome() {
  const navigate = useNavigate();
  const [dateTime, setDateTime] = useState(toChinaDateTimeInputValue(new Date()));

  const submitCustom = (event) => {
    event.preventDefault();
    navigate(`/daliuren/display?dt=${encodeURIComponent(dateTime)}&mode=custom`);
  };

  const useCurrentTime = () => {
    navigate(`/daliuren/display?dt=${encodeURIComponent(toChinaDateTimeInputValue(new Date()))}&mode=now`);
  };

  return (
    <div className={styles.page}>
      <Seo
        title="大六壬学习版排盘 · 易解"
        description="易解提供学习版大六壬排盘结构演示，按中气取月将并展示天地盘、四课和部分取传规则。"
        path="/daliuren"
      />
      <h1 className={styles.title}>大 六 壬</h1>
      <p className={styles.subtitle}>学习天地盘 · 四课与三传</p>
      <div className={styles.divider} />
      <p className={styles.desc}>
        大六壬以日干支、占时与月将排布天地盘，再依课法取四课和三传。本工具用于学习和盘式演示，部分传统取传规则尚待课例校验。
      </p>
      <p className={styles.desc}>时间输入按北京时间（UTC+8）解释。</p>
      <form className={styles.panel} onSubmit={submitCustom}>
        <button type="button" className={styles.btn} onClick={useCurrentTime}>当前时间起课</button>
        <label className={styles.timeRow}>
          <span>自定义时间</span>
          <input
            type="datetime-local"
            value={dateTime}
            onChange={event => setDateTime(event.target.value)}
            min="1900-01-01T00:00"
            max="2100-12-31T23:59"
          />
        </label>
        <button type="submit" className={styles.btnOutline}>自定义排盘</button>
      </form>
      <div className={styles.notice}>
        <p><strong>学习版排盘：</strong>月将按中气交接，演示天地盘、四课与常见三传取法；特殊课式尚未全部校验。</p>
      </div>
    </div>
  );
}
