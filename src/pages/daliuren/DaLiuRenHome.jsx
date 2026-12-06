import { useMemo, useState } from 'react';
import Seo from '../../components/Seo.jsx';
import { useNavigate } from 'react-router-dom';
import { getDatePartsInTimeZone, toChinaDateTimeInputValue } from '../../utils/dateTime.js';
import styles from './DaLiuRenHome.module.css';

const pad = (value) => String(value).padStart(2, '0');

function currentParts() {
  const parts = getDatePartsInTimeZone(new Date(), 'Asia/Shanghai');
  return {
    year: parts.year,
    month: parts.month,
    day: parts.day,
    hour: parts.hour,
    minute: parts.minute,
  };
}

function range(start, end) {
  return Array.from({ length: end - start + 1 }, (_, index) => start + index);
}

function daysInMonth(year, month) {
  return new Date(year, month, 0).getDate();
}

export default function DaLiuRenHome() {
  const navigate = useNavigate();
  const defaults = useMemo(() => currentParts(), []);
  const [form, setForm] = useState(defaults);
  const dayOptions = useMemo(() => range(1, daysInMonth(form.year, form.month)), [form.year, form.month]);

  const update = (field, value) => setForm((prev) => {
    const next = { ...prev, [field]: Number(value) };
    const maxDay = daysInMonth(next.year, next.month);
    return { ...next, day: Math.min(next.day, maxDay) };
  });

  const submitCustom = (event) => {
    event.preventDefault();
    const dt = `${form.year}-${pad(form.month)}-${pad(form.day)}T${pad(form.hour)}:${pad(form.minute)}`;
    navigate(`/daliuren/display?dt=${encodeURIComponent(dt)}&mode=custom`);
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
      <section className={styles.hero}>
        <h1 className={styles.title}>大 六 壬</h1>
        <p className={styles.subtitle}>学习天地盘 · 四课与三传</p>
        <div className={styles.divider} />
        <p className={styles.desc}>
          大六壬以日干支、占时与月将排布天地盘，再依课法取四课和三传。本工具按北京时间（UTC+8）起课，用于学习与盘式演示。
        </p>
      </section>

      <form className={styles.panel} onSubmit={submitCustom}>
        <div className={styles.panelTitle}>大六壬起课信息</div>

        <div className={styles.timeRow}>
          <span className={styles.rowLabel}>公历时间</span>
          <label>
            <select className={styles.yearSelect} value={form.year} onChange={(event) => update('year', event.target.value)}>
              {range(1900, 2100).map((year) => <option key={year} value={year}>{year}</option>)}
            </select>
            年
          </label>
          <label>
            <select value={form.month} onChange={(event) => update('month', event.target.value)}>
              {range(1, 12).map((month) => <option key={month} value={month}>{month}</option>)}
            </select>
            月
          </label>
          <label>
            <select value={form.day} onChange={(event) => update('day', event.target.value)}>
              {dayOptions.map((day) => <option key={day} value={day}>{day}</option>)}
            </select>
            日
          </label>
          <label>
            <select value={form.hour} onChange={(event) => update('hour', event.target.value)}>
              {range(0, 23).map((hour) => <option key={hour} value={hour}>{hour}</option>)}
            </select>
            时
          </label>
          <label>
            <select value={form.minute} onChange={(event) => update('minute', event.target.value)}>
              {range(0, 59).map((minute) => <option key={minute} value={minute}>{minute}</option>)}
            </select>
            分
          </label>
        </div>

        <div className={styles.actions}>
          <button type="button" className={styles.btn} onClick={useCurrentTime}>当前时间起课</button>
          <button type="submit" className={styles.btnOutline}>自定义排盘</button>
        </div>
      </form>

      <div className={styles.notice}>
        <p><strong>学习版排盘：</strong>月将按中气交接，演示天地盘、四课与常见三传取法；特殊课式尚未全部校验。</p>
      </div>
    </div>
  );
}
