import { useMemo, useState } from 'react';
import Seo from '../../components/Seo.jsx';
import { useNavigate } from 'react-router-dom';
import { getDatePartsInTimeZone, toChinaDateTimeInputValue } from '../../utils/dateTime.js';
import styles from './QiMenHome.module.css';

function currentParts() {
  const now = new Date();
  const parts = getDatePartsInTimeZone(now, 'Asia/Shanghai');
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

function toParamDate(form) {
  return [
    form.year,
    String(form.month).padStart(2, '0'),
    String(form.day).padStart(2, '0'),
  ].join('-') + `T${String(form.hour).padStart(2, '0')}:${String(form.minute).padStart(2, '0')}`;
}

export default function QiMenHome() {
  const navigate = useNavigate();
  const defaults = useMemo(() => currentParts(), []);
  const [form, setForm] = useState(defaults);

  const dayOptions = useMemo(() => range(1, daysInMonth(form.year, form.month)), [form.year, form.month]);

  const update = (field, value) => setForm((prev) => {
    const numericValue = Number(value);
    const next = { ...prev, [field]: Number.isNaN(numericValue) ? value : numericValue };
    const maxDay = daysInMonth(next.year, next.month);
    return { ...next, day: Math.min(next.day, maxDay) };
  });

  const submit = (event) => {
    event.preventDefault();
    const params = new URLSearchParams({
      dt: toParamDate(form),
      mode: 'custom',
    });
    navigate(`/qimen/display?${params.toString()}`);
  };

  const useCurrentTime = () => {
    const nowValue = toChinaDateTimeInputValue(new Date());
    const params = new URLSearchParams({
      dt: nowValue,
      mode: 'now',
    });
    navigate(`/qimen/display?${params.toString()}`);
  };

  return (
    <div className={styles.page}>
      <Seo
        title="奇门遁甲排盘 · 八门九星九宫 · 易解"
        description="易解奇门遁甲工具按公历时间以时家转盘（拆补法）排九宫盘，展示阴阳遁、局数、八门、九星、八神与天地盘三奇六仪。"
        path="/qimen"
      />
      <h1 className={styles.title}>奇门遁甲</h1>
      <p className={styles.subtitle}>八门九星 · 择时定方</p>
      <div className={styles.divider} />
      <p className={styles.desc}>
        奇门遁甲，三式之一。以洛书九宫为基，排八门、布九星、转八神、推三奇六仪。
        阳遁阴遁各九局，共十八局。定方位，择时机，趋吉避凶，运筹帷幄。
      </p>
      <p className={styles.desc}>
        当前采用时家转盘（拆补法，中五寄坤二），按公历北京时间（UTC+8）起局。飞盘、按四柱起局与超接置闰暂未开放选择。
      </p>

      <form className={styles.panel} onSubmit={submit}>
        <div className={styles.panelTitle}>奇门遁甲起局信息</div>

        <div className={styles.timeLine}>
          <span className={styles.rowLabel}>公历时间</span>
          <label><select className={styles.yearSelect} value={form.year} onChange={(event) => update('year', event.target.value)}>{range(defaults.year - 5, defaults.year + 5).map((year) => <option key={year} value={year}>{year}</option>)}</select> 年</label>
          <label><select value={form.month} onChange={(event) => update('month', event.target.value)}>{range(1, 12).map((month) => <option key={month} value={month}>{month}</option>)}</select> 月</label>
          <label><select value={form.day} onChange={(event) => update('day', event.target.value)}>{dayOptions.map((day) => <option key={day} value={day}>{day}</option>)}</select> 日</label>
          <label><select value={form.hour} onChange={(event) => update('hour', event.target.value)}>{range(0, 23).map((hour) => <option key={hour} value={hour}>{hour}</option>)}</select> 时</label>
          <label><select value={form.minute} onChange={(event) => update('minute', event.target.value)}>{range(0, 59).map((minute) => <option key={minute} value={minute}>{minute}</option>)}</select> 分</label>
        </div>

        <div className={styles.actions}>
          <button type="submit" className={styles.btn}>奇门遁甲起局</button>
          <button type="button" className={styles.btnOutline} onClick={useCurrentTime}>当前时间起局</button>
        </div>
      </form>
    </div>
  );
}
