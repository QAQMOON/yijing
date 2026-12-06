const pad = (value) => String(value).padStart(2, '0');
const SHANGHAI_TIME_ZONE = 'Asia/Shanghai';

export function getDatePartsInTimeZone(date, timeZone = SHANGHAI_TIME_ZONE) {
  if (timeZone === SHANGHAI_TIME_ZONE) return getChinaStandardTimeParts(date);
  const values = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date).reduce((parts, item) => {
    if (item.type !== 'literal') parts[item.type] = Number(item.value);
    return parts;
  }, {});

  return {
    year: values.year,
    month: values.month,
    day: values.day,
    hour: values.hour,
    minute: values.minute,
    second: values.second,
  };
}

export function getChinaStandardTimeParts(date) {
  const shifted = new Date(date.getTime() + 8 * 60 * 60_000);
  return {
    year: shifted.getUTCFullYear(),
    month: shifted.getUTCMonth() + 1,
    day: shifted.getUTCDate(),
    hour: shifted.getUTCHours(),
    minute: shifted.getUTCMinutes(),
    second: shifted.getUTCSeconds(),
  };
}

export function toChinaDateTimeInputValue(date = new Date()) {
  const parts = getDatePartsInTimeZone(date, SHANGHAI_TIME_ZONE);
  return `${parts.year}-${pad(parts.month)}-${pad(parts.day)}T${pad(parts.hour)}:${pad(parts.minute)}`;
}

export function parseChinaWallDateTime(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(value || '');
  if (!match) return new Date(Number.NaN);
  const [, yearText, monthText, dayText, hourText, minuteText] = match;
  const [year, month, day, hour, minute] = [yearText, monthText, dayText, hourText, minuteText].map(Number);
  const check = new Date(Date.UTC(year, month - 1, day, hour, minute));
  if (
    year < 1900 || year > 2100
    || check.getUTCFullYear() !== year
    || check.getUTCMonth() !== month - 1
    || check.getUTCDate() !== day
    || hour > 23
    || minute > 59
  ) return new Date(Number.NaN);
  return new Date(Date.UTC(year, month - 1, day, hour, minute) - 8 * 60 * 60_000);
}

export function isValidChinaWallDateTime(value) {
  return !Number.isNaN(parseChinaWallDateTime(value).getTime());
}

export function toDateTimeInputValue(date = new Date()) {
  return toChinaDateTimeInputValue(date);
}

export function parseLocalDateTime(value) {
  if (!value) return new Date();
  return parseChinaWallDateTime(value);
}

export function dateFromSearchParams(params) {
  if (params.has('dt')) return parseChinaWallDateTime(params.get('dt'));

  const legacyKeys = ['y', 'm', 'd', 'h', 'min'];
  if (!legacyKeys.some((key) => params.has(key))) return new Date();

  const parts = legacyKeys.map((key) => params.get(key));
  // Legacy date-only links use midnight; explicitly empty or invalid fields are errors.
  const values = parts.map((value, index) => value === null && index >= 3 ? '0' : value);
  if (values.some((value) => value === null || !/^\d+$/.test(value))) return new Date(Number.NaN);

  const [year, month, day, hour, minute] = values.map(Number);
  const value = `${String(year).padStart(4, '0')}-${pad(month)}-${pad(day)}T${pad(hour)}:${pad(minute)}`;
  return parseChinaWallDateTime(value);
}

export function formatDateTimeCN(date) {
  const parts = getDatePartsInTimeZone(date, SHANGHAI_TIME_ZONE);
  return `${parts.year}年${parts.month}月${parts.day}日 ${pad(parts.hour)}:${pad(parts.minute)}`;
}

export function formatChinaWallDateTime(date) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) return '';
  const parts = getDatePartsInTimeZone(date, SHANGHAI_TIME_ZONE);
  return `${parts.year}-${pad(parts.month)}-${pad(parts.day)}T${pad(parts.hour)}:${pad(parts.minute)}`;
}
