import React, { useState, useMemo } from 'react';
import {
  TrendingUp,
  AlertTriangle,
  ShieldAlert,
  Users,
  ArrowRight,
  CheckCircle2,
  CalendarX2,
  Clock,
  Search,
  FileSpreadsheet,
  Printer,
  Filter,
} from 'lucide-react';
import { riskUnits } from '../data/mockData';
import { useApp } from '../context/AuthContext';
import { Button, SegmentedButtons } from './ui/Button';
import { exportToExcelCsv, exportOfficialPdf } from '../utils/exportUtils';

export default function DashboardView({ onNavigate }) {
  const { plans, conclusions, systemConfig, addLog, currentUser } = useApp();
  const [riskFilter, setRiskFilter] = useState('Tất cả');
  const [overdueFilter, setOverdueFilter] = useState('Tất cả');
  const [query, setQuery] = useState('');

  // Tính toán cảnh báo động từ dữ liệu thực tế trong hệ thống
  const overlapPlans = useMemo(() => plans.filter((p) => Boolean(p.overlapWith)), [plans]);
  const overdueConclusions = useMemo(
    () => conclusions.filter((c) => c.status === 'Quá hạn'),
    [conclusions]
  );
  const dueSoonConclusions = useMemo(
    () => conclusions.filter((c) => c.status === 'Sắp đến hạn'),
    [conclusions]
  );
  const completedCount = useMemo(
    () => conclusions.filter((c) => c.status === 'Đã hoàn thành').length,
    [conclusions]
  );

  const completionPct = conclusions.length
    ? Math.round((completedCount / conclusions.length) * 1000) / 10
    : 0;
  const avgProgress = conclusions.length
    ? Math.round(
        (conclusions.reduce((sum, c) => sum + c.progress, 0) / conclusions.length) * 10
      ) / 10
    : 0;

  // Áp dụng ngưỡng rủi ro Cao do Admin cấu hình
  const evaluatedRiskUnits = useMemo(
    () =>
      riskUnits.map((u) => {
        const dynamicLevel =
          u.riskScore >= systemConfig.riskHighThreshold
            ? 'Cao'
            : u.riskScore >= 45
            ? 'Trung bình'
            : 'Thấp';
        return { ...u, level: dynamicLevel };
      }),
    [systemConfig.riskHighThreshold]
  );

  const dynamicKpis = [
    {
      id: 'conclusion-rate',
      label: 'Tiến độ thực hiện kết luận',
      value: `${avgProgress}%`,
      delta: `${completedCount}/${conclusions.length} kết luận hoàn thành 100%`,
      note: `Tỷ lệ chốt hoàn thành: ${completionPct}% (NQ 32-NQ/TW)`,
    },
    {
      id: 'recovery-rate',
      label: 'Đơn vị rủi ro mức Cao',
      value: String(evaluatedRiskUnits.filter((u) => u.level === 'Cao').length).padStart(2, '0'),
      delta: `Ngưỡng cảnh báo ≥ ${systemConfig.riskHighThreshold} điểm`,
      note: 'Tự động tính từ đơn thư & kiến nghị quá hạn',
    },
    {
      id: 'active-teams',
      label: 'Kế hoạch & Cảnh báo trùng lịch',
      value: String(plans.length).padStart(2, '0'),
      delta: `${String(overlapPlans.length).padStart(2, '0')} cảnh báo trùng đối tượng/địa bàn`,
      note: 'Đồng bộ lịch toàn lực lượng X05 – PX05',
      highlightWarn: overlapPlans.length > 0,
    },
    {
      id: 'overdue-alerts',
      label: 'Kết luận quá hạn / sắp hạn',
      value: String(overdueConclusions.length + dueSoonConclusions.length).padStart(2, '0'),
      delta: `${String(overdueConclusions.length).padStart(2, '0')} quá hạn • ${String(
        dueSoonConclusions.length
      ).padStart(2, '0')} sắp đến hạn`,
      note: 'Cần Phòng 1 đôn đốc & giám sát sát sao',
      highlightDanger: overdueConclusions.length > 0,
    },
  ];

  const filteredUnits = evaluatedRiskUnits.filter((u) => {
    const matchLevel = riskFilter === 'Tất cả' || u.level === riskFilter;
    const matchOverdue =
      overdueFilter === 'Tất cả' ||
      (overdueFilter === 'Có quá hạn' ? u.overdueCount > 0 : u.overdueCount === 0);
    const q = query.trim().toLowerCase();
    const matchQuery =
      !q ||
      u.unit.toLowerCase().includes(q) ||
      u.domain.toLowerCase().includes(q) ||
      u.reason.toLowerCase().includes(q);
    return matchLevel && matchOverdue && matchQuery;
  });

  const getBadgeStyle = (level) => {
    if (level === 'Cao') return 'bg-red-100 text-red-800 border-red-200';
    if (level === 'Trung bình') return 'bg-amber-100 text-amber-800 border-amber-200';
    return 'bg-emerald-100 text-emerald-800 border-emerald-200';
  };

  const getScoreBarColor = (score) => {
    if (score >= systemConfig.riskHighThreshold) return 'bg-red-500';
    if (score >= 45) return 'bg-amber-500';
    return 'bg-emerald-500';
  };

  const getIcon = (id) => {
    if (id === 'conclusion-rate') return <CheckCircle2 className="w-5 h-5 text-emerald-600" />;
    if (id === 'recovery-rate') return <TrendingUp className="w-5 h-5 text-blue-700" />;
    if (id === 'active-teams') return <Users className="w-5 h-5 text-amber-600" />;
    return <AlertTriangle className="w-5 h-5 text-red-600" />;
  };

  const handleExportExcel = () => {
    exportToExcelCsv({
      filename: 'canh-bao-rui-ro-don-vi-x05.csv',
      headers: [
        'Mã đơn vị',
        'Đơn vị / Địa bàn',
        'Lĩnh vực trọng điểm',
        'Điểm rủi ro',
        'Mức độ',
        'Số đơn thư',
        'Kiến nghị quá hạn',
        'Cơ sở cảnh báo tự động',
      ],
      rows: filteredUnits.map((u) => [
        u.id,
        u.unit,
        u.domain,
        `${u.riskScore}/100`,
        u.level,
        u.petitions,
        u.overdueCount,
        u.reason,
      ]),
    });
    addLog(`Xuất bảng Excel Cảnh báo rủi ro đơn vị (${filteredUnits.length} đơn vị)`, currentUser, {
      category: 'reporting',
      targetCode: 'RISK-XLS',
      detail: `Bộ lọc: Mức độ="${riskFilter}", Quá hạn="${overdueFilter}".`,
    });
  };

  const handleExportPdf = () => {
    exportOfficialPdf({
      docCode: 'Số: 49/BC-X05-P1',
      title: 'BÁO CÁO CẢNH BÁO RỦI RO & CHỐNG TRÙNG CHÉO THANH TRA',
      subtitle: `Ngưỡng cảnh báo rủi ro cao: từ ${systemConfig.riskHighThreshold}/100 điểm trở lên`,
      summaryItems: [
        {
          label: 'Kế hoạch trùng lịch cần điều phối',
          value: `${overlapPlans.length} kế hoạch`,
          note: 'Tổng số kế hoạch: ' + plans.length,
        },
        {
          label: 'Kết luận quá hạn thực hiện',
          value: `${overdueConclusions.length} kết luận`,
          note: `Sắp đến hạn: ${dueSoonConclusions.length} kết luận`,
        },
        {
          label: 'Tiến độ khắc phục trung bình',
          value: `${avgProgress}%`,
          note: `Hoàn thành 100%: ${completedCount}/${conclusions.length}`,
        },
      ],
      tableHeaders: [
        'Đơn vị / Địa bàn',
        'Lĩnh vực trọng điểm',
        'Điểm',
        'Mức độ',
        'Quá hạn',
        'Cơ sở cảnh báo',
      ],
      tableRows: filteredUnits.map((u) => [
        u.unit,
        u.domain,
        `${u.riskScore}/100`,
        u.level,
        String(u.overdueCount),
        u.reason,
      ]),
      signerName: currentUser?.fullName || 'Thượng tá Trần Minh Đức',
      signerTitle: currentUser?.title?.toUpperCase() || 'TRƯỞNG PHÒNG 1 (TỔNG HỢP)',
    });
    addLog('Xuất báo cáo PDF Cảnh báo rủi ro & Chống trùng chéo', currentUser, {
      category: 'reporting',
      targetCode: 'RISK-PDF',
      detail: 'Xuất mẫu văn bản chuẩn thể thức hành chính CAND.',
    });
  };

  return (
    <div className="space-y-8">
      {/* Banner định hướng NQ 32-NQ/TW */}
      <div className="bg-gradient-to-r from-[#0F2942] to-[#1B436B] text-white rounded-2xl p-6 sm:p-8 shadow-sm flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 text-[0.8125rem] font-medium">
            <ShieldAlert className="w-4 h-4 text-amber-300" />
            Quản trị dựa trên dữ liệu & rủi ro (Nghị quyết 32-NQ/TW)
          </div>
          <h2 className="text-xl sm:text-[1.375rem] font-bold leading-snug">
            Trung tâm Chỉ huy & Tổng hợp Dữ liệu —{' '}
            <span className="whitespace-nowrap">Phòng 1</span>
          </h2>
          <p className="text-sm sm:text-base text-slate-100 leading-relaxed max-w-2xl">
            Theo dõi chất lượng kết luận, phát hiện sớm trùng lịch thanh tra và cảnh báo rủi ro toàn lực lượng theo thời gian thực.
          </p>
        </div>
        <div className="flex flex-wrap gap-3 shrink-0">
          <Button variant="danger" size="lg" onClick={() => onNavigate('post-inspection')}>
            Xử lý quá hạn ({String(overdueConclusions.length).padStart(2, '0')})
            <ArrowRight className="w-4 h-4" />
          </Button>
          <Button variant="banner-outlined" size="lg" onClick={() => onNavigate('reporting')}>
            Tổng hợp báo cáo tuần
          </Button>
        </div>
      </div>

      {/* 4 Thẻ KPI động (lưới 2x2 rộng thoáng) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {dynamicKpis.map((item) => (
          <div
            key={item.id}
            className={`bg-white rounded-2xl border p-6 shadow-xs hover:shadow-sm transition ${
              item.highlightDanger
                ? 'border-red-200 ring-1 ring-red-100'
                : item.highlightWarn
                ? 'border-amber-200 ring-1 ring-amber-100'
                : 'border-slate-200'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <span className="text-[0.8125rem] font-semibold text-slate-600 uppercase tracking-wide leading-snug">
                {item.label}
              </span>
              <div className="p-2.5 rounded-xl bg-slate-50 shrink-0">{getIcon(item.id)}</div>
            </div>
            <div className="mt-3 text-3xl sm:text-4xl font-bold tabular-nums text-slate-900">
              {item.value}
            </div>
            <div
              className={`mt-2 text-sm font-semibold tabular-nums ${
                item.highlightDanger
                  ? 'text-red-700'
                  : item.highlightWarn
                  ? 'text-amber-700'
                  : 'text-slate-700'
              }`}
            >
              {item.delta}
            </div>
            <div className="mt-3 pt-3 border-t border-slate-100 text-[0.8125rem] text-slate-600 leading-relaxed">
              {item.note}
            </div>
          </div>
        ))}
      </div>

      {/* Khối Cảnh báo sớm xếp dọc toàn chiều rộng để dễ đọc đầy đủ thông tin */}
      <div className="space-y-8">
        {/* Khung 1: Cảnh báo trùng lịch / chồng chéo thanh tra */}
        <div className="bg-white rounded-2xl border border-amber-200 shadow-xs overflow-hidden flex flex-col">
          <div className="px-6 py-4 bg-amber-50/80 border-b border-amber-200 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <CalendarX2 className="w-5 h-5 text-amber-700 shrink-0" />
              <h3 className="text-base sm:text-lg font-bold text-amber-950">
                Cảnh báo Chống trùng chéo Kế hoạch ({overlapPlans.length})
              </h3>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('planning')}
              className="text-sm font-semibold text-amber-900 hover:underline inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
            >
              Điều phối ngay
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
          <div className="p-6 space-y-4 flex-1">
            {overlapPlans.length === 0 ? (
              <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 text-sm text-emerald-800 flex items-center gap-2.5">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                <span>Không phát hiện kế hoạch trùng đối tượng/địa bàn trong kỳ.</span>
              </div>
            ) : (
              overlapPlans.map((p) => (
                <div
                  key={p.id}
                  className="rounded-xl border border-amber-200/90 bg-amber-50/40 p-4 sm:p-5 space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-[0.8125rem] tabular-nums font-bold text-amber-900 bg-amber-100 px-2.5 py-0.5 rounded">
                      {p.id}
                    </span>
                    <span className="text-[0.8125rem] tabular-nums font-medium text-slate-600">
                      {p.startDate} – {p.endDate}
                    </span>
                  </div>
                  <div className="text-[0.9375rem] font-semibold text-slate-900 leading-snug">
                    {p.title}
                  </div>
                  <div className="text-sm text-slate-700">
                    Đơn vị bị trùng: <strong className="text-slate-900">{p.targetUnit}</strong>
                  </div>
                  <div className="text-sm text-amber-900 font-medium">
                    Trùng với: {p.overlapWith}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Khung 2: Cảnh báo Kết luận quá hạn & sắp đến hạn */}
        <div className="bg-white rounded-2xl border border-red-200 shadow-xs overflow-hidden flex flex-col">
          <div className="px-6 py-4 bg-red-50/80 border-b border-red-200 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <Clock className="w-5 h-5 text-red-700 shrink-0" />
              <h3 className="text-base sm:text-lg font-bold text-red-950">
                Cảnh báo Kết luận Quá hạn & Sắp đến hạn ({overdueConclusions.length + dueSoonConclusions.length})
              </h3>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('post-inspection')}
              className="text-sm font-semibold text-red-800 hover:underline inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
            >
              Đôn đốc ngay
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
          <div className="p-6 space-y-4 flex-1">
            {[...overdueConclusions, ...dueSoonConclusions].length === 0 ? (
              <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 text-sm text-emerald-800 flex items-center gap-2.5">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                <span>Tất cả kết luận thanh tra đã hoàn thành đúng hạn.</span>
              </div>
            ) : (
              [...overdueConclusions, ...dueSoonConclusions].slice(0, 3).map((c) => {
                const isOverdue = c.status === 'Quá hạn';
                return (
                  <div
                    key={c.id}
                    className={`rounded-xl border p-4 sm:p-5 space-y-2.5 ${
                      isOverdue
                        ? 'border-red-200/90 bg-red-50/35'
                        : 'border-amber-200/80 bg-amber-50/30'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono text-[0.8125rem] tabular-nums font-bold text-slate-800">
                        {c.id} • {c.targetUnit}
                      </span>
                      <span
                        className={`px-3 py-0.5 rounded-full text-[0.8125rem] tabular-nums font-semibold border ${
                          isOverdue
                            ? 'bg-red-100 text-red-800 border-red-200'
                            : 'bg-amber-100 text-amber-900 border-amber-200'
                        }`}
                      >
                        {isOverdue
                          ? `Quá hạn ${Math.abs(c.daysLeft)} ngày`
                          : `Còn ${c.daysLeft} ngày`}
                      </span>
                    </div>
                    <div className="text-[0.9375rem] font-medium text-slate-900 leading-relaxed">
                      {c.recommendation}
                    </div>
                    <div className="flex items-center gap-3 pt-1">
                      <div className="flex-1 bg-slate-200/80 h-2 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            isOverdue ? 'bg-red-500' : 'bg-amber-500'
                          }`}
                          style={{ width: `${c.progress}%` }}
                        />
                      </div>
                      <span className="text-sm tabular-nums font-semibold text-slate-800 w-12 text-right">
                        {c.progress}%
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Bản đồ rủi ro đơn vị + Bộ lọc đa tiêu chí + Xuất báo cáo */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-6 border-b border-slate-200 space-y-4">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <h3 className="text-lg sm:text-xl font-bold text-slate-900">
                Cảnh báo rủi ro sớm theo đơn vị (Risk Radar)
              </h3>
              <p className="text-sm text-slate-600 mt-1 leading-relaxed">
                Phân tích tự động từ đơn thư, tiến độ kết luận và báo cáo định kỳ (Ngưỡng Cao ≥ {systemConfig.riskHighThreshold} điểm).
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <Button variant="outlined" size="sm" hasLeadingIcon onClick={handleExportExcel}>
                <FileSpreadsheet className="w-4 h-4 text-emerald-700" />
                Xuất Excel
              </Button>
              <Button variant="outlined" size="sm" hasLeadingIcon onClick={handleExportPdf}>
                <Printer className="w-4 h-4 text-[#0F2942]" />
                Xuất PDF CAND
              </Button>
            </div>
          </div>

          {/* Thanh lọc đa tiêu chí */}
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <div className="relative flex-1 min-w-[220px] max-w-sm">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Tìm đơn vị, lĩnh vực, nguyên nhân..."
                className="w-full pl-10 pr-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F2942]/20"
              />
            </div>

            <SegmentedButtons
              options={['Tất cả', 'Cao', 'Trung bình', 'Thấp']}
              value={riskFilter}
              onChange={setRiskFilter}
            />

            <div className="inline-flex items-center gap-2 text-sm">
              <Filter className="w-4 h-4 text-slate-400" />
              <select
                value={overdueFilter}
                onChange={(e) => setOverdueFilter(e.target.value)}
                aria-label="Lọc theo tình trạng quá hạn"
                className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-700"
              >
                <option value="Tất cả">Tất cả quá hạn</option>
                <option value="Có quá hạn">Có kiến nghị quá hạn</option>
                <option value="Không quá hạn">Không có quá hạn</option>
              </select>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 text-[0.8125rem] font-semibold text-slate-700 border-b border-slate-200">
                <th className="py-3.5 px-5">Đơn vị / Địa bàn</th>
                <th className="py-3.5 px-5">Lĩnh vực trọng điểm</th>
                <th className="py-3.5 px-5 w-40">Điểm rủi ro</th>
                <th className="py-3.5 px-5 text-center">Quá hạn / Đơn</th>
                <th className="py-3.5 px-5 text-center">Mức độ</th>
                <th className="py-3.5 px-5">Cơ sở cảnh báo tự động</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filteredUnits.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-sm text-slate-600">
                    Không có đơn vị nào phù hợp với tiêu chí lọc hiện tại.
                  </td>
                </tr>
              ) : (
                filteredUnits.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50/70">
                    <td className="py-4 px-5 font-semibold text-slate-900 text-[0.9375rem]">
                      {u.unit}
                    </td>
                    <td className="py-4 px-5 text-slate-700">{u.domain}</td>
                    <td className="py-4 px-5">
                      <div className="flex items-baseline gap-1 tabular-nums">
                        <span className="text-base font-bold text-slate-900">{u.riskScore}</span>
                        <span className="text-xs text-slate-500">/100</span>
                      </div>
                      <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden mt-1.5">
                        <div
                          className={`h-full rounded-full ${getScoreBarColor(u.riskScore)}`}
                          style={{ width: `${u.riskScore}%` }}
                        />
                      </div>
                    </td>
                    <td className="py-4 px-5 text-center text-sm tabular-nums whitespace-nowrap">
                      <span
                        className={`font-semibold ${
                          u.overdueCount > 0 ? 'text-red-700' : 'text-slate-700'
                        }`}
                      >
                        {u.overdueCount} quá hạn
                      </span>
                      <span className="text-slate-400"> • </span>
                      <span className="text-slate-700">{u.petitions} đơn</span>
                    </td>
                    <td className="py-4 px-5 text-center">
                      <span
                        className={`inline-block whitespace-nowrap px-3 py-1 rounded-full text-[0.8125rem] font-semibold border ${getBadgeStyle(
                          u.level
                        )}`}
                      >
                        {u.level}
                      </span>
                    </td>
                    <td className="py-4 px-5 text-sm text-slate-700 leading-relaxed max-w-md">
                      {u.reason}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
