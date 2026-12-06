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

for (const query of [
  'y=2024&m=2&d=30&h=12',
  'y=2024&m=2&d=29&h=abc',
  'y=2024&m=2&d=29&h=24',
  'y=2024&m=2&d=29&h=12&min=60',
  'y=2024&m=2&d=29&h=',
  'y=2024&m=2',
  'm=2&d=29',
  'h=12',
  'dt=',
  'dt=&y=2024&m=2&d=29',
]) {
  assert.equal(Number.isNaN(dateFromSearchParams(new URLSearchParams(query)).getTime()), true, `invalid date parameters: ${query}`);
}

assert.equal(
  formatChinaWallDateTime(dateFromSearchParams(new URLSearchParams('y=2024&m=2&d=29&h=23&min=59'))),
  '2024-02-29T23:59',
);
assert.equal(
  formatChinaWallDateTime(dateFromSearchParams(new URLSearchParams('y=2024&m=2&d=29'))),
  '2024-02-29T00:00',
  'legacy date-only links retain their midnight default',
);
assert.equal(
  formatChinaWallDateTime(dateFromSearchParams(new URLSearchParams('y=2024&m=2&d=29&h=12'))),
  '2024-02-29T12:00',
);
for (const query of ['', 'mode=now', 'lines=111111&source=random']) {
  const before = Date.now();
  const actual = dateFromSearchParams(new URLSearchParams(query)).getTime();
  assert.ok(actual >= before && actual <= Date.now(), `missing date parameters use current time: ${query}`);
}

console.log('China Standard Time parsing tests passed');
