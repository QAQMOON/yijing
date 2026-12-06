import assert from 'node:assert/strict';
import { calculateQiMen } from '../src/utils/qimenCalc.js';

function byPos(chart, pos) {
  return chart.palaces.find((palace) => palace.pos === pos);
}

// 1. 2026-05-28 02:05 CST: 小满中元 阳遁2局, 壬寅日 辛丑时 (甲午辛旬, 旬首落中五寄坤二)
// 时干辛与旬首六仪同宫(5→寄2), 故天盘伏吟; 值使死门从5顺飞7步至震3宫。
const sample = calculateQiMen(new Date(Date.UTC(2026, 4, 27, 18, 5)));

assert.equal(sample.method, '时家转盘（拆补法）');
assert.equal('juMethod' in sample, false);
assert.equal(sample.termName, '小满');
assert.equal(sample.yuan, '中元');
assert.equal(sample.direction, '阳遁');
assert.equal(sample.ju, 2);
assert.equal(sample.pillars.year.full, '丙午');
assert.equal(sample.pillars.month.full, '癸巳');
assert.equal(sample.pillars.day.full, '壬寅');
assert.equal(sample.pillars.hour.full, '辛丑');
assert.equal(sample.xun.head, '甲午');
assert.equal(sample.xun.chiefStem, '辛');
assert.equal(sample.xun.offset, 7);
assert.equal(sample.xun.voidBranches, '辰、巳');
assert.equal(sample.xunPalace, 5);
assert.equal(sample.dutyStar, '天禽');
assert.equal(sample.dutyDoor, '死门');
assert.equal(sample.starTarget, 2);
assert.equal(sample.doorTarget, 3);
assert.equal(byPos(sample, 3).door, '死门');
assert.equal(byPos(sample, 2).star, '天芮');
assert.equal(byPos(sample, 2).carriedStar, '天禽');
assert.equal(byPos(sample, 2).god, '值符');
assert.equal(byPos(sample, 5).earthStem, '辛');
assert.equal(byPos(sample, 5).star, '');

// 2. 2026-05-28 04:05 CST: 小满中元 阳遁2局, 壬寅日 壬寅时 (甲午辛旬, offset=8)
// 时干壬在地盘6宫(乾), 值符天禽/天芮转落乾6宫; 值使死门从5顺飞8步至巽4宫。
const rotatedYang = calculateQiMen(new Date(Date.UTC(2026, 4, 27, 20, 5)));
assert.equal(rotatedYang.pillars.hour.full, '壬寅');
assert.equal(rotatedYang.starTarget, 6);
assert.equal(rotatedYang.doorTarget, 4);
assert.equal(byPos(rotatedYang, 6).star, '天芮');
assert.equal(byPos(rotatedYang, 6).carriedStar, '天禽');
assert.equal(byPos(rotatedYang, 6).heavenStem, '戊');
assert.equal(byPos(rotatedYang, 6).carriedStem, '辛');
assert.equal(byPos(rotatedYang, 6).earthStem, '壬');
assert.equal(byPos(rotatedYang, 6).god, '值符');
// 阳遁八神顺时针沿 [1,8,3,4,9,2,7,6] 从6宫起: 6值符→1腾蛇→8太阴→3六合→4白虎→9玄武→2九地→7九天
assert.equal(byPos(rotatedYang, 1).god, '腾蛇');
assert.equal(byPos(rotatedYang, 8).god, '太阴');
assert.equal(byPos(rotatedYang, 3).god, '六合');
assert.equal(byPos(rotatedYang, 4).door, '死门');
assert.equal(byPos(rotatedYang, 3).star, '天蓬');
assert.equal(byPos(rotatedYang, 3).heavenStem, '乙');

// 3. 2026-05-30 02:05 CST: 小满下元 阳遁8局, 甲辰日 乙丑时
const lowerYuan = calculateQiMen(new Date(Date.UTC(2026, 4, 29, 18, 5)));
assert.equal(lowerYuan.pillars.day.full, '甲辰');
assert.equal(lowerYuan.yuan, '下元');
assert.equal(lowerYuan.ju, 8);
assert.notEqual(lowerYuan.starTarget, lowerYuan.xunPalace, '非伏吟局值符应随动态时干转动');

// 4. 阴遁验证: 2026-07-01 10:00 CST (夏至后阴遁)
// 验证阴遁地盘逆飞、值使逆飞、八神逆时针沿外八宫排布
const yinSample = calculateQiMen(new Date(Date.UTC(2026, 6, 1, 2, 0)));
assert.equal(yinSample.direction, '阴遁');
const ring = [1, 8, 3, 4, 9, 2, 7, 6];
const godStart = ring.indexOf(yinSample.starTarget);
const nextCounterClockwise = ring[(godStart - 1 + 8) % 8];
assert.equal(byPos(yinSample, yinSample.starTarget).god, '值符');
assert.equal(byPos(yinSample, nextCounterClockwise).god, '腾蛇');
// 确保外八宫都有唯一星、门、神、天盘干、地盘干
const outerPalaces = yinSample.palaces.filter((p) => p.pos !== 5);
assert.equal(new Set(outerPalaces.map((p) => p.star)).size, 8);
assert.equal(new Set(outerPalaces.map((p) => p.door)).size, 8);
assert.equal(new Set(outerPalaces.map((p) => p.god)).size, 8);
assert.equal(new Set(outerPalaces.map((p) => p.heavenStem)).size, 8);
assert.equal(new Set(yinSample.palaces.map((p) => p.earthStem)).size, 9);

console.log('qimenCalc unit tests passed');
