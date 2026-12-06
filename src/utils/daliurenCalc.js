import { Solar } from 'lunar-javascript';
import { BRANCHES, BRANCH_META, STEMS, STEM_META, getDayPillar, getHourBranchIndex } from './baziCalc.js';
import { getDatePartsInTimeZone } from './dateTime.js';

export const EARTH_PLATE = ['巳', '午', '未', '申', '辰', '', '酉', '卯', '', '戌', '寅', '丑', '子', '亥'];
export const GENERAL_BRANCHES = ['贵人', '腾蛇', '朱雀', '六合', '勾陈', '青龙', '天空', '白虎', '太常', '玄武', '太阴', '天后'];
export const MONTH_GENERAL_BY_MID_TERM = {
  雨水: '亥', 春分: '戌', 谷雨: '酉', 小满: '申', 夏至: '未', 大暑: '午',
  处暑: '巳', 秋分: '辰', 霜降: '卯', 小雪: '寅', 冬至: '丑', 大寒: '子',
};
export const STEM_DAY_NOBLE_BRANCHES = {
  甲: { day: '丑', night: '未' }, 戊: { day: '丑', night: '未' }, 庚: { day: '丑', night: '未' },
  乙: { day: '子', night: '申' }, 己: { day: '子', night: '申' },
  丙: { day: '亥', night: '酉' }, 丁: { day: '亥', night: '酉' },
  壬: { day: '巳', night: '卯' }, 癸: { day: '巳', night: '卯' }, 辛: { day: '午', night: '寅' },
};

/* Twelve-general ordering and placement adapted from Crazycreate/liuyao (MIT License). */

const STEM_PALACE = {
  甲: '寅', 乙: '辰', 丙: '巳', 丁: '未', 戊: '巳',
  己: '未', 庚: '申', 辛: '戌', 壬: '亥', 癸: '丑',
};
const STEMS_BY_PALACE = Object.entries(STEM_PALACE).reduce((result, [stem, palace]) => {
  result[palace] ||= [];
  result[palace].push(stem);
  return result;
}, {});
const ELEMENT_BY_STEM = Object.fromEntries(Object.entries(STEM_META).map(([stem, item]) => [stem, item.element]));
const ELEMENT_BY_BRANCH = Object.fromEntries(Object.entries(BRANCHES.reduce((result, branch) => {
  result[branch] = BRANCH_META[branch].element;
  return result;
}, {})));
const CONTROLS = { 木: '土', 土: '水', 水: '火', 火: '金', 金: '木' };
const YANG_STEMS = new Set(['甲', '丙', '戊', '庚', '壬']);
const YANG_BRANCHES = new Set(['子', '寅', '辰', '午', '申', '戌']);
const BRANCH_SEASON = {
  寅: '孟', 申: '孟', 巳: '孟', 亥: '孟',
  子: '仲', 午: '仲', 卯: '仲', 酉: '仲',
  辰: '季', 戌: '季', 丑: '季', 未: '季',
};
const PUNISHMENT = {
  子: '卯', 卯: '子', 寅: '巳', 巳: '申', 申: '寅', 丑: '戌', 戌: '未', 未: '丑',
  辰: '辰', 午: '午', 酉: '酉', 亥: '亥',
};
const TRAVEL_HORSE = {
  子: '寅', 辰: '寅', 申: '寅', 寅: '申', 午: '申', 戌: '申',
  巳: '亥', 酉: '亥', 丑: '亥', 亥: '巳', 卯: '巳', 未: '巳',
};

/* Twelve-general ordering/placement follows Crazycreate/liuyao (MIT, README license notice). */

function rotate(values, offset) {
  const start = ((offset % values.length) + values.length) % values.length;
  return values.map((_, index) => values[(index + start) % values.length]);
}

function mapBranchesToRing(values) {
  const byBranch = Object.fromEntries(BRANCHES.map((branch, index) => [branch, values[index]]));
  return EARTH_PLATE.map((branch) => (branch ? byBranch[branch] || '' : ''));
}

function previousMidTerm(date) {
  const parts = getDatePartsInTimeZone(date, 'Asia/Shanghai');
  return Solar.fromYmdHms(parts.year, parts.month, parts.day, parts.hour, parts.minute, parts.second)
    .getLunar()
    .getPrevQi(false);
}

function getMonthGeneral(date) {
  const term = previousMidTerm(date);
  const monthGeneral = MONTH_GENERAL_BY_MID_TERM[term?.getName()];
  if (!monthGeneral) throw new Error('无法从当前节气确定月将');
  return { monthGeneral, midTerm: term.getName() };
}

function getHeavenPlate(monthGeneral, hourIndex) {
  const offset = (BRANCHES.indexOf(monthGeneral) - hourIndex + BRANCHES.length) % BRANCHES.length;
  return rotate(BRANCHES, offset);
}

function getFourLessons(dayPillar, heavenPlate) {
  const dayPalace = STEM_PALACE[dayPillar.stem];
  const dayUpper = heavenPlate[BRANCHES.indexOf(dayPalace)];
  const branchUpper = heavenPlate[BRANCHES.indexOf(dayPillar.branch)];
  return [
    { name: '一课', upper: dayUpper, lower: dayPillar.stem, lowerBranch: dayPalace, kind: '干阳' },
    { name: '二课', upper: heavenPlate[BRANCHES.indexOf(dayUpper)], lower: dayUpper, lowerBranch: dayUpper, kind: '干阴' },
    { name: '三课', upper: branchUpper, lower: dayPillar.branch, lowerBranch: dayPillar.branch, kind: '支阳' },
    { name: '四课', upper: heavenPlate[BRANCHES.indexOf(branchUpper)], lower: branchUpper, lowerBranch: branchUpper, kind: '支阴' },
  ];
}

function courseRelation(lesson) {
  const upperElement = ELEMENT_BY_BRANCH[lesson.upper];
  const lowerElement = ELEMENT_BY_BRANCH[lesson.lower] || ELEMENT_BY_STEM[lesson.lower];
  if (CONTROLS[lowerElement] === upperElement) return '下贼上';
  if (CONTROLS[upperElement] === lowerElement) return '上克下';
  return '无克';
}

export function getShehaiDepth(upper, heavenPlate, relation = '下贼上') {
  const current = heavenPlate.indexOf(upper);
  const home = BRANCHES.indexOf(upper);
  const upperElement = ELEMENT_BY_BRANCH[upper];
  let depth = 0;
  for (let index = current; index !== home; index = (index + 1) % BRANCHES.length) {
    const branch = BRANCHES[index];
    const elements = [ELEMENT_BY_BRANCH[branch], ...(STEMS_BY_PALACE[branch] || []).map((stem) => ELEMENT_BY_STEM[stem])];
    depth += elements.filter((element) => relation === '下贼上'
      ? CONTROLS[element] === upperElement
      : CONTROLS[upperElement] === element).length;
  }
  return depth;
}

function uniqueCandidates(courses) {
  const seen = new Set();
  return courses.filter(({ lesson }) => {
    const key = `${lesson.upper}:${lesson.lowerBranch}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  }).filter((course, index, all) => all.findIndex(({ lesson }) => lesson.upper === course.lesson.upper) === index);
}

function selectByShehai(candidates, dayPillar, lessons, heavenPlate) {
  const measured = candidates.map((course) => ({
    ...course,
    depth: getShehaiDepth(course.lesson.upper, heavenPlate, course.relation),
    season: BRANCH_SEASON[course.lesson.upper],
  }));
  const greatest = Math.max(...measured.map(({ depth }) => depth));
  const tied = measured.filter(({ depth }) => depth === greatest);
  if (tied.length === 1) return { first: tied[0].lesson.upper, verified: true };
  const meng = tied.filter(({ season }) => season === '孟');
  if (meng.length === 1) return { first: meng[0].lesson.upper, verified: true };
  if (meng.length > 1) return { first: meng[0].lesson.upper, verified: false };
  const zhong = tied.filter(({ season }) => season === '仲');
  if (zhong.length === 1) return { first: zhong[0].lesson.upper, verified: true };
  if (zhong.length > 1) return { first: zhong[0].lesson.upper, verified: false };
  const fallback = tied.find(({ lesson }) => YANG_STEMS.has(dayPillar.stem)
    ? lesson.kind.startsWith('干')
    : lesson.kind.startsWith('支')) || tied[0];
  return { first: fallback.lesson.upper, verified: false };
}

function getPlatePattern(heavenPlate) {
  if (heavenPlate.every((branch, index) => branch === BRANCHES[index])) return '伏吟';
  if (heavenPlate.every((branch, index) => branch === BRANCHES[(index + 6) % BRANCHES.length])) return '返吟';
  return '';
}

function nextHeaven(heavenPlate, branch) {
  return heavenPlate[BRANCHES.indexOf(branch)];
}

function oppositeBranch(branch) {
  return BRANCHES[(BRANCHES.indexOf(branch) + 6) % 12];
}

function punishOrFallback(branch, fallback) {
  const punished = PUNISHMENT[branch];
  return punished === branch ? fallback : punished;
}

function uniqueFirst(lessons, relation, dayPillar) {
  const matchingCourses = lessons
    .map((lesson, index) => ({ lesson, relation: courseRelation(lesson), index }))
    .filter((item) => item.relation === relation);
  const candidates = uniqueCandidates(matchingCourses);
  if (matchingCourses.length > 1 && candidates.length === 1) return null;
  if (candidates.length <= 1) return candidates[0] || null;
  const matching = candidates.filter(({ lesson }) => YANG_BRANCHES.has(lesson.upper) === YANG_STEMS.has(dayPillar.stem));
  return matching.length === 1 ? matching[0] : null;
}

function selectPrimary(lessons, dayPillar, heavenPlate) {
  const dayUpper = lessons[0].upper;
  const branchUpper = lessons[2].upper;
  const relations = lessons.map(courseRelation);
  const lowerOverUpper = lessons.map((lesson, index) => ({ lesson, relation: relations[index], index })).filter((item) => item.relation === '下贼上');
  const upperOverLower = lessons.map((lesson, index) => ({ lesson, relation: relations[index], index })).filter((item) => item.relation === '上克下');
  const pattern = getPlatePattern(heavenPlate);

  let direct = null;
  if (lowerOverUpper.length) {
    const candidates = uniqueCandidates(lowerOverUpper);
    const selected = candidates.length === 1 ? candidates[0] : uniqueFirst(lessons, '下贼上', dayPillar);
    if (selected) direct = { first: selected.lesson.upper, method: candidates.length === 1 ? '重审' : '知一' };
    else {
      const shehai = selectByShehai(candidates, dayPillar, lessons, heavenPlate);
      direct = { ...shehai, method: '涉害' };
    }
  } else if (upperOverLower.length) {
    const candidates = uniqueCandidates(upperOverLower);
    const selected = candidates.length === 1 ? candidates[0] : uniqueFirst(lessons, '上克下', dayPillar);
    if (selected) direct = { first: selected.lesson.upper, method: candidates.length === 1 ? '元首' : '知一' };
    else {
      const shehai = selectByShehai(candidates, dayPillar, lessons, heavenPlate);
      direct = { ...shehai, method: '涉害' };
    }
  }

  if (pattern === '伏吟') {
    const isYang = YANG_STEMS.has(dayPillar.stem);
    const first = direct?.first || (isYang ? dayUpper : branchUpper);
    const middleFallback = isYang ? branchUpper : dayUpper;
    const middle = punishOrFallback(first, middleFallback);
    const punishedLast = PUNISHMENT[middle];
    // 传统伏吟：中传自刑或与初传互刑（如子卯互刑）时，末传取中传对冲
    const last = (punishedLast === middle || punishedLast === first)
      ? oppositeBranch(middle)
      : punishedLast;
    return { transmissions: [first, middle, last], method: `伏吟${direct ? `·${direct.method}` : isYang ? '·自任' : '·自信'}`, exactTraditionalMethod: false, relations };
  }
  if (direct) {
    const middle = nextHeaven(heavenPlate, direct.first);
    return {
      transmissions: [direct.first, middle, nextHeaven(heavenPlate, middle)],
      method: pattern ? `${direct.method}·${pattern}` : direct.method,
      exactTraditionalMethod: direct.verified !== false && pattern !== '返吟',
      relations,
    };
  }
  if (pattern === '返吟') {
    const first = TRAVEL_HORSE[dayPillar.branch];
    return { transmissions: [first, branchUpper, dayUpper], method: '返吟·无亲', exactTraditionalMethod: false, relations };
  }

  const dayElement = ELEMENT_BY_STEM[dayPillar.stem];
  const upperBranches = [...new Set(lessons.map(({ upper }) => upper))];
  const remote克Day = upperBranches.filter((upper) => CONTROLS[ELEMENT_BY_BRANCH[upper]] === dayElement);
  const day克Remote = upperBranches.filter((upper) => CONTROLS[dayElement] === ELEMENT_BY_BRANCH[upper]);
  const remote = remote克Day.length ? remote克Day : day克Remote;
  if (remote.length) {
    const candidates = remote.filter((branch) => YANG_BRANCHES.has(branch) === YANG_STEMS.has(dayPillar.stem));
    const first = candidates[0] || remote[0];
    const middle = nextHeaven(heavenPlate, first);
    return {
      transmissions: [first, middle, nextHeaven(heavenPlate, middle)],
      method: remote克Day.length ? '蒿矢' : '弹射',
      exactTraditionalMethod: remote.length === 1 || candidates.length === 1,
      relations,
    };
  }

  const sameCourse = lessons[0].lowerBranch === dayPillar.branch;
  if (sameCourse) {
    if (YANG_STEMS.has(dayPillar.stem)) {
      const first = BRANCHES[(BRANCHES.indexOf(dayUpper) + 2) % 12];
      return { transmissions: [first, dayUpper, dayUpper], method: '八专', exactTraditionalMethod: false, relations };
    }
    const first = BRANCHES[(BRANCHES.indexOf(lessons[3].upper) - 2 + 12) % 12];
    return { transmissions: [first, dayUpper, dayUpper], method: '八专', exactTraditionalMethod: false, relations };
  }

  const repeated = lessons.map(({ upper, lowerBranch }) => `${upper}:${lowerBranch}`);
  if (new Set(repeated).size < 4) {
    const first = YANG_STEMS.has(dayPillar.stem)
      ? heavenPlate[BRANCHES.indexOf(STEM_PALACE[STEMS[(STEMS.indexOf(dayPillar.stem) + 5) % 10]])]
      : BRANCHES[(BRANCHES.indexOf(dayPillar.branch) + 4) % 12];
    return { transmissions: [first, dayUpper, dayUpper], method: '别责', exactTraditionalMethod: false, relations };
  }

  const first = YANG_STEMS.has(dayPillar.stem) ? nextHeaven(heavenPlate, '酉') : heavenPlate.indexOf('酉') >= 0 ? BRANCHES[heavenPlate.indexOf('酉')] : '酉';
  return {
    transmissions: YANG_STEMS.has(dayPillar.stem) ? [first, branchUpper, dayUpper] : [first, dayUpper, branchUpper],
    method: '昴星', exactTraditionalMethod: false, relations,
  };
}

export function getGeneralMapping(dayStem, hourIndex, heavenPlate) {
  const hourBranch = BRANCHES[hourIndex];
  const dayNight = '卯辰巳午未申'.includes(hourBranch) ? 'day' : 'night';
  const noble = STEM_DAY_NOBLE_BRANCHES[dayStem][dayNight];
  const nobleEarthIndex = heavenPlate.indexOf(noble);
  const nobleEarthBranch = BRANCHES[nobleEarthIndex];
  const direction = '亥子丑寅卯辰'.includes(nobleEarthBranch) ? 1 : -1;
  const byBranch = Array(12);
  for (let index = 0; index < 12; index += 1) {
    const heavenIndex = (BRANCHES.indexOf(noble) + direction * index + 12) % 12;
    byBranch[heavenIndex] = GENERAL_BRANCHES[index];
  }
  const byEarthBranch = heavenPlate.map((heavenBranch) => byBranch[BRANCHES.indexOf(heavenBranch)]);
  return { byBranch, byEarthBranch, noble, dayNight, direction, nobleEarthBranch };
}

export function calculateDaLiuRen(date = new Date()) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) throw new Error('起课日期或时间无效');
  const parts = getDatePartsInTimeZone(date, 'Asia/Shanghai');
  const hourIndex = getHourBranchIndex(parts.hour);
  const chinaDate = new Date(Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour - 8, parts.minute));
  const dayPillar = getDayPillar(chinaDate);
  const { monthGeneral, midTerm } = getMonthGeneral(date);
  const heavenBranches = getHeavenPlate(monthGeneral, hourIndex);
  const lessons = getFourLessons(dayPillar, heavenBranches);
  const selected = selectPrimary(lessons, dayPillar, heavenBranches);
  const generalMapping = getGeneralMapping(dayPillar.stem, hourIndex, heavenBranches);

  return {
    date: chinaDate,
    dayPillar,
    hourBranch: BRANCHES[hourIndex],
    monthGeneral,
    midTerm,
    earthPlate: EARTH_PLATE,
    heavenPlate: mapBranchesToRing(heavenBranches),
    generals: mapBranchesToRing(generalMapping.byEarthBranch),
    nobleBranch: generalMapping.noble,
    nobleEarthBranch: generalMapping.nobleEarthBranch,
    nobleDayNight: generalMapping.dayNight,
    transmissions: selected.transmissions,
    transmissionMethod: selected.method,
    traditionalMethodVerified: selected.exactTraditionalMethod !== false,
    lessons: lessons.map((lesson, index) => ({ ...lesson, relation: selected.relations[index] })),
  };
}
