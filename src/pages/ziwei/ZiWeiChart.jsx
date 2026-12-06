import Seo from '../../components/Seo.jsx';
import AiReadingPanel from '../../components/AiReadingPanel.jsx';
import ChartShareBar from '../../components/ChartShareBar.jsx';
import { Link, useSearchParams } from 'react-router-dom';
import { calculateZiWei, paramsToZiWeiOptions } from '../../utils/ziweiCalc.js';
import styles from './ZiWeiChart.module.css';

const MUTAGEN_LABELS = ['禄', '权', '科', '忌'];
const AI_FOCUS_OPTIONS = [
  { value: 'overall', label: '综合命盘' },
  { value: 'career', label: '事业财帛' },
  { value: 'relationship', label: '感情婚姻' },
  { value: 'family', label: '家庭田宅' },
  { value: 'travel', label: '迁移交友' },
  { value: 'luck', label: '大限流年' },
  { value: 'wellbeing', label: '健康习惯' },
];

function StarList({ stars, tone }) {
  if (!stars.length) return null;
  return (
    <div className={styles.starList}>
      {stars.map((star, index) => (
        <span
          key={`${star.name}-${star.scope}-${index}`}
          className={`${styles.star} ${styles[tone]} ${star.mutagen ? styles.mutagen : ''}`}
        >
          {star.text}
        </span>
      ))}
    </div>
  );
}

function PalaceCell({ palace }) {
  const decadalRange = palace.decadal?.range?.join('至') || '';
  const firstAges = palace.ages?.slice(0, 3).join('、') || '';

  return (
    <section className={styles.cell} style={{ gridColumn: palace.gridArea.col, gridRow: palace.gridArea.row }}>
      <div className={styles.cellTop}>
        <span>{palace.heavenlyStem}{palace.earthlyBranch}</span>
        <strong>{palace.name}</strong>
      </div>
      <StarList stars={palace.majorStars} tone="major" />
      <StarList stars={palace.minorStars} tone="minor" />
      <StarList stars={palace.adjectiveStars.slice(0, 8)} tone="adjective" />
      <StarList stars={palace.dynamicStars.slice(0, 4)} tone="dynamic" />
      <div className={styles.cellBottom}>
        <span>{palace.changsheng12}</span>
        <span>{palace.boshi12}</span>
        <span>{palace.jiangqian12}</span>
        <span>{palace.suiqian12}</span>
      </div>
      <div className={styles.limitLine}>
        <span>{decadalRange}</span>
        <b>{palace.isBodyPalace ? '身★宫' : palace.isOriginalPalace ? '来因宫' : ''}</b>
        <span>{firstAges}</span>
      </div>
    </section>
  );
}

function MutagenRow({ label, item }) {
  if (!item) return null;
  return (
    <div className={styles.mutagenRow}>
      <span>{label}</span>
      <strong>{item.heavenlyStem}{item.earthlyBranch}</strong>
      <em>{item.mutagen?.map((star, index) => `${star}${MUTAGEN_LABELS[index] || ''}`).join('  ')}</em>
    </div>
  );
}

function CenterPanel({ chart }) {
  const lunar = chart.rawDates?.lunarDate;
  const lunarMonthText = lunar ? `${lunar.lunarYear}年${lunar.isLeap ? '闰' : ''}${lunar.lunarMonth}月${lunar.lunarDay}日` : chart.lunarDate;

  return (
    <section className={styles.centerPanel}>
      <p className={styles.systemTitle}>紫微斗数 · 运限 {chart.horoscopeDateText}</p>
      <div className={styles.coreGrid}>
        <span>盘类：{chart.plateTypeText}</span>
        <span>{chart.gender}命</span>
        <span>{chart.fiveElementsClass}</span>
        <span>{chart.zodiac}年</span>
        <span>阳历：{chart.solarDate} {chart.time}</span>
        <span>农历：{lunarMonthText}</span>
        <span>四柱：{chart.chineseDate}</span>
        <span>命主：{chart.soul} / 身主：{chart.body}</span>
        <span>命宫：{chart.earthlyBranchOfSoulPalace}</span>
        <span>身宫：{chart.earthlyBranchOfBodyPalace}</span>
      </div>
      <div className={styles.mutagenBox}>
        <MutagenRow label="大限" item={chart.horoscope.decadal} />
        <MutagenRow label="小限" item={chart.horoscope.age} />
        <MutagenRow label="流年" item={chart.horoscope.yearly} />
        <MutagenRow label="流月" item={chart.horoscope.monthly} />
      </div>
    </section>
  );
}

function compactStar(star) {
  return {
    name: star.name,
    text: star.text,
    type: star.type,
    scope: star.scope,
    brightness: star.brightness,
    mutagen: star.mutagen,
    isMajor: star.isMajor,
  };
}

function compactPalace(palace) {
  if (!palace) return null;
  return {
    name: palace.name,
    stemBranch: palace.stemBranch,
    earthlyBranch: palace.earthlyBranch,
    isBodyPalace: palace.isBodyPalace,
    isOriginalPalace: palace.isOriginalPalace,
    majorStars: palace.majorStars.map(compactStar),
    minorStars: palace.minorStars.map(compactStar),
    adjectiveStars: palace.adjectiveStars.slice(0, 12).map(compactStar),
    dynamicStars: palace.dynamicStars.map(compactStar),
    changsheng12: palace.changsheng12,
    boshi12: palace.boshi12,
    jiangqian12: palace.jiangqian12,
    suiqian12: palace.suiqian12,
    decadal: palace.decadal,
    ages: palace.ages?.slice(0, 8) || [],
  };
}

function compactHoroscope(item) {
  if (!item) return null;
  return {
    heavenlyStem: item.heavenlyStem,
    earthlyBranch: item.earthlyBranch,
    mutagen: item.mutagen,
    index: item.index,
    nominalAge: item.nominalAge,
    age: item.age,
  };
}

function buildZiWeiPayload(chart, focusLabel) {
  const lifePalace = chart.palaces.find((palace) => palace.name === '命宫');
  const bodyPalace = chart.palaces.find((palace) => palace.isBodyPalace);
  return {
    focus: focusLabel,
    input: chart.input,
    calendarText: chart.calendarText,
    dateText: chart.dateText,
    gender: chart.gender,
    plateTypeText: chart.plateTypeText,
    solarDate: chart.solarDate,
    lunarDate: chart.lunarDate,
    chineseDate: chart.chineseDate,
    time: chart.time,
    timeRange: chart.timeRange,
    zodiac: chart.zodiac,
    soul: chart.soul,
    body: chart.body,
    fiveElementsClass: chart.fiveElementsClass,
    lifePalace: compactPalace(lifePalace),
    bodyPalace: compactPalace(bodyPalace),
    horoscopeDate: chart.horoscopeDate,
    horoscopeDateText: chart.horoscopeDateText,
    horoscope: {
      decadal: compactHoroscope(chart.horoscope.decadal),
      age: compactHoroscope(chart.horoscope.age),
      yearly: compactHoroscope(chart.horoscope.yearly),
      monthly: compactHoroscope(chart.horoscope.monthly),
    },
    palaces: chart.palaces.map(compactPalace),
  };
}

function ZiWeiAiReading({ chart }) {
  return (
    <AiReadingPanel
      domain="ziwei"
      heading="紫微 AI 深度解读"
      subtitle={`结合命身宫、三方四正、星曜四化及 ${chart.horoscopeDateText} 大限流年生成参考报告。`}
      focusOptions={AI_FOCUS_OPTIONS}
      defaultFocus="overall"
      buttonLabel="生成紫微 AI 解读"
      thinkingTitle="正在推演紫微命盘，请稍候"
      thinkingDescription="正在核对命身宫、三方四正、星曜四化并组织解读报告。"
      thinkingSteps={['命身宫', '三方四正', '四化', '建议']}
      basisTitle="解读依据会随请求传入"
      basisItems={['命宫身宫', '十二宫星曜', '四化飞布', `运限 ${chart.horoscopeDateText}`]}
      buildRequest={({ focusLabel }) => {
        const label = focusLabel || '综合命盘';
        return {
          title: `${chart.solarDate} ${chart.gender}命紫微报告`,
          chart: buildZiWeiPayload(chart, label),
          question: label,
        };
      }}
    />
  );
}

export default function ZiWeiChart() {
  const [params, setParams] = useSearchParams();
  let chart;
  let chartError = '';
  try {
    chart = calculateZiWei(paramsToZiWeiOptions(params));
  } catch (error) {
    chartError = error instanceof Error ? error.message : '出生日期无效，请返回检查输入。';
  }

  const handleTargetDateChange = (event) => {
    const nextValue = event.target.value;
    const nextParams = new URLSearchParams(params);
    if (nextValue) {
      nextParams.set('targetDate', nextValue);
    } else {
      nextParams.delete('targetDate');
    }
    setParams(nextParams, { replace: true });
  };

  if (!chart) {
    return (
      <div className={styles.page}>
        <Seo
          title="紫微斗数排盘 · 输入有误 · 易解"
          description="出生日期无效，请检查日期、月份和闰月选项后重新排盘。"
          path="/ziwei/chart"
        />
        <Link to="/ziwei" className={styles.back}>← 紫微斗数</Link>
        <h1 className={styles.title}>无法生成紫微命盘</h1>
        <p className={styles.chartError} role="alert">{chartError}</p>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <Seo
        title="紫微斗数排盘结果 · 十二宫命盘 · 易解"
        description="查看易解紫微斗数命盘结果，包括命身十二宫、主星辅星、四化、大限、小限、流年、流月与命身主信息。"
        path="/ziwei/chart"
      />
      <header className={styles.chartHeader}>
        <Link to="/ziwei" className={styles.back}>← 紫微斗数</Link>
        <div className={styles.chartHeading}>
          <h1 className={styles.title}>紫微斗数排盘</h1>
          <p className={styles.subtitle}>{chart.calendarText} {chart.dateText} · {chart.gender}命 · {chart.plateTypeText}</p>
        </div>
        <label className={styles.horoscopeControl}>
          <span>运限日期</span>
          <input
            type="date"
            aria-label="运限目标日期"
            min="1900-01-01"
            max="2100-12-31"
            value={chart.horoscopeDate}
            onChange={handleTargetDateChange}
          />
        </label>
      </header>

      <div className={styles.frame}>
        <div className={styles.frameTitle}>紫微斗数</div>
        <div className={styles.chartGrid} data-reveal-skip>
          {chart.palaces.map((palace) => <PalaceCell key={palace.index} palace={palace} />)}
          <CenterPanel chart={chart} />
        </div>
      </div>

      <ChartShareBar
        summaryText={[
          `【易解 · 紫微斗数排盘】`,
          `生辰：${chart.calendarText} ${chart.dateText}（${chart.gender}命 · ${chart.plateTypeText}）`,
          `五行局：${chart.fiveElementsClass} · 命主${chart.soul} · 身主${chart.body}`,
          `运限基准：${chart.horoscopeDate}`,
          ...chart.palaces.map((p) => `${p.name}(${p.heavenlyStem}${p.earthlyBranch})：${p.majorStars.map((s) => s.name + (s.mutagen ? `[化${s.mutagen}]` : '')).join('、') || '空宫'}`),
        ].join('\n')}
        saveEntry={{
          type: 'ziwei',
          title: `紫微 · ${chart.fiveElementsClass}（${chart.gender}命）`,
          summary: `${chart.calendarText} ${chart.dateText} · 命主${chart.soul}`,
        }}
      />

      <ZiWeiAiReading chart={chart} />
    </div>
  );
}
