import Seo from '../../components/Seo.jsx';
import ChartShareBar from '../../components/ChartShareBar.jsx';
import { Link, useSearchParams } from 'react-router-dom';
import { calculateDaLiuRen } from '../../utils/daliurenCalc.js';
import { dateFromSearchParams, formatDateTimeCN } from '../../utils/dateTime.js';
import styles from './ThreePans.module.css';

export default function ThreePans() {
  const [params] = useSearchParams();
  const date = dateFromSearchParams(params);
  if (Number.isNaN(date.getTime())) {
    return (
      <div className={styles.page}>
        <Link to="/daliuren" className={styles.back}>← 大六壬</Link>
        <p role="alert">起课日期或时间无效，请检查输入后重试。</p>
      </div>
    );
  }
  const chart = calculateDaLiuRen(date);

  return (
    <div className={styles.page} data-chart-result>
      <Seo
        title="大六壬学习版排盘结果 · 易解"
        description="查看易解学习版大六壬结果，包括中气月将、天地盘、十二天将、四课与三传。"
        path="/daliuren/display"
      />
      <Link to="/daliuren" className={styles.back}>← 大六壬</Link>

      <h1 className={styles.title}>天地盘 · 十二天将</h1>
      <p className={styles.subtitle}>{formatDateTimeCN(date)}（北京时间 UTC+8）· 月将{chart.monthGeneral}加{chart.hourBranch}时</p>
      <p className={styles.subtitle}>取传：{chart.transmissionMethod} · {chart.traditionalMethodVerified ? '已核验取法' : '该课式尚待逐例核验'}</p>
      <div className={styles.divider} />

      <div className={styles.metaGrid}>
        <div><span>日柱</span><strong>{chart.dayPillar.full}</strong></div>
        <div><span>占时</span><strong>{chart.hourBranch}</strong></div>
        <div><span>月将</span><strong>{chart.monthGeneral}</strong></div>
        <div><span>三传</span><strong>{chart.transmissions.join(' → ')}</strong></div>
      </div>

      <div className={styles.plateContainer} role="img" aria-label="大六壬天地盘与十二天将">
        {/* Heaven Plate (outer) */}
        <div className={styles.heavenRing}>
          {chart.heavenPlate.map((s, i) => (
            <div key={i} className={s ? `${styles.heavenCell} ${styles.cell}` : styles.empty} style={{ gridArea: `c${i}` }}>
              {s && <span>{s}</span>}
            </div>
          ))}
        </div>

        {/* Generals Ring (middle) */}
        <div className={styles.generalRing}>
          {chart.generals.map((g, i) => (
            <div key={i} className={g ? `${styles.generalCell} ${styles.cell}` : styles.empty} style={{ gridArea: `c${i}` }}>
              {g && <span>{g}</span>}
            </div>
          ))}
        </div>

        {/* Earth Plate (inner) */}
        <div className={styles.earthRing}>
          {chart.earthPlate.map((s, i) => (
            <div key={i} className={s ? `${styles.earthCell} ${styles.cell}` : styles.empty} style={{ gridArea: `c${i}` }}>
              {s && <span>{s}</span>}
            </div>
          ))}
        </div>
      </div>

      <div className={styles.legend}>
        <div className={styles.legendItem}><span className={styles.dotH} /> 天盘（月将）</div>
        <div className={styles.legendItem}><span className={styles.dotG} /> 天将盘</div>
        <div className={styles.legendItem}><span className={styles.dotE} /> 地盘（地支）</div>
      </div>

      <div className={styles.lessonGrid}>
        {chart.lessons.map((lesson) => (
          <div key={lesson.name} className={styles.lessonCard}>
            <span>{lesson.name}</span>
            <strong>{lesson.upper}</strong>
            <small>{lesson.lower}</small>
          </div>
        ))}
      </div>

      <ChartShareBar
        summaryText={[
          `【易解 · 大六壬排盘】`,
          `时间：${formatDateTimeCN(date)}（北京时间 UTC+8）`,
          `日辰与占时：${chart.dayPillar.full}日 ${chart.hourBranch}时 · ${chart.monthGeneral}将加${chart.hourBranch}时（${chart.midTerm}）`,
          `四课：${chart.lessons.map((l) => `${l.name}(${l.upper}/${l.lower})`).join(' · ')}`,
          `三传（${chart.transmissionMethod}）：${chart.transmissions.join(' → ')}`,
        ].join('\n')}
        saveEntry={{
          type: 'daliuren',
          title: `大六壬 · ${chart.dayPillar.full}日 ${chart.hourBranch}时`,
          summary: `${chart.monthGeneral}将加${chart.hourBranch}时 · ${chart.transmissionMethod}：${chart.transmissions.join(' → ')}`,
        }}
      />

      <div className={styles.infoCard}>
        <h3>关于大六壬</h3>
        <p>此为学习版排盘：月将按精确中气时刻交接，四课采用日干寄宫与日支递推。目前可复核贼克、比用、涉害、遥克和《六壬大全》甲辰涉害例。昴星、别责、八专、伏吟、返吟及贵人昼夜仍需更多课例逐项校验；相应取传会标出未核验状态，请勿视为完整传统课传。</p>
      </div>
    </div>
  );
}
