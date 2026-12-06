import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import HexagramDisplay from '../components/HexagramDisplay.jsx';
import Seo from '../components/Seo.jsx';
import ToolCard from '../components/ToolCard.jsx';
import SaveReading from '../components/SaveReading.jsx';
import { useReadingHistory } from '../hooks/useReadingHistory.js';
import { getDailyHexagramIndex, formatDateCN } from '../utils/dailyHexagram.js';
import { HEXAGRAMS } from '../data/hexagrams.js';
import { BRAND_NAME, getRandomBrandTagline } from '../data/siteConfig.js';
import { getHexagramFullName } from '../utils/liuyaoMeta.js';
import styles from './Home.module.css';

const FEATURE_MATRIX = [
  {
    icon: '卦',
    title: '六爻问事',
    description: '电脑时间、随机、手动摇卦，生成本卦、变卦、纳甲、六神与动爻。',
    to: '/liuyao',
    meta: '免费排盘',
    tags: ['AI 解读', '古籍依据'],
    variant: 'wide',
  },
  {
    icon: '命',
    title: '八字排盘',
    description: '以节气定年月，展示四柱、十神、旺衰、纳音、神煞与大运。',
    to: '/bazi',
    meta: '免费排盘',
    tags: ['AI 解读', '大运'],
    variant: 'tall',
  },
  {
    icon: '星',
    title: '紫微斗数',
    description: '安命身十二宫，查看主星辅曜、四化、大限、小限与流年信息。',
    to: '/ziwei',
    meta: '免费排盘',
    tags: ['星曜说明', '宫位'],
    variant: 'wide',
  },
  {
    icon: '壬',
    title: '大六壬',
    description: '以月将加时排天地盘，展示四课、三传与十二天将，辅助课体研习。',
    to: '/daliuren',
    meta: '免费排盘',
    tags: ['天地盘', '四课三传'],
    variant: 'half',
  },
  {
    icon: '奇',
    title: '奇门遁甲',
    description: '时家转盘拆补法定局，完整呈现九宫、八门、九星、八神与天地盘干。',
    to: '/qimen',
    meta: '免费排盘',
    tags: ['时家转盘', '九宫盘'],
    variant: 'half',
  },
  {
    icon: '合',
    title: '双术合参',
    description: '八字看长期结构，六爻看当下问题，紫微后续扩展。',
    to: '/reports/combined',
    meta: '综合报告',
    tags: ['综合报告', 'AI 解读'],
    variant: 'compact',
  },
  {
    icon: '典',
    title: '藏经阁',
    description: '集中查看古籍依据、术语库、六十四卦、十神与星曜说明。',
    to: '/classics',
    meta: '资料库',
    tags: ['古籍依据', '术语库'],
    variant: 'compact',
  },
  {
    icon: '袋',
    title: '百宝袋',
    description: '提供时辰、节气、四柱、纳音、空亡等排盘前轻工具。',
    to: '/tools',
    meta: '小工具',
    tags: ['时辰换算', '空亡'],
    variant: 'compact',
  },
];

const FIVE_SYSTEMS = [
  { seal: '卦', label: '六爻', to: '/liuyao' },
  { seal: '命', label: '八字', to: '/bazi' },
  { seal: '星', label: '紫微', to: '/ziwei' },
  { seal: '壬', label: '大六壬', to: '/daliuren' },
  { seal: '奇', label: '奇门', to: '/qimen' },
];

export default function Home() {
  const { saveReading } = useReadingHistory();

  const hexagram = useMemo(() => {
    const idx = getDailyHexagramIndex();
    return HEXAGRAMS[idx];
  }, []);
  const tagline = useMemo(() => getRandomBrandTagline(), []);

  return (
    <div className={styles.home}>
      <Seo
        title="易解 · 古籍依据 AI 解读"
        description="易解提供免费排盘、古籍依据、AI 解读、积分账户与报告历史，覆盖六爻、八字、紫微斗数、大六壬、奇门遁甲与双术合参。"
        path="/"
      />

      <section className={styles.productHero}>
        <div className={styles.heroShell}>
          <div className={styles.heroCopy}>
            <div className={styles.heroSeal} aria-hidden="true">
              <span>观象</span>
              <span>知变</span>
            </div>
            <p className={styles.brandLine}><span>{BRAND_NAME}</span> · {tagline}</p>
            <h1>
              <span>以卦问事，</span>
              <em>以命观人</em>
            </h1>
            <div className={styles.heroRule} aria-hidden="true">
              <span>乾</span><i /><b>天地人</b><i /><span>坤</span>
            </div>
            <p className={styles.heroLead}>
              先把盘排清楚，再谈判断。六爻、八字、紫微、大六壬、奇门与合参报告，共用一套可回看、可核对的资料结构。
            </p>
            <div className={styles.heroActions}>
              <Link to="/liuyao/cast" className={styles.primaryAction}>
                <span>开始起卦</span><i aria-hidden="true">↗</i>
              </Link>
              <Link to="/bazi" className={styles.secondaryAction}>查看八字</Link>
            </div>
            <nav className={styles.fiveSystemsBar} aria-label="五术排盘直达">
              {FIVE_SYSTEMS.map((item) => (
                <Link key={item.to} to={item.to} className={styles.systemChip}>
                  <span aria-hidden="true">{item.seal}</span>
                  <strong>{item.label}</strong>
                </Link>
              ))}
            </nav>
            <div className={styles.heroFacts} aria-label="产品特点">
              <span>排盘免费</span>
              <span>报告按次</span>
              <span>记录可回看</span>
            </div>
          </div>
        </div>

        <aside className={styles.dailySection} aria-label="今日一卦">
          <div className={styles.dailyCard}>
            <div className={styles.dailyCompass} aria-hidden="true">
              <span>乾</span><span>兑</span><span>离</span><span>震</span>
              <span>巽</span><span>坎</span><span>艮</span><span>坤</span>
            </div>
            <div className={styles.dailyTop}>
              <p className={styles.date}>{formatDateCN()}</p>
              <span>今日卦气</span>
            </div>
            <h2 className={styles.hexagramName}>{getHexagramFullName(hexagram)}</h2>
            <div className={styles.hexagramStage}>
              <HexagramDisplay lines={hexagram.lines} size="large" />
            </div>
            <p className={styles.judgment}>{hexagram.judgment}</p>
            {hexagram.image && (
              <p className={styles.image}>《象》曰：{hexagram.image}</p>
            )}
            <p className={styles.meaning}>{hexagram.meaning}</p>
            <SaveReading
              onSave={(data) => saveReading({ type: 'daily', hexagramId: hexagram.id, ...data })}
              hexagram={hexagram}
            />
          </div>
        </aside>
      </section>

      <section className={styles.matrixSection}>
        <div className={styles.sectionHead}>
          <div>
            <span>01 · 工具</span>
            <h2>从一念所问，到一生所观</h2>
          </div>
          <p>排盘工具直接使用；需要更深入时，再进入报告与古籍资料。</p>
        </div>
        <div className={styles.cardGrid}>
          {FEATURE_MATRIX.map((item) => (
            <ToolCard key={item.title} {...item} />
          ))}
        </div>
      </section>

      <section className={styles.storyGrid}>
        <article className={styles.heroPanel} aria-label="报告形成方式">
          <div className={styles.panelTop}>
            <span>02 · 报告</span>
            <strong>判断从哪里来</strong>
          </div>
          <p className={styles.panelIntro}>报告不只给一句结论，而是把资料、术语、推断与现实建议依次展开。</p>
          <div className={styles.panelRows}>
            <span><i>01</i>排盘资料</span>
            <span><i>02</i>古籍术语</span>
            <span><i>03</i>结构判断</span>
            <span><i>04</i>现实建议</span>
          </div>
          <Link to="/reports" className={styles.panelLink}>
            <span>进入报告历史</span><i aria-hidden="true">↗</i>
          </Link>
        </article>

        <article className={styles.appPanel}>
          <div className={styles.appCopy}>
            <span>03 · 账户</span>
            <h2>登录后，报告与积分都留在账户里</h2>
            <p>排盘仍可免费使用；登录用于保存 AI 报告、查看积分流水和跨设备回看。</p>
          </div>
          <div className={styles.appActions}>
            <Link to="/account">登录账户</Link>
            <Link to="/pricing">查看套餐</Link>
          </div>
        </article>

        <article className={styles.triplePanel}>
          <div className={styles.tripleCopy}>
            <span>04 · 合参</span>
            <h2>长期结构与当下问事，放进同一份报告</h2>
            <p>八字看长期结构，六爻看眼前问题；紫微作为下一阶段扩展。</p>
          </div>
          <div className={styles.tripleGrid} aria-label="双术合参结构">
            <span><small>长期</small>八字</span>
            <span><small>当下</small>六爻</span>
            <span><small>后续</small>紫微</span>
            <strong>双术合参报告</strong>
          </div>
          <Link to="/reports/combined" className={styles.tripleLink}>开始合参 <span aria-hidden="true">↗</span></Link>
        </article>
      </section>
    </div>
  );
}
