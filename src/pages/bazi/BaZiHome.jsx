import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Seo from '../../components/Seo.jsx';
import { getDatePartsInTimeZone, toDateTimeInputValue } from '../../utils/dateTime.js';
import { getLunarLeapMonth, getLunarMonthDays } from '../../utils/baziCalc.js';
import styles from './BaZiHome.module.css';

const pad = (value) => String(value).padStart(2, '0');
const PLACE_OPTIONS = [
  '北京', '天津', '河北', '山西', '内蒙古', '辽宁', '吉林', '黑龙江',
  '上海', '江苏', '浙江', '安徽', '福建', '江西', '山东', '河南',
  '湖北', '湖南', '广东', '广西', '海南', '重庆', '四川', '贵州',
  '云南', '西藏', '陕西', '甘肃', '青海', '宁夏', '新疆', '香港',
  '澳门', '台湾',
];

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

export default function BaZiHome() {
  const navigate = useNavigate();
  const defaults = useMemo(() => currentParts(), []);
  const [form, setForm] = useState({
    ...defaults,
    gender: 'male',
    calendar: 'solar',
    isLeapMonth: false,
    birthplace: '',
  });

  const hasLeapMonth = form.calendar === 'lunar'
    && getLunarLeapMonth(form.year) === Number(form.month);
  const dayOptions = useMemo(
    () => range(1, form.calendar === 'lunar'
      ? getLunarMonthDays(form.year, form.month, form.isLeapMonth)
      : daysInMonth(form.year, form.month)),
    [form.calendar, form.year, form.month, form.isLeapMonth],
  );

  const update = (field, value) => setForm((prev) => {
    const parsed = typeof value === 'boolean' || field === 'gender' || field === 'calendar' || field === 'birthplace'
      ? value
      : Number(value);
    const next = { ...prev, [field]: parsed };
    if (next.calendar !== 'lunar') next.isLeapMonth = false;
    if (next.isLeapMonth && getLunarLeapMonth(next.year) !== Number(next.month)) next.isLeapMonth = false;
    const maxDay = next.calendar === 'lunar'
      ? getLunarMonthDays(next.year, next.month, next.isLeapMonth)
      : daysInMonth(next.year, next.month);
    return { ...next, day: Math.min(next.day, Math.max(1, maxDay)) };
  });

  const buildCommonParams = () => ({
    gender: form.gender,
    ...(form.birthplace ? { birthplace: form.birthplace } : {}),
  });

  const handleSubmit = (event) => {
    event.preventDefault();
    if (form.calendar === 'lunar') {
      const params = new URLSearchParams({
        calendar: 'lunar',
        ...buildCommonParams(),
        ly: form.year,
        lm: form.month,
        leap: String(form.isLeapMonth && hasLeapMonth),
        ld: form.day,
        lh: form.hour,
        lmin: form.minute,
        mode: 'custom',
      });
      navigate(`/bazi/result?${params.toString()}`);
      return;
    }

    const dt = `${form.year}-${pad(form.month)}-${pad(form.day)}T${pad(form.hour)}:${pad(form.minute)}`;
    const params = new URLSearchParams({
      calendar: 'solar',
      ...buildCommonParams(),
      dt,
      mode: 'custom',
    });
    navigate(`/bazi/result?${params.toString()}`);
  };

  const useCurrentTime = () => {
    const params = new URLSearchParams({
      calendar: 'solar',
      ...buildCommonParams(),
      dt: toDateTimeInputValue(new Date()),
      mode: 'now',
    });
    navigate(`/bazi/result?${params.toString()}`);
  };

  return (
    <div className={styles.page}>
      <Seo
        title="八字排盘 · 四柱十神与大运流年 · 易解"
        description="易解八字排盘支持按公历或农历输入生辰，以节气定年定月，展示四柱、十神、旺衰、纳音、神煞、大运流年与 AI 解读。"
        path="/bazi"
      />
      <section className={styles.hero}>
        <h1 className={styles.title}>八 字</h1>
        <p className={styles.subtitle}>四柱推命 · 十神生克</p>
        <div className={styles.divider} />
        <p className={styles.desc}>
          八字，又称四柱推命。以出生年、月、日、时配以天干地支，共四柱八字。
          日主为我，观十神之生克制化，推大运流年之吉凶，结果页可生成 AI 参考报告。
        </p>
      </section>

      <form className={styles.castPanel} onSubmit={handleSubmit}>
        <div className={styles.panelTitle}>八字排盘信息</div>

        <div className={styles.formGrid}>
          <label className={styles.field}>
            <span>性别</span>
            <select value={form.gender} onChange={(event) => update('gender', event.target.value)}>
              <option value="male">男</option>
              <option value="female">女</option>
            </select>
          </label>

          <label className={styles.field}>
            <span>出生地（真太阳时校正）</span>
            <select value={form.birthplace} onChange={(event) => update('birthplace', event.target.value)}>
              <option value="">待选择位置（按北京时间）</option>
              {PLACE_OPTIONS.map((place) => <option key={place} value={place}>{place}</option>)}
            </select>
          </label>
        </div>

        <div className={styles.timeRow}>
          <span className={styles.rowLabel}>{form.calendar === 'lunar' ? '农历时间' : '公历时间'}</span>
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

        <div className={styles.methodRow}>
          <span className={styles.rowLabel}>历法</span>
          <div className={styles.radioGrid}>
            <label className={styles.radioItem}>
              <input type="radio" name="baziCalendar" value="solar" checked={form.calendar === 'solar'} onChange={(event) => update('calendar', event.target.value)} />
              <span>按公历排盘</span>
            </label>
            <label className={styles.radioItem}>
              <input type="radio" name="baziCalendar" value="lunar" checked={form.calendar === 'lunar'} onChange={(event) => update('calendar', event.target.value)} />
              <span>按农历排盘</span>
            </label>
            {form.calendar === 'lunar' && (
              <label className={`${styles.radioItem} ${!hasLeapMonth ? styles.disabled : ''}`}>
                <input
                  type="checkbox"
                  checked={form.isLeapMonth && hasLeapMonth}
                  disabled={!hasLeapMonth}
                  onChange={(event) => update('isLeapMonth', event.target.checked)}
                />
                <span>闰月</span>
              </label>
            )}
          </div>
        </div>

        <div className={styles.panelActions}>
          <button type="submit" className={styles.primaryBtn}>进入起排</button>
          <button type="button" className={styles.secondaryBtn} onClick={useCurrentTime}>当前时间起排</button>
        </div>
      </form>

      <div className={styles.notice}>
        <p>四柱以节气定年定月，性别用于判定大运顺逆；时间按北京时间（UTC+8）解释，选择出生地可自动做真太阳时校正。</p>
      </div>
    </div>
  );
}
