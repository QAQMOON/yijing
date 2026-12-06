import assert from 'node:assert/strict';
import {
  linesToHexagramId,
  performNameReading,
  performNumberReading,
  performTimeReading,
} from '../src/utils/coinCast.js';

// 先天八卦：1乾(111) 上、8坤(000) 下 -> 天地否(第12卦)，1+8=9 -> (9-1)%6 = 2 (三爻动)
const pi = performNumberReading(1, 8);
assert.equal(linesToHexagramId(pi.lines), 12);
assert.deepEqual(pi.lines, [0, 0, 0, 1, 1, 1]);
assert.equal(pi.details[2].isChanging, true);
assert.equal(pi.details[2].value, 6);
assert.equal(pi.details.filter((item) => item.isChanging).length, 1);

// 指定动爻数：6坎(010)上、4震(100)下 -> 水雷屯(第3卦)，动爻1(初爻阳动 -> 9)
const tun = performNumberReading(6, 4, 1);
assert.equal(linesToHexagramId(tun.lines), 3);
assert.equal(tun.details[0].value, 9);
assert.equal(tun.details[0].isChanging, true);

// 汉字起卦：相同文本和相同时间应产生确定性结果
const sampleDate = new Date('2026-12-06T04:00:00Z');
const nameA = performNameReading('周易占卜', sampleDate);
const nameB = performNameReading('周易占卜', sampleDate);
assert.deepEqual(nameA.lines, nameB.lines);
assert.deepEqual(nameA.details.map((d) => d.value), nameB.details.map((d) => d.value));
assert.equal(nameA.details.filter((d) => d.isChanging).length, 1);

// 单字起卦也应正常工作并产生 6 爻 + 1 动爻
const singleChar = performNameReading('易', sampleDate);
assert.equal(singleChar.lines.length, 6);
assert.equal(singleChar.details.filter((d) => d.isChanging).length, 1);

// 时间起卦确定性
const timeA = performTimeReading(sampleDate);
const timeB = performTimeReading(sampleDate);
assert.deepEqual(timeA.lines, timeB.lines);

console.log('coinCast unit tests passed');
