import { Lunar, LunarUtil, LunarYear, Solar } from 'lunar-javascript';
import { getChinaStandardTimeParts } from './dateTime.js';

export const STEMS = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
export const BRANCHES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];

const MONTH_BRANCHES = ['寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥', '子', '丑'];
const MONTH_STEM_START = {
  甲: 2, 己: 2,
  乙: 4, 庚: 4,
  丙: 6, 辛: 6,
  丁: 8, 壬: 8,
  戊: 0, 癸: 0,
};

const HOUR_STEM_START = {
  甲: 0, 己: 0,
  乙: 2, 庚: 2,
  丙: 4, 辛: 4,
  丁: 6, 壬: 6,
  戊: 8, 癸: 8,
};

export const STEM_META = {
  甲: { element: '木', yinYang: '阳' },
  乙: { element: '木', yinYang: '阴' },
  丙: { element: '火', yinYang: '阳' },
  丁: { element: '火', yinYang: '阴' },
  戊: { element: '土', yinYang: '阳' },
  己: { element: '土', yinYang: '阴' },
  庚: { element: '金', yinYang: '阳' },
  辛: { element: '金', yinYang: '阴' },
  壬: { element: '水', yinYang: '阳' },
  癸: { element: '水', yinYang: '阴' },
};

export const BRANCH_META = {
  子: { element: '水', hidden: ['癸'] },
  丑: { element: '土', hidden: ['己', '癸', '辛'] },
  寅: { element: '木', hidden: ['甲', '丙', '戊'] },
  卯: { element: '木', hidden: ['乙'] },
  辰: { element: '土', hidden: ['戊', '乙', '癸'] },
  巳: { element: '火', hidden: ['丙', '庚', '戊'] },
  午: { element: '火', hidden: ['丁', '己'] },
  未: { element: '土', hidden: ['己', '丁', '乙'] },
  申: { element: '金', hidden: ['庚', '壬', '戊'] },
  酉: { element: '金', hidden: ['辛'] },
  戌: { element: '土', hidden: ['戊', '辛', '丁'] },
  亥: { element: '水', hidden: ['壬', '甲'] },
};

const GENERATES = { 木: '火', 火: '土', 土: '金', 金: '水', 水: '木' };
const OVERCOMES = { 木: '土', 土: '水', 水: '火', 火: '金', 金: '木' };
const YANG_YEAR_STEMS = new Set(['甲', '丙', '戊', '庚', '壬']);
const GROWTH_STAGES = ['长生', '沐浴', '冠带', '临官', '帝旺', '衰', '病', '死', '墓', '绝', '胎', '养'];
const GROWTH_START = {
  甲: '亥', 乙: '午',
  丙: '寅', 丁: '酉',
  戊: '寅', 己: '酉',
  庚: '巳', 辛: '子',
  壬: '申', 癸: '卯',
};
const YIN_STEMS = new Set(['乙', '丁', '己', '辛', '癸']);

const NOBLEMAN = {
  甲: ['丑', '未'], 戊: ['丑', '未'], 庚: ['丑', '未'],
  乙: ['子', '申'], 己: ['子', '申'],
  丙: ['亥', '酉'], 丁: ['亥', '酉'],
  壬: ['卯', '巳'], 癸: ['卯', '巳'],
  辛: ['寅', '午'],
};

const WENCHANG = {
  甲: '巳', 乙: '午', 丙: '申', 丁: '酉', 戊: '申',
  己: '酉', 庚: '亥', 辛: '子', 壬: '寅', 癸: '卯',
};

const YANG_REN = {
  甲: '卯', 乙: '辰', 丙: '午', 丁: '未', 戊: '午',
  己: '未', 庚: '酉', 辛: '戌', 壬: '子', 癸: '丑',
};

const BRANCH_GROUPS = [
  { branches: ['申', '子', '辰'], horse: '寅', peach: '酉', canopy: '辰' },
  { branches: ['寅', '午', '戌'], horse: '申', peach: '卯', canopy: '戌' },
  { branches: ['巳', '酉', '丑'], horse: '亥', peach: '午', canopy: '丑' },
  { branches: ['亥', '卯', '未'], horse: '巳', peach: '子', canopy: '未' },
];

const REGION_PREFIXES = new Map([
  ['河北', '河北'], ['山西', '山西'], ['内蒙古', '内蒙古'], ['辽宁', '辽宁'], ['吉林', '吉林'],
  ['黑龙江', '黑龙江'], ['江苏', '江苏'], ['浙江', '浙江'], ['安徽', '安徽'], ['福建', '福建'],
  ['江西', '江西'], ['山东', '山东'], ['河南', '河南'], ['湖北', '湖北'], ['湖南', '湖南'],
  ['广东', '广东'], ['广西', '广西'], ['海南', '海南'], ['四川', '四川'], ['贵州', '贵州'],
  ['云南', '云南'], ['西藏', '西藏'], ['陕西', '陕西'], ['甘肃', '甘肃'], ['青海', '青海'],
  ['宁夏', '宁夏'], ['新疆', '新疆'],
]);

const BIRTHPLACE_LONGITUDES = {
  北京: 116.4, 天津: 117.2, 河北: 114.5, 山西: 112.5, 内蒙古: 111.8,
  辽宁: 123.4, 吉林: 125.3, 黑龙江: 126.6, 上海: 121.4, 江苏: 118.8,
  浙江: 120.2, 安徽: 117.3, 福建: 119.3, 江西: 115.9, 山东: 117.0,
  河南: 113.7, 湖北: 114.3, 湖南: 112.9, 广东: 113.3, 广西: 108.4,
  海南: 110.3, 重庆: 106.5, 四川: 104.1, 贵州: 106.6, 云南: 102.7,
  西藏: 91.1, 陕西: 108.9, 甘肃: 103.8, 青海: 101.8, 宁夏: 106.3,
  新疆: 87.6, 香港: 114.1, 澳门: 113.5, 台湾: 121.5,
};

const CITY_LONGITUDES = {
  北京: 116.4, 天津: 117.2, 上海: 121.4, 重庆: 106.5,
  石家庄: 114.5, 唐山: 118.2, 秦皇岛: 119.6, 邯郸: 114.5, 保定: 115.5,
  太原: 112.5, 大同: 113.3, 呼和浩特: 111.8, 包头: 109.8, 鄂尔多斯: 109.8,
  沈阳: 123.4, 大连: 121.6, 鞍山: 122.9, 长春: 125.3, 吉林市: 126.5,
  哈尔滨: 126.6, 齐齐哈尔: 123.9, 牡丹江: 129.6,
  南京: 118.8, 苏州: 120.6, 无锡: 120.3, 常州: 119.9, 南通: 120.9, 徐州: 117.2, 扬州: 119.4,
  杭州: 120.2, 宁波: 121.5, 温州: 120.7, 嘉兴: 120.8, 绍兴: 120.6, 金华: 119.6,
  合肥: 117.3, 福州: 119.3, 厦门: 118.1, 泉州: 118.7, 南昌: 115.9,
  济南: 117.0, 青岛: 120.3, 烟台: 121.4, 潍坊: 119.2, 临沂: 118.4,
  郑州: 113.7, 洛阳: 112.5, 开封: 114.3, 南阳: 112.5,
  武汉: 114.3, 宜昌: 111.3, 襄阳: 112.1, 长沙: 112.9, 岳阳: 113.1,
  衡阳: 112.6, 株洲: 113.1, 湘潭: 112.9, 常德: 111.7, 郴州: 113.0,
  广州: 113.3, 深圳: 114.1, 佛山: 113.1, 东莞: 113.8, 珠海: 113.6, 中山: 113.4, 惠州: 114.4, 汕头: 116.7,
  南宁: 108.4, 桂林: 110.3, 柳州: 109.4, 北海: 109.1, 海口: 110.3, 三亚: 109.5,
  成都: 104.1, 绵阳: 104.7, 德阳: 104.4, 乐山: 103.8, 泸州: 105.4, 宜宾: 104.6, 贵阳: 106.6,
  昆明: 102.7, 大理: 100.2, 丽江: 100.2, 曲靖: 103.8,
  西安: 108.9, 宝鸡: 107.1, 榆林: 109.7, 兰州: 103.8, 天水: 105.7, 西宁: 101.8, 银川: 106.3,
  乌鲁木齐: 87.6, 库尔勒: 86.1, 伊宁: 81.3, 喀什: 75.99, 拉萨: 91.1, 日喀则: 88.9,
  香港: 114.1, 澳门: 113.5, 台北: 121.5, 台南: 120.2, 高雄: 120.3,
};

const SHANGHAI_TIME_ZONE = 'Asia/Shanghai';
const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;

function pad(value) {
  return String(value).padStart(2, '0');
}

function utcParts(date) {
  return {
    year: date.getUTCFullYear(),
    month: date.getUTCMonth() + 1,
    day: date.getUTCDate(),
    hour: date.getUTCHours(),
    minute: date.getUTCMinutes(),
    second: date.getUTCSeconds(),
  };
}

function solarFromParts(parts) {
  return Solar.fromYmdHms(parts.year, parts.month, parts.day, parts.hour, parts.minute, parts.second || 0);
}

function datePartsInTimeZone(date, timeZone) {
  if (timeZone === SHANGHAI_TIME_ZONE) return getChinaStandardTimeParts(date);
  const values = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date).reduce((parts, item) => {
    if (item.type !== 'literal') parts[item.type] = Number(item.value);
    return parts;
  }, {});

  return {
    year: values.year,
    month: values.month,
    day: values.day,
    hour: values.hour,
    minute: values.minute,
    second: values.second,
  };
}

export function dateFromChinaWallTime(year, month, day, hour = 0, minute = 0, second = 0) {
  const values = [year, month, day, hour, minute, second].map(Number);
  const [numericYear, numericMonth, numericDay, numericHour, numericMinute, numericSecond] = values;
  if (!values.every(Number.isInteger) || numericYear < 1 || numericMonth < 1 || numericMonth > 12 || numericDay < 1 || numericHour < 0 || numericHour > 23 || numericMinute < 0 || numericMinute > 59 || numericSecond < 0 || numericSecond > 59) {
    return new Date(Number.NaN);
  }
  const daysInMonth = new Date(Date.UTC(numericYear, numericMonth, 0)).getUTCDate();
  if (numericDay > daysInMonth) return new Date(Number.NaN);
  return new Date(Date.UTC(numericYear, numericMonth - 1, numericDay, numericHour, numericMinute, numericSecond) - 8 * HOUR_MS);
}

function trueSolarInstant(parts, longitude) {
  const dayOfYear = Math.floor((Date.UTC(parts.year, parts.month - 1, parts.day) - Date.UTC(parts.year, 0, 1)) / 86400000) + 1;
  const b = 2 * Math.PI * (dayOfYear - 81) / 365;
  const equationOfTime = 9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b);
  const longitudeOffset = 4 * (longitude - 120);
  const civilWallTime = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second);
  return civilWallTime + (equationOfTime + longitudeOffset) * MINUTE_MS;
}

export function resolveBirthplaceLongitude(value) {
  if (value === null || value === undefined || String(value).trim() === '') {
    return { longitude: 120, source: 'default', label: '东八区标准经度', supported: true };
  }
  const text = String(value).trim();
  const numeric = Number(text);
  if (Number.isFinite(numeric) && numeric >= -180 && numeric <= 180) {
    return { longitude: numeric, source: 'longitude', label: `${numeric}°`, supported: true };
  }
  const compact = text.replace(/\s+/g, '');
  const city = Object.keys(CITY_LONGITUDES).sort((left, right) => right.length - left.length).find((name) => compact.includes(name));
  if (city) return { longitude: CITY_LONGITUDES[city], source: 'city', label: city, supported: true };
  if (BIRTHPLACE_LONGITUDES[compact] !== undefined) {
    return { longitude: BIRTHPLACE_LONGITUDES[compact], source: 'region', label: compact, supported: true };
  }
  const region = [...REGION_PREFIXES.keys()].sort((left, right) => right.length - left.length).find((name) => compact.includes(name));
  if (region) {
    const label = REGION_PREFIXES.get(region);
    return { longitude: BIRTHPLACE_LONGITUDES[label], source: 'region', label, supported: true };
  }
  for (const [name, longitude] of Object.entries(BIRTHPLACE_LONGITUDES)) {
    if (compact.includes(name)) return { longitude, source: 'region', label: name, supported: true };
  }
  return { longitude: null, source: 'unknown', label: text, supported: false };
}

export function getBirthplaceLongitude(value) {
  return resolveBirthplaceLongitude(value).longitude;
}

function toSolar(date) {
  return solarFromParts(datePartsInTimeZone(date, SHANGHAI_TIME_ZONE));
}

function toDateFromSolar(solar) {
  return dateFromChinaWallTime(
    solar.getYear(),
    solar.getMonth(),
    solar.getDay(),
    solar.getHour(),
    solar.getMinute(),
    solar.getSecond(),
  );
}

function stemBranch(full) {
  return { stem: full[0], branch: full[1], full };
}

function pillarFromCycle(index) {
  const normalized = ((index % 60) + 60) % 60;
  const full = STEMS[normalized % 10] + BRANCHES[normalized % 12];
  return stemBranch(full);
}

function formatSolarDateTime(date) {
  const parts = datePartsInTimeZone(date, SHANGHAI_TIME_ZONE);
  return `${parts.year}年${parts.month}月${parts.day}日 ${pad(parts.hour)}:${pad(parts.minute)}`;
}

function formatLunarDateTime(lunar, hour, minute) {
  return `${lunar.toString()} ${pad(hour)}:${pad(minute)}`;
}

function formatTerm(term) {
  if (!term) return '未取到节气';
  return `${term.name} ${formatSolarDateTime(term.date)}`;
}

function normalizeTerm(term) {
  if (!term) return null;
  const solar = term.getSolar();
  return {
    name: term.getName(),
    date: toDateFromSolar(solar),
  };
}

function getSolarTerms(lunar) {
  return {
    previous: normalizeTerm(lunar.getPrevJieQi(false)),
    next: normalizeTerm(lunar.getNextJieQi(false)),
    previousJie: normalizeTerm(lunar.getPrevJie(false)),
    nextJie: normalizeTerm(lunar.getNextJie(false)),
  };
}

function getProsperity(stem, branch) {
  const startBranch = GROWTH_START[stem];
  const startIndex = BRANCHES.indexOf(startBranch);
  const branchIndex = BRANCHES.indexOf(branch);
  if (startIndex < 0 || branchIndex < 0) return '';

  const offset = YIN_STEMS.has(stem)
    ? (startIndex - branchIndex + 12) % 12
    : (branchIndex - startIndex + 12) % 12;
  return GROWTH_STAGES[offset];
}

function getBranchGroup(branch) {
  return BRANCH_GROUPS.find((group) => group.branches.includes(branch)) || BRANCH_GROUPS[0];
}

export function getHourBranchIndex(hour) {
  return Math.floor((Number(hour) + 1) / 2) % 12;
}

export function getYearPillar(yearOrDate) {
  if (yearOrDate instanceof Date) {
    return stemBranch(toSolar(yearOrDate).getLunar().getYearInGanZhiExact());
  }

  const year = Number(yearOrDate);
  const index = year - 1984;
  return pillarFromCycle(index);
}

export function getMonthPillar(yearStemOrDate, month) {
  if (yearStemOrDate instanceof Date) {
    return stemBranch(toSolar(yearStemOrDate).getLunar().getMonthInGanZhiExact());
  }

  const yearStem = yearStemOrDate;
  const branch = MONTH_BRANCHES[((Number(month) - 1) % 12 + 12) % 12];
  return getMonthPillarByBranch(yearStem, branch);
}

export function getMonthPillarByBranch(yearStem, branch) {
  const startStem = MONTH_STEM_START[yearStem] ?? 2;
  const offset = MONTH_BRANCHES.indexOf(branch);
  const stem = STEMS[(startStem + offset + 10) % 10];
  return { stem, branch, full: stem + branch };
}

export function getDayPillar(date) {
  return stemBranch(toSolar(date).getLunar().getDayInGanZhi());
}

export function getHourPillar(dayStem, hour) {
  const branchIndex = getHourBranchIndex(hour);
  const startStem = HOUR_STEM_START[dayStem] ?? 0;
  const stem = STEMS[(startStem + branchIndex) % 10];
  const branch = BRANCHES[branchIndex];
  return { stem, branch, full: stem + branch };
}

export function getTenGod(dayStem, targetStem) {
  if (!dayStem || !targetStem) return '';
  const day = STEM_META[dayStem];
  const target = STEM_META[targetStem];
  if (!day || !target) return '';

  const samePolarity = day.yinYang === target.yinYang;
  if (day.element === target.element) return samePolarity ? '比肩' : '劫财';
  if (GENERATES[day.element] === target.element) return samePolarity ? '食神' : '伤官';
  if (GENERATES[target.element] === day.element) return samePolarity ? '偏印' : '正印';
  if (OVERCOMES[day.element] === target.element) return samePolarity ? '偏财' : '正财';
  if (OVERCOMES[target.element] === day.element) return samePolarity ? '七杀' : '正官';
  return '';
}

function enrichPillar(pillar, dayStem, role) {
  const stemMeta = STEM_META[pillar.stem];
  const branchMeta = BRANCH_META[pillar.branch];
  const hidden = branchMeta.hidden.map((stem) => ({
    stem,
    tenGod: getTenGod(dayStem, stem),
    element: STEM_META[stem].element,
  }));

  return {
    ...pillar,
    role,
    stemElement: stemMeta.element,
    stemYinYang: stemMeta.yinYang,
    branchElement: branchMeta.element,
    fiveElementText: `${stemMeta.yinYang}${stemMeta.element} · ${branchMeta.element}`,
    hidden,
    hiddenText: hidden.map((item) => `${item.stem}${item.tenGod}`).join('、'),
    tenGod: role === 'day' ? '日主' : getTenGod(dayStem, pillar.stem),
    prosperity: getProsperity(dayStem, pillar.branch),
    nayin: LunarUtil.NAYIN[pillar.full] || '',
  };
}

function getLuckDirection(yearStem, gender) {
  const yangYear = YANG_YEAR_STEMS.has(yearStem);
  const male = gender === 'male';
  return (yangYear && male) || (!yangYear && !male) ? 'forward' : 'backward';
}

function formatStartAge(yun) {
  const parts = [
    [yun.getStartYear(), '年'],
    [yun.getStartMonth(), '个月'],
    [yun.getStartDay(), '天'],
    [yun.getStartHour(), '小时'],
  ].filter(([value]) => value > 0);
  return parts.length ? parts.map(([value, unit]) => `${value}${unit}`).join('') : '不足一小时';
}

function buildLuckPillars({ yun, dayStem }) {
  return yun.getDaYun(9).slice(1, 9).map((period) => {
    const pillar = stemBranch(period.getGanZhi());
    return {
      ...enrichPillar(pillar, dayStem, 'luck'),
      startAge: period.getStartAge(),
      startYear: period.getStartYear(),
      endYear: period.getEndYear(),
    };
  });
}

function getAnnualLuckStartYear(civilYear, yearPillar) {
  const currentYearPillar = getYearPillar(civilYear);
  if (currentYearPillar.full === yearPillar.full) return civilYear;
  if (civilYear > 1 && getYearPillar(civilYear - 1).full === yearPillar.full) return civilYear - 1;
  return civilYear;
}

function buildAnnualLuck({ birthYear, yearPillar, dayStem }) {
  const startYear = getAnnualLuckStartYear(birthYear, yearPillar);
  return Array.from({ length: 100 }, (_, index) => {
    const year = startYear + index;
    const pillar = getYearPillar(year);
    return {
      ...enrichPillar(pillar, dayStem, 'annual'),
      year,
      virtualAge: index + 1,
    };
  });
}

export function getLunarLeapMonth(year) {
  const numericYear = Number(year);
  if (!Number.isInteger(numericYear) || numericYear < 1900 || numericYear > 2100) return 0;
  try {
    return LunarYear.fromYear(numericYear).getLeapMonth();
  } catch {
    return 0;
  }
}

export function getLunarMonthDays(year, month, isLeapMonth = false) {
  const numericYear = Number(year);
  const numericMonth = Number(month);
  if (!Number.isInteger(numericYear) || numericYear < 1900 || numericYear > 2100) return 0;
  if (!Number.isInteger(numericMonth) || numericMonth < 1 || numericMonth > 12) return 0;
  try {
    return LunarYear.fromYear(numericYear).getMonth(isLeapMonth ? -numericMonth : numericMonth)?.getDayCount() || 0;
  } catch {
    return 0;
  }
}

export function getVoidBranches(dayPillar) {
  const stemIndex = STEMS.indexOf(dayPillar.stem);
  const branchIndex = BRANCHES.indexOf(dayPillar.branch);
  if (stemIndex < 0 || branchIndex < 0) return '';
  const cycleStartBranch = (branchIndex - stemIndex + 12) % 12;
  return `${BRANCHES[(cycleStartBranch + 10) % 12]}、${BRANCHES[(cycleStartBranch + 11) % 12]}`;
}

function formatShenShaTargets(name, branches) {
  return `${name}：${Array.isArray(branches) ? branches.join('、') : branches}`;
}

function branchShenSha(branch) {
  const group = getBranchGroup(branch);
  return [
    formatShenShaTargets('驿马', group.horse),
    formatShenShaTargets('桃花', group.peach),
    formatShenShaTargets('华盖', group.canopy),
  ];
}

function stemShenSha(stem) {
  return [
    formatShenShaTargets('天乙贵人', NOBLEMAN[stem] || []),
    formatShenShaTargets('文昌', WENCHANG[stem]),
    formatShenShaTargets('羊刃', YANG_REN[stem]),
  ].filter((item) => !item.endsWith('：'));
}

function buildShenShaRows(pillars, voidBranches) {
  return [
    { label: '年干', base: pillars.year.stem, items: stemShenSha(pillars.year.stem) },
    { label: '年支', base: pillars.year.branch, items: branchShenSha(pillars.year.branch) },
    { label: '月支', base: pillars.month.branch, items: branchShenSha(pillars.month.branch) },
    { label: '日干', base: pillars.day.stem, items: stemShenSha(pillars.day.stem) },
    { label: '日支', base: pillars.day.branch, items: [...branchShenSha(pillars.day.branch), `空亡：${voidBranches}`] },
  ];
}

function buildChart(date, { gender = 'male', calendarType = 'solar', inputText = '', longitude = 120 } = {}) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) throw new RangeError('出生时间无效，请检查日期和时间。');
  const timeZone = 'Asia/Shanghai';
  const timeZoneParts = datePartsInTimeZone(date, timeZone);
  const standardSolar = solarFromParts(timeZoneParts);
  const standardLunar = standardSolar.getLunar();
  const normalizedLongitude = Number.isFinite(Number(longitude)) && Number(longitude) >= -180 && Number(longitude) <= 180
    ? Number(longitude)
    : 120;
  const trueSolarWallTime = new Date(trueSolarInstant(timeZoneParts, normalizedLongitude));
  const trueSolarParts = utcParts(trueSolarWallTime);
  const trueSolar = solarFromParts(trueSolarParts);
  const eightChar = trueSolar.getLunar().getEightChar();
  const dayLunar = trueSolar.getLunar();
  const lunar = dayLunar;
  const terms = getSolarTerms(standardLunar);
  const yearPillar = stemBranch(standardLunar.getYearInGanZhiExact());
  const monthPillar = stemBranch(standardLunar.getMonthInGanZhiExact());
  const dayPillar = stemBranch(eightChar.getDay());
  const hourPillar = stemBranch(eightChar.getTime());
  const dayStem = dayPillar.stem;

  const pillars = {
    year: enrichPillar(yearPillar, dayStem, 'year'),
    month: enrichPillar(monthPillar, dayStem, 'month'),
    day: enrichPillar(dayPillar, dayStem, 'day'),
    hour: enrichPillar(hourPillar, dayStem, 'hour'),
  };
  const normalizedGender = gender === 'female' ? 'female' : 'male';
  const direction = getLuckDirection(pillars.year.stem, normalizedGender);
  const yun = standardLunar.getEightChar().getYun(normalizedGender === 'female' ? 0 : 1, 2);
  const startSolar = yun.getStartSolar();
  const targetJie = direction === 'forward' ? terms.nextJie : terms.previousJie;
  const startAge = {
    years: yun.getStartYear(),
    months: yun.getStartMonth(),
    days: yun.getStartDay(),
    hours: yun.getStartHour(),
    text: formatStartAge(yun),
  };
  const transitDate = new Date(Date.UTC(
    startSolar.getYear(), startSolar.getMonth() - 1, startSolar.getDay(),
    startSolar.getHour() - 8, startSolar.getMinute(), startSolar.getSecond(),
  ));
  const voidBranches = getVoidBranches(pillars.day);

  return {
    ...pillars,
    pillars,
    solarDate: date,
    solarYear: timeZoneParts.year,
    solarInputText: `${timeZoneParts.year}-${pad(timeZoneParts.month)}-${pad(timeZoneParts.day)} ${pad(timeZoneParts.hour)}:${pad(timeZoneParts.minute)}`,
    lunar,
    calendarType,
    inputText,
    solarText: `${timeZoneParts.year}年${timeZoneParts.month}月${timeZoneParts.day}日 ${pad(timeZoneParts.hour)}:${pad(timeZoneParts.minute)}`,
    trueSolarText: `${trueSolarParts.year}年${trueSolarParts.month}月${trueSolarParts.day}日 ${pad(trueSolarParts.hour)}:${pad(trueSolarParts.minute)}`,
    timeZone,
    dayDivideRule: '子初时干按次日干；日柱按午夜换日（lunar-javascript EightChar sect 2）',
    lunarText: formatLunarDateTime(lunar, trueSolarParts.hour, trueSolarParts.minute),
    previousTerm: terms.previous,
    nextTerm: terms.next,
    previousJie: terms.previousJie,
    nextJie: terms.nextJie,
    previousTermText: formatTerm(terms.previous),
    nextTermText: formatTerm(terms.next),
    gender: normalizedGender,
    genderText: normalizedGender === 'male' ? '男' : '女',
    yearPolarity: YANG_YEAR_STEMS.has(pillars.year.stem) ? '阳年' : '阴年',
    direction,
    directionText: direction === 'forward' ? '顺排' : '逆排',
    luckRuleText: `${YANG_YEAR_STEMS.has(pillars.year.stem) ? '阳年' : '阴年'}${normalizedGender === 'male' ? '男' : '女'}${direction === 'forward' ? '顺排' : '逆排'}`,
    startAge,
    startAgeText: startAge.text,
    transitDate,
    transitText: formatSolarDateTime(transitDate),
    luckTargetTerm: targetJie,
    luckPillars: buildLuckPillars({ yun, dayStem }),
    annualLuck: buildAnnualLuck({ birthYear: timeZoneParts.year, yearPillar, dayStem }),
    shenShaRows: buildShenShaRows(pillars, voidBranches),
    voidBranches,
    dayMaster: {
      stem: dayStem,
      ...STEM_META[dayStem],
      prosperity: getProsperity(dayStem, pillars.day.branch),
    },
  };
}

export function calculateBaZi(year, month, day, hour = 0, minute = 0, options = {}) {
  const date = dateFromChinaWallTime(year, month, day, hour, minute);
  if (Number.isNaN(date.getTime())) throw new RangeError('出生日期或时间无效，请检查输入。');
  return calculateBaZiFromDate(date, options);
}

export function calculateBaZiFromDate(date, options = {}) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) throw new RangeError('出生日期或时间无效，请检查输入。');
  const shanghaiParts = datePartsInTimeZone(date, SHANGHAI_TIME_ZONE);
  const shanghaiDate = dateFromChinaWallTime(shanghaiParts.year, shanghaiParts.month, shanghaiParts.day, shanghaiParts.hour, shanghaiParts.minute, shanghaiParts.second);
  return buildChart(shanghaiDate, { ...options, calendarType: options.calendarType || 'solar' });
}

export function calculateBaZiFromLunar({ year, month, day, hour = 0, minute = 0, gender = 'male', isLeapMonth = false, longitude = 120 }) {
  const lunarYear = Number(year);
  const lunarMonth = Number(month);
  const lunarDay = Number(day);
  if (!Number.isInteger(lunarYear) || lunarYear < 1900 || lunarYear > 2100) throw new RangeError('出生年份需在 1900–2100 年之间。');
  if (!Number.isInteger(lunarMonth) || lunarMonth < 1 || lunarMonth > 12) throw new RangeError('请输入有效的农历月份。');
  if (isLeapMonth && LunarYear.fromYear(lunarYear).getLeapMonth() !== lunarMonth) throw new RangeError('该年份没有所选的农历闰月。');
  const signedMonth = isLeapMonth ? -lunarMonth : lunarMonth;
  const monthLength = getLunarMonthDays(lunarYear, lunarMonth, isLeapMonth);
  if (!Number.isInteger(lunarDay) || lunarDay < 1 || lunarDay > monthLength) throw new RangeError(`该农历月份只有 ${monthLength} 天，请选择有效的日期。`);
  if (!Number.isInteger(Number(hour)) || Number(hour) < 0 || Number(hour) > 23 || !Number.isInteger(Number(minute)) || Number(minute) < 0 || Number(minute) > 59) throw new RangeError('请输入有效的出生时辰。');

  const lunar = Lunar.fromYmdHms(lunarYear, signedMonth, lunarDay, Number(hour), Number(minute), 0);
  const solar = lunar.getSolar();
  const date = dateFromChinaWallTime(solar.getYear(), solar.getMonth(), solar.getDay(), solar.getHour(), solar.getMinute(), solar.getSecond());
  return buildChart(date, {
    gender,
    longitude,
    calendarType: 'lunar',
    inputText: `农历${year}年${isLeapMonth ? '闰' : ''}${month}月${day}日 ${pad(hour)}:${pad(minute)}`,
  });
}

export function countFiveElements(pillars) {
  const counts = { 木: 0, 火: 0, 土: 0, 金: 0, 水: 0 };
  pillars.forEach((pillar) => {
    counts[pillar.stemElement] += 1;
    counts[pillar.branchElement] += 1;
    pillar.hidden.forEach((item) => { counts[item.element] += 0.5; });
  });
  return counts;
}

export function parseDateTimeParts(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(value || '');
  if (!match) return null;
  const [, year, month, day, hour, minute] = match;
  const parts = {
    year: Number(year),
    month: Number(month),
    day: Number(day),
    hour: Number(hour),
    minute: Number(minute),
  };
  const parsed = dateFromChinaWallTime(parts.year, parts.month, parts.day, parts.hour, parts.minute);
  return Number.isNaN(parsed.getTime()) ? null : parts;
}
