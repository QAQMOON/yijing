import assert from 'node:assert/strict';
import { calculateZiWei, getLunarLeapMonth, getLunarMonthDays, validateZiWeiInput } from '../src/utils/ziweiCalc.js';

const chart = calculateZiWei({
  calendar: 'solar',
  year: 2026,
  month: 5,
  day: 28,
  hour: 3,
  minute: 5,
  gender: 'male',
});

assert.equal(chart.solarDate, '2026-5-28');
assert.equal(chart.lunarDate, '二〇二六年四月十二');
assert.equal(chart.chineseDate, '丙午 癸巳 壬寅 壬寅');
assert.equal(chart.time, '寅时');
assert.equal(chart.gender, '男');
assert.equal(chart.fiveElementsClass, '木三局');
assert.equal(chart.soul, '文曲');
assert.equal(chart.body, '火星');
assert.equal(chart.palaces.length, 12);
assert.equal(chart.palaces.every((palace) => palace.gridArea), true);

const lifePalace = chart.palaces.find((palace) => palace.name === '命宫');
assert.ok(lifePalace);
assert.equal(lifePalace.stemBranch, '辛卯');
assert.deepEqual(lifePalace.majorStars.map((star) => star.name), ['天相']);

const propertyPalace = chart.palaces.find((palace) => palace.name === '田宅');
assert.ok(propertyPalace);
assert.equal(propertyPalace.stemBranch, '甲午');
assert.deepEqual(propertyPalace.minorStars.map((star) => star.name), ['文曲', '擎羊']);

assert.equal(getLunarMonthDays(2026, 4), 29);
assert.equal(validateZiWeiInput({ calendar: 'lunar', year: 2026, month: 4, day: 30, hour: 3 }), '该农历月份只有 29 天，请选择有效的日期。');
assert.throws(
  () => calculateZiWei({ calendar: 'lunar', year: 2026, month: 4, day: 30, hour: 3 }),
  /该农历月份只有 29 天/,
);

assert.equal(getLunarLeapMonth(2023), 2);
assert.equal(getLunarMonthDays(2023, 2), 30);
assert.equal(getLunarMonthDays(2023, 2, true), 29);
assert.equal(
  calculateZiWei({ calendar: 'lunar', year: 2023, month: 2, day: 1, hour: 12, isLeapMonth: true }).solarDate,
  '2023-3-22',
);
assert.equal(validateZiWeiInput({ calendar: 'lunar', year: 2023, month: 2, day: 29, isLeapMonth: true, hour: 3 }), '');
assert.match(validateZiWeiInput({ calendar: 'lunar', year: 2023, month: 3, day: 1, isLeapMonth: true, hour: 3 }), /闰月选项/);
assert.match(validateZiWeiInput({ calendar: 'solar', year: 2024, month: 2, day: 30, hour: 3 }), /公历月份/);
assert.match(validateZiWeiInput({ calendar: 'solar', year: 2024, month: 0, day: 10, hour: 3 }), /有效的月份/);
assert.throws(() => calculateZiWei({ calendar: 'solar', year: 2024, month: 0, day: 10, hour: 3 }), /有效的月份/);

// Horoscope should use explicit targetDate (and default to today rather than birth date).
const target2026 = calculateZiWei({
  calendar: 'solar',
  year: 1990,
  month: 5,
  day: 8,
  hour: 12,
  minute: 0,
  gender: 'male',
  targetDate: '2026-12-06',
});
assert.equal(target2026.horoscopeDate, '2026-12-06');
assert.equal(target2026.horoscopeDateText, '2026年12月6日');
assert.equal(target2026.horoscopeClampedToBirth, false);
assert.equal(`${target2026.horoscope.decadal.heavenlyStem}${target2026.horoscope.decadal.earthlyBranch}`, '戊寅');
assert.equal(`${target2026.horoscope.yearly.heavenlyStem}${target2026.horoscope.yearly.earthlyBranch}`, '丙午');
assert.equal(target2026.horoscope.age.nominalAge, 37);

const defaultTarget = calculateZiWei({
  calendar: 'solar',
  year: 1990,
  month: 5,
  day: 8,
  hour: 12,
  minute: 0,
  gender: 'male',
});
assert.notEqual(defaultTarget.horoscopeDate, '1990-05-08');
assert.ok(defaultTarget.horoscope.age.nominalAge > 1);

const beforeBirth = calculateZiWei({
  calendar: 'solar',
  year: 1990,
  month: 5,
  day: 8,
  hour: 12,
  minute: 0,
  gender: 'male',
  targetDate: '1985-01-01',
});
assert.equal(beforeBirth.horoscopeClampedToBirth, true);
assert.equal(beforeBirth.horoscopeDate, '1990-05-08');
assert.equal(beforeBirth.horoscope.age.nominalAge, 1);

assert.throws(
  () => calculateZiWei({ calendar: 'solar', year: 1990, month: 5, day: 8, hour: 12, targetDate: '2026-02-30' }),
  /运限目标日期无效/,
);

console.log('ziweiCalc unit tests passed');
