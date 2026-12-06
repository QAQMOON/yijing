import { HEXAGRAMS } from '../data/hexagrams.js';
import { getDatePartsInTimeZone } from './dateTime.js';

const LINE_LABELS = { 6: '老阴', 7: '少阳', 8: '少阴', 9: '老阳' };

// 先天八卦序（1乾 2兑 3离 4震 5巽 6坎 7艮 8坤），爻位由初爻至上爻
const XIANTIAN_TRIGRAMS = [
  [1, 1, 1], // 1 乾
  [1, 1, 0], // 2 兑
  [1, 0, 1], // 3 离
  [1, 0, 0], // 4 震
  [0, 1, 1], // 5 巽
  [0, 1, 0], // 6 坎
  [0, 0, 1], // 7 艮
  [0, 0, 0], // 8 坤
];

function buildLine(coins) {
  const sum = coins[0] + coins[1] + coins[2];
  const yinYang = sum % 2 === 0 ? 0 : 1;
  const isChanging = sum === 6 || sum === 9;
  return { value: sum, yinYang, isChanging, label: LINE_LABELS[sum], coins };
}

function buildLineFromValue(value) {
  const coins = value === 9 ? [3, 3, 3]
    : value === 6 ? [2, 2, 2]
      : value === 7 ? [3, 2, 2]
        : [3, 3, 2];
  return buildLine(coins);
}

function buildTrigramReading(upperNum, lowerNum, movingNum) {
  const safeUpper = Math.max(1, Math.abs(Math.trunc(Number(upperNum) || 1)));
  const safeLower = Math.max(1, Math.abs(Math.trunc(Number(lowerNum) || 1)));
  const safeMoving = movingNum != null && movingNum !== ''
    ? Math.max(1, Math.abs(Math.trunc(Number(movingNum) || 1)))
    : safeUpper + safeLower;

  const upperTrigram = XIANTIAN_TRIGRAMS[(safeUpper - 1) % 8];
  const lowerTrigram = XIANTIAN_TRIGRAMS[(safeLower - 1) % 8];
  const movingIndex = (safeMoving - 1) % 6;
  const lines = [...lowerTrigram, ...upperTrigram];
  const details = lines.map((bit, index) => {
    const isMoving = index === movingIndex;
    const value = bit === 1 ? (isMoving ? 9 : 7) : (isMoving ? 6 : 8);
    return buildLineFromValue(value);
  });

  return { lines, details };
}

function charWeight(char) {
  const code = char.codePointAt(0) || 1;
  // CJK 汉字按稳定散列映射到 1..24 近似笔画权重，字母数字按码位计数
  if (code >= 0x4e00 && code <= 0x9fff) {
    return ((code - 0x4e00) % 24) + 1;
  }
  return (code % 16) + 1;
}

function seededRandom(seed) {
  let value = seed >>> 0;
  return () => {
    value = (value + 0x6D2B79F5) >>> 0;
    let next = value;
    next = Math.imul(next ^ (next >>> 15), next | 1);
    next ^= next + Math.imul(next ^ (next >>> 7), next | 61);
    return ((next ^ (next >>> 14)) >>> 0) / 4294967296;
  };
}

function seedFromDate(date) {
  const { year, month, day, hour, minute } = getDatePartsInTimeZone(date, 'Asia/Shanghai');
  return (
    year * 100000000 +
    month * 1000000 +
    day * 10000 +
    hour * 100 +
    minute
  );
}

export function tossThreeCoins() {
  return buildLine([
    Math.random() < 0.5 ? 3 : 2,
    Math.random() < 0.5 ? 3 : 2,
    Math.random() < 0.5 ? 3 : 2,
  ]);
}

export function performReading() {
  const lines = [];
  const details = [];
  for (let i = 0; i < 6; i++) {
    const result = tossThreeCoins();
    lines.push(result.yinYang);
    details.push(result);
  }
  return { lines, details };
}

export function performTimeReading(date = new Date()) {
  const random = seededRandom(seedFromDate(date));
  const lines = [];
  const details = [];

  for (let i = 0; i < 6; i += 1) {
    const coins = [
      random() < 0.5 ? 3 : 2,
      random() < 0.5 ? 3 : 2,
      random() < 0.5 ? 3 : 2,
    ];
    const result = buildLine(coins);
    lines.push(result.yinYang);
    details.push(result);
  }

  return { lines, details, date };
}

export function performNumberReading(upperNum, lowerNum, movingNum) {
  return buildTrigramReading(upperNum, lowerNum, movingNum);
}

export function performNameReading(text, date = new Date()) {
  const chars = Array.from(String(text || '').replace(/\s+/g, ''));
  const { hour } = getDatePartsInTimeZone(date, 'Asia/Shanghai');
  const hourBranchNum = ((Math.floor((hour + 1) / 2)) % 12) + 1;

  if (chars.length === 0) {
    return buildTrigramReading(1, 1, hourBranchNum);
  }

  if (chars.length === 1) {
    const upper = charWeight(chars[0]);
    const lower = hourBranchNum;
    return buildTrigramReading(upper, lower, upper + lower);
  }

  const splitIndex = Math.floor(chars.length / 2);
  const upperWeight = chars.slice(0, splitIndex).reduce((sum, ch) => sum + charWeight(ch), 0);
  const lowerWeight = chars.slice(splitIndex).reduce((sum, ch) => sum + charWeight(ch), 0);
  return buildTrigramReading(upperWeight, lowerWeight, upperWeight + lowerWeight + hourBranchNum);
}

export function linesToHexagramId(lines) {
  const lineStr = lines.join('');
  const hexagram = HEXAGRAMS.find((item) => item.lines.join('') === lineStr);
  return hexagram?.id || 1;
}
