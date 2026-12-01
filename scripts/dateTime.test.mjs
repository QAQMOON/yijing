import assert from 'node:assert/strict';
import {
  dateFromSearchParams,
  formatChinaWallDateTime,
  getDatePartsInTimeZone,
  isValidChinaWallDateTime,
  parseChinaWallDateTime,
  toChinaDateTimeInputValue,
} from '../src/utils/dateTime.js';

const standardTime = parseChinaWallDateTime('1990-05-08T12:00');
assert.equal(standardTime.toISOString(), '1990-05-08T04:00:00.000Z');
assert.deepEqual(getDatePartsInTimeZone(standardTime, 'Asia/Shanghai'), {
  year: 1990,
  month: 5,
  day: 8,
  hour: 12,
  minute: 0,
  second: 0,
});
assert.equal(formatChinaWallDateTime(standardTime), '1990-05-08T12:00');
assert.equal(toChinaDateTimeInputValue(standardTime), '1990-05-08T12:00');

assert.equal(isValidChinaWallDateTime('2024-02-29T23:59'), true);
assert.equal(isValidChinaWallDateTime('2024-02-30T12:00'), false);
assert.equal(isValidChinaWallDateTime('2024-03-10T02:30'), true, 'fixed UTC+8 input does not inherit another locale DST transition');
assert.equal(isValidChinaWallDateTime('2024-03-10T24:00'), false);
assert.equal(isValidChinaWallDateTime('2024-03-10T02:60'), false);

assert.equal(Number.isNaN(dateFromSearchParams(new URLSearchParams('dt=2024-02-30T12%3A00')).getTime()), true);
assert.equal(
  formatChinaWallDateTime(dateFromSearchParams(new URLSearchParams('dt=2024-04-04T12%3A00'))),
  '2024-04-04T12:00',
);

console.log('China Standard Time parsing tests passed');
