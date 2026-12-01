import assert from 'node:assert/strict';
import { getAdjacentSolarTerms } from '../src/utils/liuyaoMeta.js';
import { formatDateTimeCN, parseChinaWallDateTime } from '../src/utils/dateTime.js';

const beforeJingZhe = parseChinaWallDateTime('2024-03-05T10:00');
const afterJingZhe = parseChinaWallDateTime('2024-03-05T10:23');
const beforeTerms = getAdjacentSolarTerms(beforeJingZhe);
const afterTerms = getAdjacentSolarTerms(afterJingZhe);

assert.equal(beforeTerms.previous.name, '雨水');
assert.equal(beforeTerms.next.name, '惊蛰');
assert.equal(formatDateTimeCN(beforeTerms.next.date), '2024年3月5日 10:22');
assert.equal(afterTerms.previous.name, '惊蛰');
assert.equal(afterTerms.next.name, '春分');

const beforeLiChun = getAdjacentSolarTerms(parseChinaWallDateTime('2026-02-04T00:10'));
const beforeMangZhong = getAdjacentSolarTerms(parseChinaWallDateTime('2026-06-05T23:40'));
assert.equal(beforeLiChun.previous.name, '大寒');
assert.equal(beforeLiChun.next.name, '立春');
assert.equal(formatDateTimeCN(beforeLiChun.next.date), '2026年2月4日 04:02');
assert.equal(beforeMangZhong.previous.name, '小满');
assert.equal(beforeMangZhong.next.name, '芒种');
assert.equal(formatDateTimeCN(beforeMangZhong.next.date), '2026年6月5日 23:48');

console.log('solar term boundary tests passed');
