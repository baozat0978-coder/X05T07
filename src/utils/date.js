/**
 * Date parsing, formatting, ISO week calculation, and overlap checks (DD/MM/YYYY).
 */

const pad = (n) => String(n).padStart(2, '0');

/**
 * Strictly parses a Vietnamese date string (DD/MM/YYYY).
 * Returns null for invalid syntax or rolled-over calendar dates like 32/13/2026.
 */
export function parseViDate(dateStr = '') {
  if (typeof dateStr !== 'string') return null;
  const match = dateStr.trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (!match) return null;
  const dd = Number(match[1]);
  const mm = Number(match[2]);
  const yyyy = Number(match[3]);
  const date = new Date(yyyy, mm - 1, dd);
  if (
    date.getFullYear() !== yyyy ||
    date.getMonth() !== mm - 1 ||
    date.getDate() !== dd
  ) {
    return null;
  }
  return date;
}

export function formatViDate(date) {
  return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()}`;
}

export function formatDateTime(date = new Date()) {
  return `${formatViDate(date)} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/**
 * Returns { week, year } using ISO-8601 week numbering (Monday start).
 */
export function getIsoWeekInfo(input = new Date()) {
  const date = new Date(Date.UTC(input.getFullYear(), input.getMonth(), input.getDate()));
  const dayNum = date.getUTCDay() || 7;
  date.setUTCDate(date.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
  const week = Math.ceil(((date - yearStart) / 86400000 + 1) / 7);
  return { week, year: date.getUTCFullYear() };
}

/**
 * Returns true if two inclusive date ranges [startA, endA] and [startB, endB] intersect.
 */
export function rangesOverlap(startA, endA, startB, endB) {
  if (!startA || !endA || !startB || !endB) return false;
  return startA.getTime() <= endB.getTime() && startB.getTime() <= endA.getTime();
}

/**
 * Computes deadline status relative to `referenceDate` (defaults to today at local midnight).
 */
export function getDeadlineMeta(deadlineStr, status, referenceDate = new Date()) {
  if (status === 'Hoàn thành') {
    return { isOverdue: false, isDueSoon: false, daysOverdue: 0, daysLeft: 0 };
  }
  const target = parseViDate(deadlineStr);
  if (!target) {
    return { isOverdue: false, isDueSoon: false, daysOverdue: 0, daysLeft: 0 };
  }
  const today = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate()
  );
  const diffDays = Math.round((target.getTime() - today.getTime()) / 86400000);
  return {
    isOverdue: diffDays < 0,
    isDueSoon: diffDays >= 0 && diffDays <= 2,
    daysOverdue: diffDays < 0 ? Math.abs(diffDays) : 0,
    daysLeft: diffDays,
  };
}
