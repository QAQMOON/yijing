import { useMemo } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { useState } from 'react';
import Seo from '../../components/Seo.jsx';
import { CREDIT_COSTS } from '../../data/creditPlans.js';
import { useAccount } from '../../hooks/useAccount.js';
import { calculateBaZiFromDate, calculateBaZiFromLunar, resolveBirthplaceLongitude } from '../../utils/baziCalc.js';
import { dateFromSearchParams, getDatePartsInTimeZone } from '../../utils/dateTime.js';
import { apiErrorMessage, authHeaders } from '../../utils/apiAuth.js';
import styles from './BaZiChart.module.css';

const PILLARS = [
  ['year', '年柱'],
  ['month', '月柱'],
  ['day', '日柱'],
  ['hour', '时柱'],
];
const AI_FOCUS_OPTIONS = [
  { value: 'overall', label: '综合命局' },
  { value: 'career', label: '事业财运' },
  { value: 'relationship', label: '感情家庭' },
  { value: 'luck', label: '大运流年' },
  { value: 'wellbeing', label: '健康习惯' },
];
function chartFromParams(params) {
  const gender = params.get('gender') === 'female' ? 'female' : 'male';
  const place = resolveBirthplaceLongitude(params.get('birthplace'));
  const calendar = params.get('calendar') || (params.get('ly') ? 'lunar' : 'solar');

  try {
    if (calendar === 'lunar') {
      return calculateBaZiFromLunar({
        year: Number(params.get('ly')),
        month: Number(params.get('lm')),
        day: Number(params.get('ld')),
        isLeapMonth: params.get('leap') === 'true',
        hour: Number(params.get('lh') || 0),
        minute: Number(params.get('lmin') || 0),
        gender,
        longitude: place.longitude ?? 120,
      });
    }

    return calculateBaZiFromDate(dateFromSearchParams(params), { gender, calendarType: 'solar', longitude: place.longitude ?? 120 });
  } catch {
    return null;
  }
}

function compactPillar(pillar) {
  return {
    full: pillar.full,
    stem: pillar.stem,
    branch: pillar.branch,
    tenGod: pillar.tenGod,
    fiveElementText: pillar.fiveElementText,
    hiddenText: pillar.hiddenText,
    prosperity: pillar.prosperity,
    nayin: pillar.nayin,
  };
}

function compactLuck(item) {
  return {
    startAge: item.startAge,
    full: item.full,
    tenGod: item.tenGod,
    prosperity: item.prosperity,
    nayin: item.nayin,
  };
}

function buildUpcomingAnnualLuck(annualLuck) {
  const currentYear = getDatePartsInTimeZone(new Date(), 'Asia/Shanghai').year;
  const firstIndex = annualLuck.findIndex((item) => item.year >= currentYear);
  const start = firstIndex >= 0 ? firstIndex : Math.max(0, annualLuck.length - 8);
  return annualLuck.slice(start, start + 8).map((item) => ({
    year: item.year,
    virtualAge: item.virtualAge,
    full: item.full,
    tenGod: item.tenGod,
    prosperity: item.prosperity,
    nayin: item.nayin,
  }));
}

function buildBaZiAiPayload({ baZi, birthplace, focusLabel }) {
  return {
    focus: focusLabel,
    birth: {
      solarText: baZi.solarText,
      lunarText: baZi.lunarText,
      birthplace,
    },
    gender: baZi.genderText,
    calendar: {
      previousTermText: baZi.previousTermText,
      nextTermText: baZi.nextTermText,
      luckRuleText: baZi.luckRuleText,
      startAgeText: baZi.startAgeText,
      transitText: baZi.transitText,
      voidBranches: baZi.voidBranches,
      timeZone: baZi.timeZone,
      trueSolarTime: baZi.trueSolarText,
    },
    calibration: {
      inputTime: baZi.solarText,
      trueSolarTime: baZi.trueSolarText,
      birthplace,
      preciseStart: baZi.startAgeText,
      preciseStartTime: baZi.transitText,
      daYun: baZi.luckPillars.map((item) => ({ pillar: item.full, startAge: item.startAge })),
    },
    dayMaster: baZi.dayMaster,
    pillars: {
      year: compactPillar(baZi.year),
      month: compactPillar(baZi.month),
      day: compactPillar(baZi.day),
      hour: compactPillar(baZi.hour),
    },
    luck: {
      rule: baZi.luckRuleText,
      startAge: baZi.startAgeText,
      transit: baZi.transitText,
      daYun: baZi.luckPillars.map(compactLuck),
    },
    shenSha: baZi.shenShaRows.map((row) => ({
      label: row.label,
      base: row.base,
      items: row.items,
    })),
    upcomingAnnualLuck: buildUpcomingAnnualLuck(baZi.annualLuck),
  };
}

function PillarCard({ label, pillar, isDay }) {
  return (
    <article className={`${styles.pillar} ${isDay ? styles.dayPillar : ''}`}>
      <div className={styles.pillarTop}>
        <span>{label}</span>
        {isDay && <i>日主</i>}
      </div>
      <div className={styles.tenGod}>{pillar.tenGod}</div>
      <div className={styles.stemBranch}>
        <span className={styles.stem}>{pillar.stem}</span>
        <span className={styles.branch}>{pillar.branch}</span>
      </div>
      <div className={styles.full}>{pillar.full}</div>
      <dl className={styles.metaList}>
        <div><dt>五行</dt><dd>{pillar.fiveElementText}</dd></div>
        <div><dt>藏干</dt><dd>{pillar.hiddenText}</dd></div>
        <div><dt>旺衰</dt><dd>{pillar.prosperity}</dd></div>
        <div><dt>纳音</dt><dd>{pillar.nayin}</dd></div>
      </dl>
    </article>
  );
}

function StewardPanel({ baZi, birthplace, birthplaceLongitude, birthplaceSupported }) {
  return (
    <section className={styles.stewardPanel}>
      <div className={styles.stewardHead}>
        <div>
          <p>出生地校时</p>
          <h2>真太阳时与起运规则</h2>
        </div>
        <span>已应用于主盘</span>
      </div>
      <div className={styles.stewardFacts}>
        <div>
          <span>出生地</span>
          <strong>{birthplace || '东八区标准经度'}</strong>
          <small>东经约 {birthplaceLongitude}°{!birthplaceSupported && '（未识别，按默认经度）'}</small>
        </div>
        <div>
          <span>真太阳时</span>
          <strong>{baZi.trueSolarText}</strong>
          <small>北京时间 {baZi.solarText}</small>
        </div>
        <div>
          <span>起运</span>
          <strong>{baZi.startAgeText}</strong>
          <small>起运时间 {baZi.transitText}</small>
        </div>
      </div>
      <p className={styles.stewardFoot}>北京时间 UTC+8 · 真太阳时 {baZi.trueSolarText}；校时与起运已应用于主盘。</p>
      <p className={styles.stewardFoot}>子初换日流派可能不同。</p>
      {!birthplaceSupported && <p className={styles.stewardError}>未识别出生地，当前暂按东经 120°计算；请返回选择支持的省市名或输入经度。</p>}
    </section>
  );
}

function BaZiAiReading({ baZi, birthplace }) {
  const { account, refreshAccount, session } = useAccount();
  const [focus, setFocus] = useState('overall');
  const [style, setStyle] = useState('plain');
  const [depth, setDepth] = useState('brief');
  const [status, setStatus] = useState('idle');
  const [result, setResult] = useState('');
  const [error, setError] = useState('');
  const cost = CREDIT_COSTS.aiReading;
  const focusLabel = AI_FOCUS_OPTIONS.find((item) => item.value === focus)?.label || '综合命局';
  const payload = useMemo(() => buildBaZiAiPayload({
    baZi,
    birthplace,
    focusLabel,
  }), [baZi, birthplace, focusLabel]);
  const reportTitle = `${payload.pillars.year.full}${payload.pillars.month.full}${payload.pillars.day.full}${payload.pillars.hour.full} 八字报告`;

  const requestReading = async () => {
    setError('');
    setStatus('loading');

    try {
      const response = await fetch('/api/deepseek-reading', {
        method: 'POST',
        headers: authHeaders(session),
        body: JSON.stringify({
          domain: 'bazi',
          title: reportTitle,
          chart: payload,
          question: focusLabel,
          style,
          depth,
        }),
      });
      const data = await apiErrorMessage(response, 'AI 解读失败');
      setResult(data.text);
      await refreshAccount();
      setStatus('ready');
    } catch (err) {
      setError(err.message || 'AI 解读失败');
      setStatus('error');
    }
  };

  return (
    <section className={styles.aiReadingSection}>
      <div className={styles.aiReadingHead}>
        <div>
          <h2>八字 AI 深度解读</h2>
          <p>结合当前主盘四柱、十神、旺衰、大运流年与真太阳时规则生成参考报告。</p>
        </div>
        <span className={styles.costBadge}>{cost} 积分/次</span>
      </div>

      <div className={styles.aiReadingCard}>
        <div className={styles.aiControls}>
          <label>
            <span>解读重点</span>
            <select value={focus} onChange={(event) => setFocus(event.target.value)}>
              {AI_FOCUS_OPTIONS.map((item) => (
                <option key={item.value} value={item.value}>{item.label}</option>
              ))}
            </select>
          </label>
          <label>
            <span>解读风格</span>
            <select value={style} onChange={(event) => setStyle(event.target.value)}>
              <option value="plain">通俗版</option>
              <option value="scholar">严谨版</option>
            </select>
          </label>
          <label>
            <span>篇幅</span>
            <select value={depth} onChange={(event) => setDepth(event.target.value)}>
              <option value="brief">精简</option>
              <option value="full">完整</option>
            </select>
          </label>
        </div>

        {!account && (
          <div className={styles.aiNotice}>
            <p>登录后可使用 AI 解读，新账户赠送试用积分。</p>
            <Link to="/account" className={styles.aiInlineLink}>去登录</Link>
          </div>
        )}

        {account && account.credits < cost && (
          <div className={styles.aiNotice}>
            <p>当前积分不足，需要 {cost} 积分。</p>
            <Link to="/pricing" className={styles.aiInlineLink}>购买积分</Link>
          </div>
        )}

        {account && account.credits >= cost && (
          <button
            className={styles.aiButton}
            type="button"
            disabled={status === 'loading'}
            onClick={requestReading}
          >
            {status === 'loading' ? '正在生成' : '生成八字 AI 解读'}
          </button>
        )}

        {status === 'loading' && (
          <div className={styles.aiThinking} role="status" aria-live="polite" aria-busy="true">
            <div className={styles.aiThinkingOrb} aria-hidden="true">
              <span />
              <span />
              <span />
            </div>
            <div className={styles.aiThinkingContent}>
              <strong>正在推演命盘，请稍候</strong>
              <p>正在核对四柱、提取十神大运并组织解读报告。</p>
              <div className={styles.aiThinkingSteps} aria-hidden="true">
                <span>四柱</span>
                <span>十神</span>
                <span>大运</span>
                <span>建议</span>
              </div>
            </div>
          </div>
        )}

        <div className={styles.aiBasis}>
          <strong>报告依据会随请求传入</strong>
          <span>四柱十神</span>
          <span>旺衰纳音</span>
          <span>神煞大运</span>
          <span>真太阳时已用于主盘</span>
        </div>

        {status === 'error' && (
          <p className={styles.aiError}>{error}</p>
        )}

        {status === 'ready' && result && (
          <article className={styles.aiResult}>
            {result.split(/\n{2,}/).map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </article>
        )}
      </div>
    </section>
  );
}

function LuckCard({ item, footer }) {
  return (
    <article className={styles.luckCard}>
      <span className={styles.luckAge}>{footer}</span>
      <span className={styles.luckGod}>{item.tenGod}</span>
      <div className={styles.luckChars}>
        <strong>{item.stem}</strong>
        <strong>{item.branch}</strong>
      </div>
      <span>{item.prosperity}</span>
      <small>{item.nayin}</small>
    </article>
  );
}

function FlowYearTable({ years }) {
  const groups = Array.from({ length: 10 }, (_, index) => years.slice(index * 10, index * 10 + 10));

  return (
    <div className={styles.flowYearPanel}>
      <div className={styles.flowTitle}>
        <h3>流年</h3>
      </div>
      <div className={styles.flowScroller}>
        <div className={styles.flowGrid}>
          {groups.map((group, index) => (
            <div key={index} className={styles.flowColumn}>
              <div className={styles.flowColumnHead}>
                {index * 10 + 1}-{index * 10 + group.length}岁
              </div>
              {group.map((item) => (
                <div key={`${item.year}-${item.full}`} className={styles.flowItem}>
                  <span>{item.virtualAge}岁</span>
                  <strong>{item.full}</strong>
                  <small>{item.year}</small>
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function BaZiChart() {
  const [params] = useSearchParams();
  const paramsKey = params.toString();
  const baZi = useMemo(() => chartFromParams(new URLSearchParams(paramsKey)), [paramsKey]);
  const birthplace = params.get('birthplace') || '120.0';
  const birthplaceSupported = resolveBirthplaceLongitude(params.get('birthplace')).supported;

  if (!baZi || baZi.solarYear < 1900 || baZi.solarYear > 2100) {
    return (
      <div className={styles.page}>
        <p className={styles.error}>请输入有效的出生日期，年份需在 1900–2100 之间；农历月份、闰月和日期也必须真实存在。</p>
        <Link to="/bazi/chart" className={styles.back}>← 重新输入</Link>
      </div>
    );
  }

  return (
    <div className={styles.page} data-chart-result>
      <Seo
        title={`八字排盘 · ${baZi.solarText} · 易解`}
        description={`易解八字排盘结果：${baZi.solarText}，展示四柱、十神、旺衰、纳音、神煞、大运与流年。`}
        path="/bazi/result"
      />
      <Link to="/bazi/chart" className={styles.backLink}>← 重新排盘</Link>

      <StewardPanel
        baZi={baZi}
        birthplace={birthplace}
        birthplaceLongitude={resolveBirthplaceLongitude(params.get('birthplace')).longitude ?? 120}
        birthplaceSupported={birthplaceSupported}
      />

      <section className={styles.pillars} aria-label="八字四柱">
        {PILLARS.map(([key, label]) => (
          <PillarCard key={key} label={label} pillar={baZi[key]} isDay={key === 'day'} />
        ))}
      </section>

      <div className={styles.stewardLuck} aria-label="主盘大运">
        {baZi.luckPillars.slice(0, 8).map((item) => (
          <span key={`${item.startAge}-${item.full}`}>
            {item.full}<small>{item.startAge}岁起</small>
          </span>
        ))}
      </div>

      <details className={styles.calculationDetails}>
        <summary>查看完整出生历法与计算规则</summary>
        <section className={styles.topInfo}>
          <div className={styles.infoLine}>
            <span>历法时间</span>
            <strong>公历：{baZi.solarText}</strong>
            <strong>农历：{baZi.lunarText}</strong>
          </div>
          <div className={styles.infoLine}>
            <span>节气</span>
            <strong>前一节气：{baZi.previousTermText}</strong>
            <strong>后一节气：{baZi.nextTermText}</strong>
          </div>
          <div className={styles.infoLine}>
            <span>起运</span>
            <strong>起运时差：{baZi.startAgeText}</strong>
            <strong>交运时间：{baZi.transitText}</strong>
          </div>
          <p className={styles.stewardFoot}>真太阳时按出生地经度与均时差校正；不同流派的子时换日口径可能不同。起运按出生瞬间到节气的实际时差折算（3日折1年、1日折4个月、1时辰折10天）。</p>
          {!birthplaceSupported && <p className={styles.stewardError}>未识别出生地，当前暂按东经 120°计算；请返回选择支持的省市名或输入经度。</p>}
        </section>
      </details>

      <section className={styles.section}>
        <div className={styles.sectionHead}>
          <h2>大运</h2>
        </div>
        <div className={styles.luckGrid}>
          {baZi.luckPillars.map((item) => (
            <LuckCard key={`${item.startAge}-${item.full}`} item={item} footer={`${item.startAge}岁起`} />
          ))}
        </div>
        <FlowYearTable years={baZi.annualLuck} />
      </section>

      <section className={styles.section}>
        <div className={styles.sectionHead}>
          <h2>神煞</h2>
        </div>
        <div className={styles.shenShaList}>
          {baZi.shenShaRows.map((row) => (
            <div key={`${row.label}-${row.base}`} className={styles.shenShaRow}>
              <strong>{row.label}<span>{row.base}</span></strong>
              <div>
                {row.items.map((item) => <i key={item}>{item}</i>)}
              </div>
            </div>
          ))}
        </div>
      </section>

      <BaZiAiReading baZi={baZi} birthplace={birthplace} />

    </div>
  );
}
