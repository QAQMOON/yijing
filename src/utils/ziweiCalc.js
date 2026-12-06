import { astro } from 'iztro';
import { LunarYear } from 'lunar-javascript';
import { getDatePartsInTimeZone } from './dateTime.js';

const PALACE_COORDS = {
  3: { row: 1, col: 1 },
  4: { row: 1, col: 2 },
  5: { row: 1, col: 3 },
  6: { row: 1, col: 4 },
  2: { row: 2, col: 1 },
  7: { row: 2, col: 4 },
  1: { row: 3, col: 1 },
  8: { row: 3, col: 4 },
  0: { row: 4, col: 1 },
  11: { row: 4, col: 2 },
  10: { row: 4, col: 3 },
  9: { row: 4, col: 4 },
};
const MAJOR_STAR_NAMES = new Set([
  '紫微', '天机', '太阳', '武曲', '天同', '廉贞', '天府', '太阴',
  '贪狼', '巨门', '天相', '天梁', '七杀', '破军',
]);
const LUCK_LABELS = {
  heaven: '天盘',
  earth: '地盘',
  human: '人盘',
};

function pad(value) {
  return String(value).padStart(2, '0');
}

function toDateString({ year, month, day }) {
  return `${year}-${month}-${day}`;
}

function toDisplayDate({ year, month, day }) {
  return `${year}年${month}月${day}日`;
}

function hourToTimeIndex(hour) {
  const numericHour = Number(hour);
  if (numericHour === 23) return 12;
  return Math.floor((numericHour + 1) / 2);
}

function normalizeGender(gender) {
  return gender === 'female' || gender === '女' ? '女' : '男';
}

export function getLunarMonthDays(year, month, isLeapMonth = false) {
  const numericYear = Number(year);
  const numericMonth = Number(month);
  if (!Number.isInteger(numericYear) || !Number.isInteger(numericMonth) || numericMonth < 1 || numericMonth > 12) return 0;

  try {
    return LunarYear.fromYear(numericYear).getMonth(isLeapMonth ? -numericMonth : numericMonth)?.getDayCount() || 0;
  } catch {
    return 0;
  }
}

export function getLunarLeapMonth(year) {
  const numericYear = Number(year);
  if (!Number.isInteger(numericYear)) return 0;

  try {
    return LunarYear.fromYear(numericYear).getLeapMonth();
  } catch {
    return 0;
  }
}

export function validateZiWeiInput(options) {
  const year = Number(options?.year);
  const month = Number(options?.month);
  const day = Number(options?.day);
  const hour = Number(options?.hour);
  const minute = Number(options?.minute ?? 0);
  const calendar = options?.calendar || 'solar';

  if (!['solar', 'lunar'].includes(calendar)) return '请选择公历或农历。';
  if (!Number.isInteger(year) || year < 1900 || year > 2100) return '出生年份需在 1900–2100 年之间。';
  if (!Number.isInteger(month) || month < 1 || month > 12) return '请输入有效的月份。';
  if (!Number.isInteger(hour) || hour < 0 || hour > 23 || !Number.isInteger(minute) || minute < 0 || minute > 59) return '请输入有效的出生时辰。';

  const maxDay = calendar === 'lunar'
    ? getLunarMonthDays(year, month, options?.isLeapMonth === true || options?.isLeapMonth === 'true')
    : new Date(year, month, 0).getDate();
  if (maxDay === 0) return '该农历月份不存在，请检查年份、月份和闰月选项。';
  if (!Number.isInteger(day) || day < 1 || day > maxDay) {
    return calendar === 'lunar'
      ? `该农历月份只有 ${maxDay} 天，请选择有效的日期。`
      : `该公历月份只有 ${maxDay} 天，请选择有效的日期。`;
  }

  return '';
}

function starText(star) {
  const parts = [star.name];
  if (star.brightness) parts.push(star.brightness);
  if (star.mutagen) parts.push(star.mutagen);
  return parts.join('');
}

function mapStar(star) {
  return {
    name: star.name,
    text: starText(star),
    type: star.type,
    scope: star.scope,
    brightness: star.brightness || '',
    mutagen: star.mutagen || '',
    isMajor: MAJOR_STAR_NAMES.has(star.name),
  };
}

function mapPalace(palace, horoscope) {
  const yearlyStars = horoscope?.yearly?.stars?.[palace.index] || [];
  const decadalStars = horoscope?.decadal?.stars?.[palace.index] || [];
  return {
    index: palace.index,
    name: palace.name,
    stemBranch: `${palace.heavenlyStem}${palace.earthlyBranch}`,
    heavenlyStem: palace.heavenlyStem,
    earthlyBranch: palace.earthlyBranch,
    isBodyPalace: palace.isBodyPalace,
    isOriginalPalace: palace.isOriginalPalace,
    majorStars: palace.majorStars.map(mapStar),
    minorStars: palace.minorStars.map(mapStar),
    adjectiveStars: palace.adjectiveStars.map(mapStar),
    dynamicStars: [...decadalStars, ...yearlyStars].map(mapStar),
    changsheng12: palace.changsheng12,
    boshi12: palace.boshi12,
    jiangqian12: palace.jiangqian12,
    suiqian12: palace.suiqian12,
    decadal: palace.decadal,
    ages: palace.ages,
    gridArea: PALACE_COORDS[palace.index],
  };
}

function buildAstrolabe(options) {
  const dateStr = toDateString(options);
  const timeIndex = hourToTimeIndex(options.hour);
  const common = {
    type: options.calendar || 'solar',
    dateStr,
    timeIndex,
    gender: normalizeGender(options.gender),
    isLeapMonth: Boolean(options.isLeapMonth),
    fixLeap: options.fixLeap !== false,
    language: 'zh-CN',
    astroType: options.astroType || 'heaven',
  };

  return astro.withOptions(common);
}

function parseSolarDateParts(value) {
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) return null;
    const parts = getDatePartsInTimeZone(value, 'Asia/Shanghai');
    return { year: parts.year, month: parts.month, day: parts.day };
  }
  const match = String(value || '').trim().match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (!Number.isInteger(year) || year < 1900 || year > 2100) return null;
  if (!Number.isInteger(month) || month < 1 || month > 12) return null;
  const maxDay = new Date(year, month, 0).getDate();
  if (!Number.isInteger(day) || day < 1 || day > maxDay) return null;
  return { year, month, day };
}

function compareDateParts(left, right) {
  if (left.year !== right.year) return left.year - right.year;
  if (left.month !== right.month) return left.month - right.month;
  return left.day - right.day;
}

function toIsoDate({ year, month, day }) {
  return `${year}-${pad(month)}-${pad(day)}`;
}

export function calculateZiWei(options = {}) {
  const now = new Date();
  const nowParts = getDatePartsInTimeZone(now, 'Asia/Shanghai');
  const hasExplicitTargetDate = options.targetDate !== undefined && options.targetDate !== null && String(options.targetDate).trim() !== '';
  const normalized = {
    calendar: options.calendar || 'solar',
    year: Number(options.year ?? nowParts.year),
    month: Number(options.month ?? nowParts.month),
    day: Number(options.day ?? nowParts.day),
    hour: Number(options.hour ?? nowParts.hour),
    minute: Number(options.minute ?? nowParts.minute),
    gender: options.gender || 'male',
    isLeapMonth: options.isLeapMonth === true || options.isLeapMonth === 'true',
    fixLeap: options.fixLeap !== false && options.fixLeap !== 'false',
    astroType: options.astroType || 'heaven',
    targetDate: hasExplicitTargetDate ? options.targetDate : '',
  };
  const validationError = validateZiWeiInput(normalized);
  if (validationError) throw new RangeError(validationError);

  const requestedTarget = hasExplicitTargetDate
    ? parseSolarDateParts(options.targetDate)
    : { year: nowParts.year, month: nowParts.month, day: nowParts.day };
  if (!requestedTarget) {
    throw new RangeError('运限目标日期无效，请选择 1900–2100 年之间的有效公历日期。');
  }

  const astrolabe = buildAstrolabe(normalized);
  const birthParts = parseSolarDateParts(astrolabe.solarDate);
  const horoscopeClampedToBirth = Boolean(birthParts && compareDateParts(requestedTarget, birthParts) < 0);
  const effectiveTarget = horoscopeClampedToBirth ? birthParts : requestedTarget;
  const horoscopeTimeIndex = horoscopeClampedToBirth
    ? hourToTimeIndex(normalized.hour)
    : hasExplicitTargetDate
      ? hourToTimeIndex(options.targetHour ?? 12)
      : hourToTimeIndex(nowParts.hour);
  const horoscope = astrolabe.horoscope(toDateString(effectiveTarget), horoscopeTimeIndex);
  const palaces = astrolabe.palaces.map((palace) => mapPalace(palace, horoscope));

  return {
    input: {
      ...normalized,
      targetDate: toIsoDate(effectiveTarget),
    },
    calendarText: normalized.calendar === 'lunar' ? '农历' : '公历',
    dateText: `${toDisplayDate(normalized)} ${pad(normalized.hour)}:${pad(normalized.minute)}`,
    plateTypeText: LUCK_LABELS[normalized.astroType] || '天盘',
    horoscopeDate: toIsoDate(effectiveTarget),
    horoscopeDateText: toDisplayDate(effectiveTarget),
    horoscopeClampedToBirth,
    gender: astrolabe.gender,
    solarDate: astrolabe.solarDate,
    lunarDate: astrolabe.lunarDate,
    chineseDate: astrolabe.chineseDate,
    rawDates: astrolabe.rawDates,
    time: astrolabe.time,
    timeRange: astrolabe.timeRange,
    sign: astrolabe.sign,
    zodiac: astrolabe.zodiac,
    soul: astrolabe.soul,
    body: astrolabe.body,
    fiveElementsClass: astrolabe.fiveElementsClass,
    earthlyBranchOfSoulPalace: astrolabe.earthlyBranchOfSoulPalace,
    earthlyBranchOfBodyPalace: astrolabe.earthlyBranchOfBodyPalace,
    palaces,
    horoscope: {
      decadal: horoscope.decadal,
      age: horoscope.age,
      yearly: horoscope.yearly,
      monthly: horoscope.monthly,
      daily: horoscope.daily,
      hourly: horoscope.hourly,
    },
  };
}

export function paramsToZiWeiOptions(params) {
  const now = new Date();
  const nowParts = getDatePartsInTimeZone(now, 'Asia/Shanghai');
  const numberOrDefault = (key, fallback) => {
    const value = params.get(key);
    return value === null ? fallback : Number(value);
  };
  return {
    calendar: params.get('calendar') || 'solar',
    year: numberOrDefault('year', nowParts.year),
    month: numberOrDefault('month', nowParts.month),
    day: numberOrDefault('day', nowParts.day),
    hour: numberOrDefault('hour', nowParts.hour),
    minute: Number(params.get('minute') ?? nowParts.minute),
    gender: params.get('gender') || 'male',
    isLeapMonth: params.get('isLeapMonth') === 'true',
    fixLeap: params.get('fixLeap') !== 'false',
    astroType: params.get('astroType') || 'heaven',
    targetDate: params.get('targetDate') || '',
  };
}
