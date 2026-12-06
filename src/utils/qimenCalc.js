import { Solar } from 'lunar-javascript';
import { BRANCHES, STEMS, dateFromChinaWallTime, getDayPillar, getHourPillar, getYearPillar } from './baziCalc.js';
import { formatDateTimeCN, getDatePartsInTimeZone } from './dateTime.js';

const PALACES = [
  { name: '坎', pos: 1, direction: '正北' },
  { name: '坤', pos: 2, direction: '西南' },
  { name: '震', pos: 3, direction: '正东' },
  { name: '巽', pos: 4, direction: '东南' },
  { name: '中', pos: 5, direction: '中宫' },
  { name: '乾', pos: 6, direction: '西北' },
  { name: '兑', pos: 7, direction: '正西' },
  { name: '艮', pos: 8, direction: '东北' },
  { name: '离', pos: 9, direction: '正南' },
];

const GRID_POSITIONS = [4, 9, 2, 3, 5, 7, 8, 1, 6];
const OUTER_RING = [1, 8, 3, 4, 9, 2, 7, 6];
const DOOR_BY_HOME = {
  1: '休门',
  8: '生门',
  3: '伤门',
  4: '杜门',
  9: '景门',
  2: '死门',
  7: '惊门',
  6: '开门',
};
const STAR_BY_HOME = {
  1: '天蓬',
  8: '天任',
  3: '天冲',
  4: '天辅',
  9: '天英',
  2: '天芮',
  7: '天柱',
  6: '天心',
  5: '天禽',
};
const GODS = ['值符', '腾蛇', '太阴', '六合', '白虎', '玄武', '九地', '九天'];
const QIYI = ['戊', '己', '庚', '辛', '壬', '癸', '丁', '丙', '乙'];
const XUN_HEAD_STEM = {
  子: '戊',
  戌: '己',
  申: '庚',
  午: '辛',
  辰: '壬',
  寅: '癸',
};
const TERM_YUAN_JU = {
  冬至: [1, 7, 4],
  小寒: [2, 8, 5],
  大寒: [3, 9, 6],
  立春: [8, 5, 2],
  雨水: [9, 6, 3],
  惊蛰: [1, 7, 4],
  春分: [3, 9, 6],
  清明: [4, 1, 7],
  谷雨: [5, 2, 8],
  立夏: [4, 1, 7],
  小满: [5, 2, 8],
  芒种: [6, 3, 9],
  夏至: [9, 3, 6],
  小暑: [8, 2, 5],
  大暑: [7, 1, 4],
  立秋: [2, 5, 8],
  处暑: [1, 4, 7],
  白露: [9, 3, 6],
  秋分: [7, 1, 4],
  寒露: [6, 9, 3],
  霜降: [5, 8, 2],
  立冬: [6, 9, 3],
  小雪: [5, 8, 2],
  大雪: [4, 7, 1],
};
const YANG_TERMS = new Set([
  '冬至', '小寒', '大寒', '立春', '雨水', '惊蛰',
  '春分', '清明', '谷雨', '立夏', '小满', '芒种',
]);
const YUAN_NAMES = ['上元', '中元', '下元'];

function mod(value, size) {
  return ((value % size) + size) % size;
}

function palaceByPos(pos) {
  return PALACES.find((palace) => palace.pos === pos);
}

function movePalace(pos, steps, direction) {
  const index = pos - 1;
  const next = direction === '阳遁' ? index + steps : index - steps;
  return mod(next, 9) + 1;
}

function outerPalace(pos) {
  return pos === 5 ? 2 : pos;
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

function normalizeTerm(term) {
  if (!term) return null;
  return { name: term.getName(), date: toDateFromSolar(term.getSolar()) };
}

function getTerms(date) {
  const parts = getDatePartsInTimeZone(date, 'Asia/Shanghai');
  const lunar = Solar.fromYmdHms(parts.year, parts.month, parts.day, parts.hour, parts.minute, parts.second).getLunar();
  return {
    previous: normalizeTerm(lunar.getPrevJieQi(false)),
    next: normalizeTerm(lunar.getNextJieQi(false)),
    previousJie: normalizeTerm(lunar.getPrevJie(false)),
    nextJie: normalizeTerm(lunar.getNextJie(false)),
  };
}

function stemBranchIndex(pillar) {
  const stemIndex = STEMS.indexOf(pillar.stem);
  const branchIndex = BRANCHES.indexOf(pillar.branch);
  for (let index = 0; index < 60; index += 1) {
    if (index % 10 === stemIndex && index % 12 === branchIndex) return index;
  }
  return 0;
}

function getYuanByDay(dayPillar) {
  const cycleIndex = stemBranchIndex(dayPillar);
  return Math.floor(mod(cycleIndex, 15) / 5);
}

function getXunInfo(hourPillar) {
  const index = stemBranchIndex(hourPillar);
  const start = Math.floor(index / 10) * 10;
  const headBranch = BRANCHES[start % 12];
  return {
    head: `甲${headBranch}`,
    headBranch,
    chiefStem: XUN_HEAD_STEM[headBranch] || '戊',
    offset: index - start,
    voidBranches: `${BRANCHES[(start + 10) % 12]}、${BRANCHES[(start + 11) % 12]}`,
  };
}

function palaceOfStem(stem, earthPlate) {
  return earthPlate[stem] || 5;
}

function buildEarthPlate(ju, direction) {
  return QIYI.reduce((acc, stem, index) => {
    acc[stem] = movePalace(ju, index, direction);
    return acc;
  }, {});
}

function rotateOuterStars(fromOuterPos, toOuterPos, earthByPos) {
  const fromIdx = OUTER_RING.indexOf(fromOuterPos);
  const toIdx = OUTER_RING.indexOf(toOuterPos);
  const shift = mod(toIdx - fromIdx, OUTER_RING.length);
  const starsByPos = {};
  const heavenStemByPos = {};
  const carriedStarByPos = {};
  const carriedStemByPos = {};

  OUTER_RING.forEach((homePos, homeIdx) => {
    const destPos = OUTER_RING[mod(homeIdx + shift, OUTER_RING.length)];
    starsByPos[destPos] = STAR_BY_HOME[homePos];
    heavenStemByPos[destPos] = earthByPos[homePos];
    if (homePos === 2) {
      carriedStarByPos[destPos] = STAR_BY_HOME[5];
      carriedStemByPos[destPos] = earthByPos[5];
    }
  });

  return { starsByPos, heavenStemByPos, carriedStarByPos, carriedStemByPos };
}

function rotateOuterDoors(fromOuterPos, toOuterPos) {
  const fromIdx = OUTER_RING.indexOf(fromOuterPos);
  const toIdx = OUTER_RING.indexOf(toOuterPos);
  const shift = mod(toIdx - fromIdx, OUTER_RING.length);
  const doorsByPos = {};

  OUTER_RING.forEach((homePos, homeIdx) => {
    const destPos = OUTER_RING[mod(homeIdx + shift, OUTER_RING.length)];
    doorsByPos[destPos] = DOOR_BY_HOME[homePos];
  });

  return doorsByPos;
}

function buildGodPlate(starTargetOuterPos, direction) {
  const startIdx = OUTER_RING.indexOf(starTargetOuterPos);
  const godsByPos = {};

  GODS.forEach((god, index) => {
    const offset = direction === '阳遁' ? index : -index;
    const destPos = OUTER_RING[mod(startIdx + offset, OUTER_RING.length)];
    godsByPos[destPos] = god;
  });

  return godsByPos;
}

function invert(map) {
  return Object.entries(map).reduce((acc, [key, value]) => {
    acc[value] = key;
    return acc;
  }, {});
}

function formatTerm(term) {
  if (!term) return '未取到节气';
  return `${term.name}：${formatDateTimeCN(term.date)}`;
}

function formatLunar(date) {
  const parts = getDatePartsInTimeZone(date, 'Asia/Shanghai');
  const lunar = Solar.fromYmdHms(parts.year, parts.month, parts.day, parts.hour, parts.minute, parts.second).getLunar();
  return lunar.toString();
}

export function calculateQiMen(date = new Date()) {
  const parts = getDatePartsInTimeZone(date, 'Asia/Shanghai');
  const chinaDate = dateFromChinaWallTime(parts.year, parts.month, parts.day, parts.hour, parts.minute);
  const terms = getTerms(chinaDate);
  const termName = terms.previous?.name || '小满';
  const dayPillar = getDayPillar(chinaDate);
  const yuanIndex = getYuanByDay(dayPillar);
  const direction = YANG_TERMS.has(termName) ? '阳遁' : '阴遁';
  const ju = TERM_YUAN_JU[termName]?.[yuanIndex] || 1;
  const hourPillar = getHourPillar(dayPillar.stem, parts.hour);
  const yearPillar = getYearPillar(chinaDate);
  const lunar = Solar.fromYmdHms(parts.year, parts.month, parts.day, parts.hour, parts.minute, 0).getLunar();
  const monthPillar = {
    stem: lunar.getMonthInGanZhiExact()[0],
    branch: lunar.getMonthInGanZhiExact()[1],
    full: lunar.getMonthInGanZhiExact(),
  };
  const xun = getXunInfo(hourPillar);
  const earthPlate = buildEarthPlate(ju, direction);
  const earthByPos = invert(earthPlate);

  const xunPalace = palaceOfStem(xun.chiefStem, earthPlate);
  const effectiveXunPalace = outerPalace(xunPalace);
  const dutyStar = STAR_BY_HOME[xunPalace];
  const dutyDoor = DOOR_BY_HOME[effectiveXunPalace];

  const effectiveHourStem = hourPillar.stem === '甲' ? xun.chiefStem : hourPillar.stem;
  const starRawTarget = palaceOfStem(effectiveHourStem, earthPlate);
  const starTarget = outerPalace(starRawTarget);

  const doorRawTarget = movePalace(xunPalace, xun.offset, direction);
  const doorTarget = outerPalace(doorRawTarget);

  const {
    starsByPos,
    heavenStemByPos,
    carriedStarByPos,
    carriedStemByPos,
  } = rotateOuterStars(effectiveXunPalace, starTarget, earthByPos);
  const doorsByPos = rotateOuterDoors(effectiveXunPalace, doorTarget);
  const godsByPos = buildGodPlate(starTarget, direction);

  const palaces = GRID_POSITIONS.map((pos) => {
    const palace = palaceByPos(pos);
    const earthStem = earthByPos[pos] || '';
    const heavenStem = heavenStemByPos[pos] || '';
    const carriedStem = carriedStemByPos[pos] || '';
    const carriedStar = carriedStarByPos[pos] || '';
    return {
      ...palace,
      star: starsByPos[pos] || '',
      carriedStar,
      door: doorsByPos[pos] || '',
      god: godsByPos[pos] || '',
      heavenStem,
      earthStem,
      carriedStem,
      stem: heavenStem || earthStem,
    };
  });

  return {
    date: chinaDate,
    method: '时家转盘（拆补法）',
    direction,
    ju,
    yuan: YUAN_NAMES[yuanIndex],
    termName,
    terms,
    lunarText: formatLunar(chinaDate),
    pillars: {
      year: yearPillar,
      month: monthPillar,
      day: dayPillar,
      hour: hourPillar,
    },
    xun,
    xunPalace,
    dutyStar,
    dutyDoor,
    dutyStem: xun.chiefStem,
    dutyTarget: starTarget,
    starTarget,
    doorTarget,
    palaces,
    termText: {
      previous: formatTerm(terms.previous),
      next: formatTerm(terms.next),
    },
  };
}
