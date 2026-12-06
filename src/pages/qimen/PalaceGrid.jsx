import Seo from '../../components/Seo.jsx';
import ChartShareBar from '../../components/ChartShareBar.jsx';
import { Link, useSearchParams } from 'react-router-dom';
import { calculateQiMen } from '../../utils/qimenCalc.js';
import { dateFromSearchParams, formatDateTimeCN } from '../../utils/dateTime.js';
import styles from './PalaceGrid.module.css';

function MetaRow({ label, children }) {
  return (
    <div className={styles.metaRow}>
      <span>{label}</span>
      <div>{children}</div>
    </div>
  );
}

export default function PalaceGrid() {
  const [params] = useSearchParams();
  const date = dateFromSearchParams(params);
  if (Number.isNaN(date.getTime())) {
    return (
      <div className={styles.page}>
        <Link to="/qimen" className={styles.back}>← 奇门遁甲</Link>
        <p role="alert">起局日期或时间无效，请检查输入后重试。</p>
      </div>
    );
  }
  const chart = calculateQiMen(date);

  return (
    <div className={styles.page} data-chart-result>
      <Seo
        title="奇门九宫排盘结果 · 易解"
        description="查看易解奇门遁甲九宫结果，包括阴阳遁、局数、值符值使、八门、九星、八神、三奇六仪与旬空节气。"
        path="/qimen/display"
      />
      <Link to="/qimen" className={styles.back}>← 奇门遁甲</Link>

      <h1 className={styles.title}>奇门遁甲排盘</h1>
      <p className={styles.subtitle}>{chart.direction}{chart.ju}局 · {chart.yuan} · {chart.dutyStar}值符 / {chart.dutyDoor}值使</p>
      <div className={styles.divider} />

      <div className={styles.chartStage}>
        <section className={styles.metaPanel} aria-label="奇门排盘信息">
          <MetaRow label="算法">
            <strong>{chart.method}</strong>
            <span>按拆补法起局，值符随时干、值使随时支、中五寄坤二。</span>
          </MetaRow>
          <MetaRow label="时间">
            <strong>{formatDateTimeCN(date)}（北京时间 UTC+8）</strong>
          </MetaRow>
          <MetaRow label="农历">
            <strong>{chart.lunarText}</strong>
          </MetaRow>
          <MetaRow label="干支">
            <strong>{chart.pillars.year.full}</strong>
            <strong>{chart.pillars.month.full}</strong>
            <strong>{chart.pillars.day.full}</strong>
            <strong>{chart.pillars.hour.full}</strong>
          </MetaRow>
          <MetaRow label="旬空">
            <strong>{chart.xun.voidBranches}</strong>
            <span>{chart.xun.head}旬首为{chart.xun.chiefStem}（原落{chart.xunPalace}宫）</span>
          </MetaRow>
          <MetaRow label="节气">
            <span>上一节气：{chart.termText.previous}</span>
            <span>下一节气：{chart.termText.next}</span>
          </MetaRow>
          <MetaRow label="局盘">
            <strong>{chart.termName}{chart.yuan}</strong>
            <strong>{chart.direction}{chart.ju}局</strong>
            <span>值符{chart.dutyStar}落{chart.starTarget}宫</span>
            <span>值使{chart.dutyDoor}落{chart.doorTarget}宫</span>
          </MetaRow>
        </section>

        <div className={styles.grid} role="img" aria-label="奇门遁甲九宫盘">
          {chart.palaces.map((palace) => {
            const starLabel = palace.pos === 5
              ? '寄坤二'
              : palace.carriedStar
                ? `${palace.star}·禽`
                : (palace.star || '无');
            const stemPair = palace.pos === 5
              ? `地${palace.earthStem || '无'}`
              : `${palace.heavenStem}${palace.carriedStem ? `(${palace.carriedStem})` : ''}/${palace.earthStem}`;
            return (
              <div key={palace.pos} className={`${styles.palace} ${palace.pos === 5 ? styles.center : ''}`}>
                <div className={styles.palaceHeader}>
                  <span className={styles.palaceName}>{palace.name}{palace.pos === 5 ? '宫' : ''}</span>
                  <span className={styles.palaceNum}>{palace.pos} · {palace.direction}</span>
                </div>
                <div className={styles.palaceBody}>
                  <div className={styles.mainLine}>
                    <strong>{palace.god || (palace.pos === 5 ? '中五' : '无')}</strong>
                    <strong>{starLabel}</strong>
                  </div>
                  <div className={styles.mainLine}>
                    <span>{palace.door || (palace.pos === 5 ? '寄二' : '无')}</span>
                    <span className={styles.stem}>{palace.pos === 5 ? palace.earthStem : palace.heavenStem}</span>
                  </div>
                  <div className={styles.detailRow}><span>神</span><b>{palace.god || '—'}</b></div>
                  <div className={styles.detailRow}><span>门</span><b>{palace.door || '—'}</b></div>
                  <div className={styles.detailRow}><span>星</span><b>{starLabel}</b></div>
                  <div className={styles.detailRow}><span>天/地</span><b>{stemPair}</b></div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <ChartShareBar
        summaryText={[
          `【易解 · 奇门遁甲（${chart.method}）】`,
          `时间：${formatDateTimeCN(date)}（${chart.lunarText}）`,
          `干支：${chart.pillars.year.full} ${chart.pillars.month.full} ${chart.pillars.day.full} ${chart.pillars.hour.full}`,
          `局数：${chart.termName}${chart.yuan} · ${chart.direction}${chart.ju}局 · 值符${chart.dutyStar}落${chart.starTarget}宫 · 值使${chart.dutyDoor}落${chart.doorTarget}宫`,
          ...chart.palaces.map((p) => p.pos === 5
            ? `中五宫：寄坤二（地干${p.earthStem}）`
            : `${p.name}${p.pos}宫：${p.god} / ${p.door} / ${p.star}${p.carriedStar ? '·禽' : ''} / 天${p.heavenStem}${p.carriedStem ? `(${p.carriedStem})` : ''}地${p.earthStem}`),
        ].join('\n')}
        saveEntry={{
          type: 'qimen',
          title: `奇门 · ${chart.direction}${chart.ju}局（${chart.termName}${chart.yuan}）`,
          summary: `${formatDateTimeCN(date)} · 值符${chart.dutyStar}落${chart.starTarget}宫 · 值使${chart.dutyDoor}落${chart.doorTarget}宫`,
        }}
      />
    </div>
  );
}
