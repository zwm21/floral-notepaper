import type { LocalDateKey } from "./types";

const DATE_KEY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

export function formatLocalDateKey(date: Date = new Date()): LocalDateKey {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function parseLocalDateKey(key: LocalDateKey): Date {
  const match = DATE_KEY_PATTERN.exec(key);
  if (!match) throw new Error(`Invalid local date key: ${key}`);
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(year, month - 1, day);
  if (formatLocalDateKey(date) !== key) {
    throw new Error(`Invalid local date key: ${key}`);
  }
  return date;
}

export function addDays(key: LocalDateKey, amount: number): LocalDateKey {
  const date = parseLocalDateKey(key);
  date.setDate(date.getDate() + amount);
  return formatLocalDateKey(date);
}

export function addMonths(key: LocalDateKey, amount: number): LocalDateKey {
  const date = parseLocalDateKey(key);
  const day = date.getDate();
  date.setDate(1);
  date.setMonth(date.getMonth() + amount);
  const lastDay = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  date.setDate(Math.min(day, lastDay));
  return formatLocalDateKey(date);
}

export function compareDateKeys(left: LocalDateKey, right: LocalDateKey): number {
  return left.localeCompare(right);
}

export function isPastDateKey(key: LocalDateKey, today: LocalDateKey): boolean {
  return compareDateKeys(key, today) < 0;
}

export function isFutureDateKey(key: LocalDateKey, today: LocalDateKey): boolean {
  return compareDateKeys(key, today) > 0;
}

export function formatShortDate(key: LocalDateKey): string {
  parseLocalDateKey(key);
  return key.slice(5);
}

export function formatDisplayDate(key: LocalDateKey, locale = "zh-CN"): string {
  const date = parseLocalDateKey(key);
  return new Intl.DateTimeFormat(locale, {
    year: "numeric",
    month: "long",
    day: "numeric",
    weekday: "short",
  }).format(date);
}

export function formatMonthDay(key: LocalDateKey, locale = "zh-CN"): string {
  return new Intl.DateTimeFormat(locale, {
    month: "short",
    day: "numeric",
  }).format(parseLocalDateKey(key));
}

export function startOfYear(year: number): LocalDateKey {
  return `${year}-01-01`;
}

export function endOfYear(year: number): LocalDateKey {
  return `${year}-12-31`;
}

export function yearFromDateKey(key: LocalDateKey): number {
  return parseLocalDateKey(key).getFullYear();
}
