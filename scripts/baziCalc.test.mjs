import assert from 'node:assert/strict';
import { calculateBaZiFromDate, calculateBaZiFromLunar, getBirthplaceLongitude, resolveBirthplaceLongitude } from '../src/utils/baziCalc.js';
import { parseChinaWallDateTime } from '../src/utils/dateTime.js';
import { Solar } from 'lunar-javascript';

const case1994Male = calculateBaZiFromLunar({
  year: 1994,
  month: 10,
  day: 25,
  hour: 8,
  minute: 0,
  gender: 'male',
});

assert.equal(case1994Male.solarText, '1994年11月27日 08:00');
assert.equal(case1994Male.year.full, '甲戌');
assert.equal(case1994Male.month.full, '乙亥');
assert.equal(case1994Male.day.full, '丁巳');
assert.equal(case1994Male.hour.full, '甲辰');
assert.equal(case1994Male.yearPolarity, '阳年');
assert.equal(case1994Male.direction, 'forward');
assert.equal(case1994Male.luckTargetTerm.name, '大雪');
assert.equal(case1994Male.startAge.years, 3);
assert.equal(case1994Male.startAge.months, 5);
assert.equal(case1994Male.startAge.days, 11);
assert.equal(case1994Male.transitText, '1998年5月9日 04:00');
assert.equal(case1994Male.luckPillars[0].full, '丙子');
assert.equal(case1994Male.luckPillars[0].startAge, 5);
assert.equal(case1994Male.luckPillars[0].startYear, 1998);
assert.equal(case1994Male.annualLuck.length, 100);
assert.deepEqual(
  case1994Male.annualLuck.map((item) => [item.year, item.virtualAge, item.full]).slice(0, 2),
  [[1994, 1, '甲戌'], [1995, 2, '乙亥']],
);
assert.deepEqual(
  case1994Male.annualLuck.map((item) => [item.year, item.virtualAge, item.full]).slice(-2),
  [[2092, 99, '壬子'], [2093, 100, '癸丑']],
);

const case1994Female = calculateBaZiFromLunar({
  year: 1994,
  month: 10,
  day: 25,
  hour: 8,
  minute: 0,
  gender: 'female',
});

assert.equal(case1994Female.direction, 'backward');
assert.equal(case1994Female.luckPillars[0].full, '甲戌');
assert.notEqual(case1994Male.direction, case1994Female.direction);

const beforeLiChun = calculateBaZiFromDate(new Date(Date.UTC(2024, 1, 3, 15, 0)), { gender: 'male' });
assert.equal(Solar.fromDate(beforeLiChun.solarDate).getLunar().getEightChar().getYear(), '癸卯');
assert.equal(beforeLiChun.year.full, '癸卯');
assert.equal(beforeLiChun.month.full, '乙丑');

const liChunBefore = calculateBaZiFromDate(new Date(Date.UTC(2024, 1, 4, 8, 26)), { gender: 'male' });
assert.equal(liChunBefore.year.full, '癸卯');
assert.equal(liChunBefore.month.full, '乙丑');

const liChunAfter = calculateBaZiFromDate(new Date(Date.UTC(2024, 1, 4, 8, 28)), { gender: 'male' });
assert.equal(liChunAfter.year.full, '甲辰');
assert.equal(liChunAfter.month.full, '丙寅');

const qingMingBefore = calculateBaZiFromDate(new Date(Date.UTC(2024, 3, 4, 7, 1)), { gender: 'male' });
assert.equal(qingMingBefore.month.full, '丁卯');
const qingMingAfter = calculateBaZiFromDate(new Date(Date.UTC(2024, 3, 4, 7, 4)), { gender: 'male' });
assert.equal(qingMingAfter.month.full, '戊辰');

const afterLiChun = calculateBaZiFromDate(new Date(Date.UTC(2024, 1, 4, 9, 0)), { gender: 'male' });
assert.equal(afterLiChun.year.full, '甲辰');
assert.equal(afterLiChun.month.full, '丙寅');

const xinjiang = calculateBaZiFromDate(new Date(Date.UTC(2024, 4, 8, 4, 15)), { gender: 'male', longitude: 87.6 });
assert.equal(xinjiang.trueSolarText, '2024年5月8日 10:09');
assert.equal(xinjiang.hour.full, '乙巳');
assert.equal(getBirthplaceLongitude('湖南长沙市'), 112.9);
assert.equal(getBirthplaceLongitude('新疆乌鲁木齐市'), 87.6);
assert.equal(getBirthplaceLongitude('乌鲁木齐'), 87.6);
assert.equal(getBirthplaceLongitude('成都'), 104.1);
assert.equal(getBirthplaceLongitude('广东深圳市'), 114.1, 'a city match takes precedence over a province centroid');
assert.equal(resolveBirthplaceLongitude('长沙市').supported, true);
assert.equal(resolveBirthplaceLongitude('火星基地').supported, false);

const lateZi = calculateBaZiFromDate(parseChinaWallDateTime('1988-02-15T23:30'));
assert.equal(lateZi.day.full, '庚子');
assert.equal(lateZi.hour.full, '戊子');
assert.match(lateZi.dayDivideRule, /午夜换日/);

const leapLunar = calculateBaZiFromLunar({ year: 2023, month: 2, isLeapMonth: true, day: 1, hour: 12 });
assert.equal(leapLunar.solarText, '2023年3月22日 12:00');
assert.throws(() => calculateBaZiFromLunar({ year: 2026, month: 4, day: 30 }), /只有 29 天/);
assert.throws(() => calculateBaZiFromDate(new Date(Number.NaN)), /出生日期或时间无效/);

const beforeLiChunVirtualYear = calculateBaZiFromDate(parseChinaWallDateTime('2024-02-03T12:00'));
assert.deepEqual(
  beforeLiChunVirtualYear.annualLuck.slice(0, 2).map(({ year, full }) => [year, full]),
  [[2023, '癸卯'], [2024, '甲辰']],
);

const overOneCycleChart = calculateBaZiFromDate(parseChinaWallDateTime('2044-04-04T12:00'));
assert.equal(overOneCycleChart.year.full, '甲子');
assert.deepEqual(
  overOneCycleChart.annualLuck.slice(0, 2).map(({ year, full }) => [year, full]),
  [[2044, '甲子'], [2045, '乙丑']],
);

console.log('baziCalc unit tests passed');
