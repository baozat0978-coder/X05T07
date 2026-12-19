/**
 * Transparent, explainable Rule Engine computing live risk scores (0–100) per unit
 * from actual conclusions, overlapping plans, active KNTC petitions, and weekly report status.
 */

export const DEFAULT_RISK_WEIGHTS = {
  overdueConclusion: { perItem: 18, max: 45, label: 'Kết luận quá hạn' },
  dueSoonConclusion: { perItem: 6, max: 18, label: 'Kết luận sắp đến hạn' },
  planOverlap: { perItem: 12, max: 24, label: 'Kế hoạch chồng chéo' },
  openPetition: { perItem: 6, max: 24, label: 'Đơn thư KNTC chưa xong' },
  lateReport: { perItem: 12, max: 12, label: 'Báo cáo tuần chậm/chưa nộp' },
};

function matchesUnit(a = '', b = '') {
  const clean = (s) =>
    String(s)
      .replace(/\s*\([^)]*\)\s*/g, '')
      .trim()
      .toLowerCase();
  const ca = clean(a);
  const cb = clean(b);
  return Boolean(ca && cb && (ca === cb || ca.includes(cb) || cb.includes(ca)));
}

/**
 * Calculates live risk scores and factor-by-factor breakdown for every monitored unit.
 */
export function computeLiveRiskUnits({
  baseUnits = [],
  conclusions = [],
  plans = [],
  petitions = [],
  reports = [],
  highThreshold = 75,
  weights = DEFAULT_RISK_WEIGHTS,
}) {
  const mediumThreshold = Math.max(35, highThreshold - 25);

  return baseUnits
    .map((u) => {
      const unitConclusions = conclusions.filter((c) => matchesUnit(c.targetUnit, u.unit));
      const overdueCount = unitConclusions.filter((c) => c.status === 'Quá hạn').length;
      const dueSoonCount = unitConclusions.filter((c) => c.status === 'Sắp đến hạn').length;

      const unitPlans = plans.filter((p) => matchesUnit(p.targetUnit, u.unit));
      const overlapCount = unitPlans.filter(
        (p) => Boolean(p.overlapWith) || String(p.status).includes('Trùng')
      ).length;

      const unitPetitions = petitions.filter((p) => matchesUnit(p.targetUnit, u.unit));
      const openPetitionCount = unitPetitions.filter(
        (p) => p.status !== 'Đã giải quyết' && p.status !== 'Trùng lặp'
      ).length;

      const unitReport = reports.find((r) => matchesUnit(r.unit, u.unit));
      const isLateReport = unitReport ? unitReport.status !== 'Đã nộp' : false;

      const breakdown = [];
      const pushFactor = (key, count, detail) => {
        if (count <= 0) return;
        const w = weights[key];
        const points = Math.min(w.max, count * w.perItem);
        breakdown.push({
          key,
          label: w.label,
          count,
          perItem: w.perItem,
          max: w.max,
          points,
          detail,
        });
      };

      pushFactor('overdueConclusion', overdueCount, `${overdueCount} kiến nghị quá hạn khắc phục`);
      pushFactor('dueSoonConclusion', dueSoonCount, `${dueSoonCount} kiến nghị sắp đến hạn`);
      pushFactor('planOverlap', overlapCount, `${overlapCount} kế hoạch có cảnh báo trùng lịch`);
      pushFactor('openPetition', openPetitionCount, `${openPetitionCount} đơn thư KNTC đang xử lý`);
      pushFactor('lateReport', isLateReport ? 1 : 0, 'Báo cáo tuần chưa hoàn tất/chậm hạn');

      const baseBaseline = 12; // Baseline operational monitoring score
      const rawPoints = breakdown.reduce((sum, item) => sum + item.points, 0);
      const riskScore = Math.min(100, Math.max(0, baseBaseline + rawPoints));

      const level =
        riskScore >= highThreshold
          ? 'Cao'
          : riskScore >= mediumThreshold
          ? 'Trung bình'
          : 'Thấp';

      const autoReason =
        breakdown.length > 0
          ? breakdown.map((b) => b.detail).join(' • ') + '.'
          : 'Hoàn thành tốt kết luận, không tồn đọng đơn thư hoặc cảnh báo trùng lịch.';

      return {
        ...u,
        riskScore,
        baseline: baseBaseline,
        level,
        overdueCount,
        openPetitionCount,
        overlapCount,
        breakdown,
        reason: autoReason,
      };
    })
    .sort((a, b) => b.riskScore - a.riskScore);
}
