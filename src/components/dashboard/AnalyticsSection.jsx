import React, { useMemo } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { BarChart3, PieChart as PieChartIcon, TrendingUp } from 'lucide-react';
import { Badge } from '../ui/Badge';
import { useApp } from '../../context/AuthContext';

const MONTHLY_TREND_BASE = [
  { month: 'T7', onTime: 11, late: 3 },
  { month: 'T8', onTime: 13, late: 2 },
  { month: 'T9', onTime: 12, late: 3 },
  { month: 'T10', onTime: 15, late: 2 },
  { month: 'T11', onTime: 16, late: 1 },
];

const CHART_PALETTE = {
  light: {
    grid: '#E5EBE6',
    tick: '#556359',
    tickStrong: '#39463D',
    cursor: 'rgba(14,110,53,0.06)',
    cursorAlt: 'rgba(14,110,53,0.06)',
    onTime: '#0E6E35',
    warning: '#C97A1E',
    late: '#9B1C1C',
  },
  dark: {
    grid: '#233328',
    tick: '#8A9F92',
    tickStrong: '#B8C8BE',
    cursor: 'rgba(127,209,155,0.08)',
    cursorAlt: 'rgba(127,209,155,0.08)',
    onTime: '#35A362',
    warning: '#D89A48',
    late: '#E06C65',
  },
};

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl bg-obsidian text-white px-3 py-2 shadow-lg border border-gold-light/25 text-xs space-y-1">
      {label && <div className="font-semibold text-gold-light">{label}</div>}
      {payload.map((entry) => (
        <div key={entry.name} className="flex items-center justify-between gap-4 tabular-nums">
          <span className="inline-flex items-center gap-1.5 text-slate-200">
            <span
              className="w-2 h-2 rounded-full shrink-0"
              style={{ backgroundColor: entry.color || entry.payload?.fill }}
              aria-hidden="true"
            />
            {entry.name}
          </span>
          <strong className="font-mono text-white">{entry.value}</strong>
        </div>
      ))}
    </div>
  );
}

/**
 * Interactive analytics section synced with live conclusions, plans, and risk units.
 */
export default function AnalyticsSection({
  conclusions = [],
  plans = [],
  riskUnits = [],
  onNavigate,
}) {
  const { theme } = useApp();
  const palette = theme === 'dark' ? CHART_PALETTE.dark : CHART_PALETTE.light;

  const statusData = useMemo(() => {
    const colors = {
      'Đã hoàn thành': palette.onTime,
      'Sắp đến hạn': palette.warning,
      'Quá hạn': palette.late,
    };
    const counts = { 'Đã hoàn thành': 0, 'Sắp đến hạn': 0, 'Quá hạn': 0 };
    conclusions.forEach((c) => {
      counts[c.status] = (counts[c.status] ?? 0) + 1;
    });
    return Object.entries(counts)
      .filter(([, value]) => value > 0)
      .map(([name, value]) => ({ name, value, fill: colors[name] }));
  }, [conclusions, palette]);

  const trendData = useMemo(() => {
    const doneCount = conclusions.filter((c) => c.status === 'Đã hoàn thành').length;
    const overdueCount = conclusions.filter((c) => c.status === 'Quá hạn').length;
    return [
      ...MONTHLY_TREND_BASE,
      {
        month: 'T12',
        onTime: 14 + doneCount,
        late: overdueCount,
      },
    ];
  }, [conclusions]);

  const unitData = useMemo(() => {
    return riskUnits.map((u) => {
      const shortName = u.unit
        .replace(' (Khối địa phương)', '')
        .replace('Đơn vị ', '')
        .replace('Cơ sở ', '');
      const planCount = plans.filter((p) => p.targetUnit === u.unit).length;
      return {
        name: shortName,
        risk: u.riskScore,
        plans: planCount,
      };
    });
  }, [riskUnits, plans]);

  const completionPct = useMemo(() => {
    if (conclusions.length === 0) return 0;
    const done = conclusions.filter((c) => c.status === 'Đã hoàn thành').length;
    return Math.round((done / conclusions.length) * 100);
  }, [conclusions]);

  return (
    <section
      aria-label="Biểu đồ phân tích điều hành"
      className="grid grid-cols-1 lg:grid-cols-12 gap-5"
      data-gsap="reveal"
    >
      {/* 1. Xu hướng hoàn thành kết luận 6 tháng */}
      <div className="lg:col-span-5 card-elevated rounded-2xl p-4 sm:p-5 flex flex-col min-w-0">
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="space-y-0.5">
            <h2 className="text-[15px] font-bold text-ink flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-brand-ink" aria-hidden="true" />
              Xu hướng kết luận 6 tháng
            </h2>
          </div>
          <Badge tone="primary">Live</Badge>
        </div>

        <div className="h-[210px] w-full min-w-0" role="img" aria-label="Biểu đồ cột xu hướng kết luận đúng hạn và trễ hạn 6 tháng gần nhất">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={trendData} margin={{ top: 6, right: 6, left: -22, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={palette.grid} vertical={false} />
              <XAxis dataKey="month" tick={{ fontSize: 11, fill: palette.tick }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: palette.tick }} axisLine={false} tickLine={false} allowDecimals={false} />
              <Tooltip content={<CustomTooltip />} cursor={{ fill: palette.cursor }} />
              <Bar dataKey="onTime" name="Đúng hạn" fill={palette.onTime} radius={[4, 4, 0, 0]} maxBarSize={24} />
              <Bar dataKey="late" name="Trễ hạn" fill={palette.late} radius={[4, 4, 0, 0]} maxBarSize={24} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="mt-3 pt-3 border-t border-line-subtle flex items-center gap-4 text-[11px] text-ink-secondary">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-brand" aria-hidden="true" />
            Đúng hạn
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-danger-strong" aria-hidden="true" />
            Trễ hạn
          </span>
        </div>
      </div>

      {/* 2. Điểm rủi ro theo đơn vị */}
      <div className="lg:col-span-4 card-elevated rounded-2xl p-4 sm:p-5 flex flex-col min-w-0">
        <div className="flex items-start justify-between gap-2 mb-4">
          <div className="space-y-0.5">
            <h2 className="text-[15px] font-bold text-ink flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-gold-dark" aria-hidden="true" />
              Phân bố điểm rủi ro
            </h2>
          </div>
        </div>

        <div className="h-[210px] w-full min-w-0" role="img" aria-label="Biểu đồ thanh ngang điểm rủi ro từng đơn vị">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={unitData}
              layout="vertical"
              margin={{ top: 4, right: 16, left: 4, bottom: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke={palette.grid} horizontal={false} />
              <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 11, fill: palette.tick }} axisLine={false} tickLine={false} />
              <YAxis
                type="category"
                dataKey="name"
                width={108}
                tick={{ fontSize: 11, fill: palette.tickStrong }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip content={<CustomTooltip />} cursor={{ fill: palette.cursorAlt }} />
              <Bar
                dataKey="risk"
                name="Điểm rủi ro"
                radius={[0, 5, 5, 0]}
                maxBarSize={20}
                className="cursor-pointer"
                onClick={() => onNavigate?.('planning')}
              >
                {unitData.map((entry) => (
                  <Cell
                    key={entry.name}
                    fill={entry.risk >= 75 ? palette.late : entry.risk >= 50 ? palette.warning : palette.onTime}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="mt-3 pt-3 border-t border-line-subtle flex items-center justify-between text-[11px] text-ink-muted">
          <span>Thang điểm 0 – 100</span>
          <button
            type="button"
            onClick={() => onNavigate?.('planning')}
            className="font-semibold text-brand-ink hover:underline cursor-pointer"
          >
            Xem lịch đoàn →
          </button>
        </div>
      </div>

      {/* 3. Donut tỷ lệ trạng thái kết luận */}
      <div className="lg:col-span-3 card-elevated rounded-2xl p-4 sm:p-5 flex flex-col min-w-0">
        <div className="space-y-0.5 mb-2">
          <h2 className="text-[15px] font-bold text-ink flex items-center gap-2">
            <PieChartIcon className="w-4 h-4 text-brand-ink" aria-hidden="true" />
            Trạng thái kết luận
          </h2>
          <p className="text-xs text-ink-muted tabular-nums">{conclusions.length} kết luận theo dõi</p>
        </div>

        <div className="relative h-[168px] w-full min-w-0" role="img" aria-label="Biểu đồ tròn phân bố trạng thái kết luận thanh tra">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={statusData}
                dataKey="value"
                nameKey="name"
                innerRadius={48}
                outerRadius={70}
                paddingAngle={3}
                stroke="none"
                onClick={() => onNavigate?.('post-inspection')}
                className="cursor-pointer"
              >
                {statusData.map((entry) => (
                  <Cell key={entry.name} fill={entry.fill} />
                ))}
              </Pie>
              <Tooltip content={<CustomTooltip />} />
            </PieChart>
          </ResponsiveContainer>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
            <span className="font-mono text-xl font-bold text-ink tabular-nums leading-none">
              {completionPct}%
            </span>
            <span className="text-[10.5px] text-ink-muted mt-1">hoàn tất</span>
          </div>
        </div>

        <div className="mt-auto pt-2.5 border-t border-line-subtle space-y-1.5 text-xs">
          {statusData.map((s) => (
            <button
              key={s.name}
              type="button"
              onClick={() => onNavigate?.('post-inspection')}
              className="w-full flex items-center justify-between gap-2 hover:bg-surface-subtle rounded px-1 py-0.5 transition cursor-pointer"
            >
              <span className="inline-flex items-center gap-2 text-ink-secondary">
                <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: s.fill }} aria-hidden="true" />
                {s.name}
              </span>
              <strong className="font-mono text-ink tabular-nums">{s.value}</strong>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
