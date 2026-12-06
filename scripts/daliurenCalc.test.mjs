import assert from 'node:assert/strict';
import { calculateDaLiuRen, getGeneralMapping, getShehaiDepth } from '../src/utils/daliurenCalc.js';
import { BRANCHES } from '../src/utils/baziCalc.js';
import { parseChinaWallDateTime } from '../src/utils/dateTime.js';

// 《六壬大全》卷一所述「甲辰日、戌将加寅」涉害例：子五重、戌四重，取子发用。
const classicShehaiExample = calculateDaLiuRen(parseChinaWallDateTime('2023-04-16T03:00'));
assert.equal(classicShehaiExample.midTerm, '春分');
assert.equal(classicShehaiExample.monthGeneral, '戌');
assert.equal(classicShehaiExample.dayPillar.full, '甲辰');
assert.equal(classicShehaiExample.hourBranch, '寅');
assert.equal(classicShehaiExample.transmissionMethod, '涉害');
assert.equal(classicShehaiExample.traditionalMethodVerified, true);
assert.deepEqual(classicShehaiExample.lessons.map(({ upper, lower }) => `${upper}${lower}`), ['戌甲', '午戌', '子辰', '申子']);
assert.deepEqual(classicShehaiExample.transmissions, ['子', '申', '辰']);

assert.equal(getShehaiDepth('子', ['申', '酉', '戌', '亥', '子', '丑', '寅', '卯', '辰', '巳', '午', '未'], '下贼上'), 5);
assert.equal(getShehaiDepth('戌', ['申', '酉', '戌', '亥', '子', '丑', '寅', '卯', '辰', '巳', '午', '未'], '下贼上'), 4);
assert.equal(getShehaiDepth('午', ['申', '酉', '戌', '亥', '子', '丑', '寅', '卯', '辰', '巳', '午', '未'], '上克下'), 1);

const midTermBefore = calculateDaLiuRen(parseChinaWallDateTime('2026-02-18T23:51'));
const midTermAfter = calculateDaLiuRen(new Date(Date.UTC(2026, 1, 18, 15, 52, 0)));
assert.equal(midTermBefore.monthGeneral, '子');
assert.equal(midTermAfter.monthGeneral, '亥');

const beforeExactMidTerm = calculateDaLiuRen(new Date(Date.UTC(2026, 1, 18, 15, 51, 55)));
const afterExactMidTerm = calculateDaLiuRen(new Date(Date.UTC(2026, 1, 18, 15, 51, 56)));
assert.equal(beforeExactMidTerm.monthGeneral, '子');
assert.equal(afterExactMidTerm.monthGeneral, '亥');

const midnight = calculateDaLiuRen(parseChinaWallDateTime('2026-01-02T00:00'));
assert.equal(midnight.date.toISOString(), '2026-01-01T16:00:00.000Z');
assert.equal(midnight.dayPillar.full, '丙子');
assert.equal(midnight.hourBranch, '子');
assert.deepEqual(midnight.transmissions, ['寅', '卯', '辰']);

const fuYin = calculateDaLiuRen(parseChinaWallDateTime('2026-01-15T01:00'));
assert.equal(fuYin.transmissionMethod, '伏吟·自信');
assert.deepEqual(fuYin.transmissions, ['丑', '戌', '未']);
assert.equal(fuYin.traditionalMethodVerified, false);

const fanYin = calculateDaLiuRen(parseChinaWallDateTime('2026-01-03T13:00'));
assert.equal(fanYin.transmissionMethod, '返吟·无亲');
assert.deepEqual(fanYin.transmissions, ['亥', '未', '丑']);
assert.equal(fanYin.traditionalMethodVerified, false);

const bieZe = calculateDaLiuRen(parseChinaWallDateTime('2026-01-23T03:00'));
assert.equal(bieZe.transmissionMethod, '别责');
assert.deepEqual(bieZe.transmissions, ['丑', '巳', '巳']);
assert.equal(bieZe.traditionalMethodVerified, false);

// 己卯日伏吟：初传卯、中传子（卯刑子），因与初传互刑，末传取子冲午
const fuYinMutualClash = calculateDaLiuRen(parseChinaWallDateTime('2026-01-05T02:00'));
assert.equal(fuYinMutualClash.transmissionMethod, '伏吟·自信');
assert.deepEqual(fuYinMutualClash.transmissions, ['卯', '子', '午']);

const baZhuan = calculateDaLiuRen(parseChinaWallDateTime('2026-02-02T02:00'));
assert.equal(baZhuan.transmissionMethod, '八专');
assert.deepEqual(baZhuan.transmissions, ['卯', '午', '午']);

const maoXing = calculateDaLiuRen(parseChinaWallDateTime('2026-01-03T08:00'));
assert.equal(maoXing.transmissionMethod, '昴星');
assert.deepEqual(maoXing.transmissions, ['子', '辰', '戌']);

for (const [hour, expected] of [[0, '子'], [1, '丑'], [2, '丑'], [23, '子']]) {
  const chart = calculateDaLiuRen(parseChinaWallDateTime(`2026-01-21T${String(hour).padStart(2, '0')}:00`));
  assert.equal(chart.hourBranch, expected, `${hour}:00 should map to ${expected}时`);
}

const branchesFromPlate = (plate) => plate.filter(Boolean);
assert.equal(new Set(branchesFromPlate(midnight.earthPlate)).size, 12);
assert.equal(new Set(branchesFromPlate(midnight.heavenPlate)).size, 12);
assert.equal(new Set(branchesFromPlate(midnight.generals)).size, 12);
assert.equal(midnight.generals.includes('贵人'), true);
assert.equal(midnight.lessons.length, 4);
assert.equal(midnight.transmissions.length, 3);
assert.ok(['元首', '重审', '知一', '涉害', '蒿矢', '弹射', '八专', '别责', '昴星'].includes(midnight.transmissionMethod));

const daytimeGuiren = getGeneralMapping('甲', BRANCHES.indexOf('午'), BRANCHES);
assert.equal(daytimeGuiren.noble, '丑');
assert.equal(daytimeGuiren.byBranch[BRANCHES.indexOf('丑')], '贵人');
assert.equal(daytimeGuiren.byEarthBranch[BRANCHES.indexOf(daytimeGuiren.nobleEarthBranch)], '贵人');
assert.deepEqual([...daytimeGuiren.byBranch].sort(), [
  '贵人', '腾蛇', '朱雀', '六合', '勾陈', '青龙', '天空', '白虎', '太常', '玄武', '太阴', '天后',
].sort());
const nightGuiren = getGeneralMapping('甲', BRANCHES.indexOf('子'), BRANCHES);
assert.equal(nightGuiren.noble, '未');
assert.equal(nightGuiren.byBranch[BRANCHES.indexOf('未')], '贵人');
assert.equal(nightGuiren.byEarthBranch[BRANCHES.indexOf(nightGuiren.nobleEarthBranch)], '贵人');
assert.deepEqual([...nightGuiren.byBranch].sort(), [
  '贵人', '腾蛇', '朱雀', '六合', '勾陈', '青龙', '天空', '白虎', '太常', '玄武', '太阴', '天后',
].sort());

assert.throws(() => calculateDaLiuRen(new Date(Number.NaN)), /起课日期或时间无效/);

console.log('daliurenCalc unit tests passed');
