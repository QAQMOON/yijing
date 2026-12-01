import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Seo from '../../components/Seo.jsx';
import { getDatePartsInTimeZone, toDateTimeInputValue } from '../../utils/dateTime.js';
import { getLunarLeapMonth, getLunarMonthDays } from '../../utils/baziCalc.js';
import styles from './InputBirthData.module.css';

const pad = (value) => String(value).padStart(2, '0');
const PLACE_OPTIONS = [
  '北京', '天津', '河北', '山西', '内蒙古', '辽宁', '吉林', '黑龙江',
  '上海', '江苏', '浙江', '安徽', '福建', '江西', '山东', '河南',
  '湖北', '湖南', '广东', '广西', '海南', '重庆', '四川', '贵州',
  '云南', '西藏', '陕西', '甘肃', '青海', '宁夏', '新疆', '香港',
  '澳门', '台湾',
];

export default function InputBirthData() {
  const navigate = useNavigate();
  const now = new Date();
  const nowParts = getDatePartsInTimeZone(now, 'Asia/Shanghai');
  const [gender, setGender] = useState('male');
  const [calendar, setCalendar] = useState('solar');
  const [dateTime, setDateTime] = useState(toDateTimeInputValue(now));
  const [birthplace, setBirthplace] = useState('');
  const [lunar, setLunar] = useState({
    year: nowParts.year,
    month: nowParts.month,
    day: nowParts.day,
    isLeapMonth: false,
    hour: nowParts.hour,
    minute: nowParts.minute,
  });

  const buildCommonParams = () => ({
    gender,
    ...(birthplace ? { birthplace } : {}),
  });
  const lunarHasLeapMonth = calendar === 'lunar' && getLunarLeapMonth(lunar.year) === lunar.month;
  const lunarDayCount = calendar === 'lunar' ? getLunarMonthDays(lunar.year, lunar.month, lunar.isLeapMonth) : 30;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (calendar === 'lunar') {
      const params = new URLSearchParams({
        calendar: 'lunar',
        ...buildCommonParams(),
        ly: lunar.year,
        lm: lunar.month,
        leap: String(lunar.isLeapMonth),
        ld: lunar.day,
        lh: lunar.hour,
        lmin: lunar.minute,
        mode: 'custom',
      });
      navigate(`/bazi/result?${params.toString()}`);
      return;
    }

    const params = new URLSearchParams({
      calendar: 'solar',
      ...buildCommonParams(),
      dt: dateTime,
      mode: 'custom',
    });
    navigate(`/bazi/result?${params.toString()}`);
  };

  const useCurrentTime = () => {
    const current = new Date();
    const params = new URLSearchParams({
      calendar: 'solar',
      ...buildCommonParams(),
      dt: toDateTimeInputValue(current),
      mode: 'now',
    });
    navigate(`/bazi/result?${params.toString()}`);
  };

  const updateLunar = (key, value) => {
    setLunar((prev) => {
      const next = { ...prev, [key]: Number(value) };
      const leapMonth = getLunarLeapMonth(next.year);
      if (next.isLeapMonth && leapMonth !== next.month) next.isLeapMonth = false;
      const maxDay = getLunarMonthDays(next.year, next.month, next.isLeapMonth);
      next.day = Math.min(next.day, maxDay || 1);
      return next;
    });
  };

  return (
    <div className={styles.page}>
      <Seo
        title="输入生辰 · 八字排盘 · 易解"
        description="输入公历或农历出生时间与性别，生成易解八字四柱排盘。排盘以节气定年月，并展示大运、流年、神煞等基础信息。"
        path="/bazi/chart"
      />
      <h1 className={styles.title}>八字排盘</h1>
      <p className={styles.subtitle}>请输入出生日期、时辰与性别</p>
      <div className={styles.divider} />

      <form className={styles.form} onSubmit={handleSubmit}>
        <div className={styles.row}>
          <label className={styles.label}>性别</label>
          <div className={styles.segment}>
            <button type="button" className={gender === 'male' ? styles.active : ''} onClick={() => setGender('male')}>男</button>
            <button type="button" className={gender === 'female' ? styles.active : ''} onClick={() => setGender('female')}>女</button>
          </div>
        </div>

        <div className={styles.row}>
          <label className={styles.label}>历法</label>
          <div className={styles.segment}>
            <button type="button" className={calendar === 'solar' ? styles.active : ''} onClick={() => setCalendar('solar')}>公历</button>
            <button type="button" className={calendar === 'lunar' ? styles.active : ''} onClick={() => setCalendar('lunar')}>农历</button>
          </div>
        </div>

        {calendar === 'solar' ? (
          <div className={styles.row}>
            <label className={styles.label}>出生时间（北京时间 UTC+8）</label>
            <input
              type="datetime-local"
              className={styles.input}
              value={dateTime}
              min="1900-01-01T00:00"
              max="2100-12-31T23:59"
              onChange={e => setDateTime(e.target.value)}
            />
          </div>
        ) : (
          <div className={styles.lunarGrid}>
            <label>
              <span>农历年</span>
              <input type="number" min="1900" max="2100" value={lunar.year} onChange={e => updateLunar('year', e.target.value)} />
            </label>
            <label>
              <span>月</span>
              <input type="number" min="1" max="12" value={lunar.month} onChange={e => updateLunar('month', e.target.value)} />
            </label>
            <label className={!lunarHasLeapMonth ? styles.disabled : ''}>
              <span>闰月</span>
              <input
                type="checkbox"
                checked={lunar.isLeapMonth && lunarHasLeapMonth}
                disabled={!lunarHasLeapMonth}
                onChange={e => setLunar(prev => ({ ...prev, isLeapMonth: e.target.checked, day: Math.min(prev.day, getLunarMonthDays(prev.year, prev.month, e.target.checked)) }))}
              />
            </label>
            <label>
              <span>日</span>
              <input type="number" min="1" max={lunarDayCount} value={lunar.day} onChange={e => updateLunar('day', e.target.value)} />
            </label>
            <label>
              <span>时</span>
              <input type="number" min="0" max="23" value={lunar.hour} onChange={e => updateLunar('hour', e.target.value)} />
            </label>
            <label>
              <span>分</span>
              <input type="number" min="0" max="59" value={pad(lunar.minute)} onChange={e => updateLunar('minute', e.target.value)} />
            </label>
          </div>
        )}

        <div className={styles.row}>
          <label className={styles.label} htmlFor="birthplace">出生地</label>
          <div>
            <select
              id="birthplace"
              className={styles.input}
              value={birthplace}
              onChange={e => setBirthplace(e.target.value)}
            >
              <option value="">待选择位置</option>
              {PLACE_OPTIONS.map((place) => <option key={place} value={place}>{place}</option>)}
            </select>
          </div>
        </div>

        <div className={styles.actions}>
          <button type="submit" className={styles.btn}>自定义排盘</button>
          <button type="button" className={styles.btnGhost} onClick={useCurrentTime}>使用当前时间</button>
        </div>
      </form>

      <p className={styles.note}>年份范围：1900–2100。时间输入按北京时间（UTC+8）解释；出生地用于经度与均时差校正，省级地区按代表城市经度近似。历史夏令时出生、海外当地时间请先换算为北京时间。</p>
    </div>
  );
}
