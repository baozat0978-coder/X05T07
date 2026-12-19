import { parseViDate, formatViDate, rangesOverlap } from './date.js';

export const EXTERNAL_TEAM_SCHEDULES = [
  {
    id: 'EXT-01',
    unit: 'Cơ sở Đào tạo K',
    label: 'Đoàn Kiểm tra Điều lệnh',
    startDate: '18/12/2026',
    endDate: '22/12/2026',
  },
  {
    id: 'EXT-02',
    unit: 'Công an tỉnh M',
    label: 'Đoàn Kiểm toán tài chính nội bộ',
    startDate: '12/12/2026',
    endDate: '20/12/2026',
  },
];

/**
 * Finds the first overlapping schedule for `targetUnit` within [startDateStr, endDateStr]
 * against both external schedules and existing plans in state.
 * Returns a human-readable description string, or null when no overlap exists.
 */
export function findPlanOverlap(
  targetUnit,
  startDateStr,
  endDateStr,
  plans = [],
  external = EXTERNAL_TEAM_SCHEDULES
) {
  const start = parseViDate(startDateStr);
  const end = parseViDate(endDateStr);
  if (!start || !end || start.getTime() > end.getTime()) return null;

  for (const ext of external) {
    if (ext.unit !== targetUnit) continue;
    const extStart = parseViDate(ext.startDate);
    const extEnd = parseViDate(ext.endDate);
    if (rangesOverlap(start, end, extStart, extEnd)) {
      return `${ext.label} (${ext.startDate} – ${ext.endDate})`;
    }
  }

  for (const p of plans) {
    if (p.targetUnit !== targetUnit) continue;
    const pStart = parseViDate(p.startDate);
    const pEnd = parseViDate(p.endDate);
    if (rangesOverlap(start, end, pStart, pEnd)) {
      return `${p.id}: ${p.title} (${p.startDate} – ${p.endDate})`;
    }
  }

  return null;
}

/**
 * Returns the external schedules for a target unit.
 */
export function getExternalSchedulesForUnit(targetUnit) {
  return EXTERNAL_TEAM_SCHEDULES.filter((e) => e.unit === targetUnit);
}

/**
 * Suggests the earliest conflict-free inclusive window [startDate, endDate] (DD/MM/YYYY)
 * of length `durationDays` starting from `fromDateStr` for `targetUnit`.
 */
export function findNextAvailableWindow(
  targetUnit,
  durationDays = 7,
  fromDateStr,
  plans = [],
  external = EXTERNAL_TEAM_SCHEDULES
) {
  const safeDuration = Math.max(1, Number(durationDays) || 7);
  const startBase = parseViDate(fromDateStr) || new Date();
  const cursor = new Date(startBase.getFullYear(), startBase.getMonth(), startBase.getDate());

  for (let attempt = 0; attempt < 180; attempt += 1) {
    const candidateStart = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate());
    const candidateEnd = new Date(candidateStart.getTime());
    candidateEnd.setDate(candidateEnd.getDate() + safeDuration - 1);
    const startStr = formatViDate(candidateStart);
    const endStr = formatViDate(candidateEnd);
    if (!findPlanOverlap(targetUnit, startStr, endStr, plans, external)) {
      return { startDate: startStr, endDate: endStr };
    }
    cursor.setDate(cursor.getDate() + 1);
  }
  return null;
}

/**
 * Groups internal plans and external schedules by target unit and marks conflicting bars.
 */
export function buildTimelineRows(plans = [], external = EXTERNAL_TEAM_SCHEDULES, defaultUnits = []) {
  const unitSet = new Set(defaultUnits);
  plans.forEach((p) => p.targetUnit && unitSet.add(p.targetUnit));
  external.forEach((e) => e.unit && unitSet.add(e.unit));

  return Array.from(unitSet).map((unit) => {
    const bars = [];

    external
      .filter((e) => e.unit === unit)
      .forEach((e, idx) => {
        const start = parseViDate(e.startDate);
        const end = parseViDate(e.endDate);
        if (!start || !end) return;
        bars.push({
          id: e.id || `EXT-${unit}-${idx}`,
          kind: 'external',
          title: e.label,
          subtitle: 'Đoàn kiểm tra ngoài',
          startDate: e.startDate,
          endDate: e.endDate,
          start,
          end,
          status: 'Đoàn ngoài',
          hasConflict: false,
          conflictWith: [],
        });
      });

    plans
      .filter((p) => p.targetUnit === unit)
      .forEach((p) => {
        const start = parseViDate(p.startDate);
        const end = parseViDate(p.endDate);
        if (!start || !end) return;
        bars.push({
          id: p.id,
          kind: 'plan',
          title: `${p.id} — ${p.title}`,
          shortLabel: p.id,
          subtitle: p.leadUnit,
          startDate: p.startDate,
          endDate: p.endDate,
          start,
          end,
          status: p.status,
          hasConflict: false,
          conflictWith: [],
        });
      });

    for (let i = 0; i < bars.length; i += 1) {
      for (let j = i + 1; j < bars.length; j += 1) {
        if (rangesOverlap(bars[i].start, bars[i].end, bars[j].start, bars[j].end)) {
          bars[i].hasConflict = true;
          bars[j].hasConflict = true;
          bars[i].conflictWith.push(bars[j].id);
          bars[j].conflictWith.push(bars[i].id);
        }
      }
    }

    bars.sort((a, b) => a.start.getTime() - b.start.getTime());
    return {
      unit,
      bars,
      conflictCount: bars.filter((b) => b.hasConflict && b.kind === 'plan').length,
    };
  });
}
