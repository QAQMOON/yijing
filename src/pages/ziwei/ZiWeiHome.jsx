import { useMemo, useState } from 'react';
import Seo from '../../components/Seo.jsx';
import { useNavigate } from 'react-router-dom';
import styles from './ZiWeiHome.module.css';
import { getLunarLeapMonth, getLunarMonthDays } from '../../utils/ziweiCalc.js';
import { getDatePartsInTimeZone } from '../../utils/dateTime.js';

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

export default function ZiWeiHome() {
  const navigate = useNavigate();
  const defaults = useMemo(() => currentParts(), []);
  const [form, setForm] = useState({
    ...defaults,
    calendar: 'solar',
    gender: 'male',
    astroType: 'heaven',
    isLeapMonth: false,
    fixLeap: true,
  });
  const dayOptions = useMemo(
    () => range(1, form.calendar === 'lunar'
      ? getLunarMonthDays(form.year, form.month, form.isLeapMonth)
      : daysInMonth(form.year, form.month)),
    [form.calendar, form.year, form.month, form.isLeapMonth],
  );
  const hasLeapMonth = form.calendar === 'lunar'
    && getLunarLeapMonth(form.year) === Number(form.month);

  const update = (field, value) => setForm((prev) => {
    const parsed = typeof value === 'boolean' ? value : Number(value);
    const next = { ...prev, [field]: Number.isNaN(parsed) ? value : parsed };
    if (next.isLeapMonth && getLunarLeapMonth(next.year) !== Number(next.month)) next.isLeapMonth = false;
    const maxDay = next.calendar === 'lunar'
      ? getLunarMonthDays(next.year, next.month, next.isLeapMonth)
      : daysInMonth(next.year, next.month);
    return { ...next, day: Math.min(next.day, Math.max(1, maxDay)) };
  });

  const buildParams = (parts, mode) => new URLSearchParams({
    calendar: parts.calendar,
    year: parts.year,
    month: parts.month,
    day: parts.day,
    hour: parts.hour,
    minute: parts.minute,
    gender: parts.gender,
    astroType: parts.astroType,
    isLeapMonth: String(parts.calendar === 'lunar' && parts.isLeapMonth),
    fixLeap: String(parts.fixLeap),
    mode,
  });

  const submit = (event) => {
    event.preventDefault();
    navigate(`/ziwei/chart?${buildParams(form, 'custom').toString()}`);
  };

  const useCurrentTime = () => {
    const now = currentParts();
    navigate(`/ziwei/chart?${buildParams({ ...form, ...now, calendar: 'solar' }, 'now').toString()}`);
  };

  return (
    <div className={styles.page}>
      <Seo
        title="紫微斗数排盘 · 十二宫与星曜四化 · 易解"
        description="易解紫微斗数工具支持阳历或农历生日、男女命、天盘地盘人盘与闰月修正，生成十二宫星曜排盘。"
        path="/ziwei"
      />
      <section className={styles.hero}>
        <h1 className={styles.title}>紫微斗数</h1>
        <p className={styles.subtitle}>十二宫垣 · 星曜四化</p>
        <div className={styles.divider} />
        <p className={styles.desc}>
          紫微斗数以出生年月日时安命身十二宫，布紫微天府诸星，参四化、大限、流年。
          此处以开源排盘库为算法底座，输出适合检阅的命盘格局。
        </p>
      </section>

      <form className={styles.panel} onSubmit={submit}>
        <div className={styles.panelTitle}>紫微排盘信息</div>

        <div className={styles.methodRow}>
          <span className={styles.rowLabel}>历法与性别</span>
          <div className={styles.radioGrid}>
            <label className={styles.radioItem}>
              <input type="radio" name="calendar" value="solar" checked={form.calendar === 'solar'} onChange={(event) => update('calendar', event.target.value)} />
              <span>阳历生日</span>
            </label>
            <label className={styles.radioItem}>
              <input type="radio" name="calendar" value="lunar" checked={form.calendar === 'lunar'} onChange={(event) => update('calendar', event.target.value)} />
              <span>农历生日</span>
            </label>
            <label className={styles.radioItem}>
              <input type="radio" name="gender" value="male" checked={form.gender === 'male'} onChange={(event) => update('gender', event.target.value)} />
              <span>男命</span>
            </label>
            <label className={styles.radioItem}>
              <input type="radio" name="gender" value="female" checked={form.gender === 'female'} onChange={(event) => update('gender', event.target.value)} />
              <span>女命</span>
            </label>
          </div>
        </div>

        <div className={styles.timeRow}>
          <span className={styles.rowLabel}>{form.calendar === 'lunar' ? '农历时间' : '阳历时间'}</span>
          <label>
            <select className={styles.yearSelect} value={form.year} onChange={(event) => update('year', event.target.value)}>
              {range(defaults.year - 90, defaults.year + 5).map((year) => <option key={year} value={year}>{year}</option>)}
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

        <div className={styles.methodRow}>
          <span className={styles.rowLabel}>盘式与闰月</span>
          <div className={styles.radioGrid}>
            <label className={styles.radioItem}>
              <input type="radio" name="astroType" value="heaven" checked={form.astroType === 'heaven'} onChange={(event) => update('astroType', event.target.value)} />
              <span>天盘</span>
            </label>
            <label className={styles.radioItem}>
              <input type="radio" name="astroType" value="earth" checked={form.astroType === 'earth'} onChange={(event) => update('astroType', event.target.value)} />
              <span>地盘</span>
            </label>
            <label className={styles.radioItem}>
              <input type="radio" name="astroType" value="human" checked={form.astroType === 'human'} onChange={(event) => update('astroType', event.target.value)} />
              <span>人盘</span>
            </label>
            <label className={`${styles.radioItem} ${hasLeapMonth ? '' : styles.disabled}`}>
              <input type="checkbox" checked={form.calendar === 'lunar' && form.isLeapMonth} disabled={!hasLeapMonth} onChange={(event) => update('isLeapMonth', event.target.checked)} />
              <span>闰月</span>
            </label>
            <label className={styles.radioItem}>
              <input type="checkbox" checked={form.fixLeap} onChange={(event) => update('fixLeap', event.target.checked)} />
              <span>闰月修正</span>
            </label>
          </div>
        </div>

        <div className={styles.actions}>
          <button type="submit" className={styles.btn}>紫微斗数排盘</button>
          <button type="button" className={styles.btnOutline} onClick={useCurrentTime}>当前时间起盘</button>
        </div>
      </form>
    </div>
  );
}
