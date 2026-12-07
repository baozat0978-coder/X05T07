import React, { useState } from 'react';
import {
  TrendingUp,
  AlertTriangle,
  ShieldAlert,
  Users,
  ArrowRight,
  CheckCircle2,
} from 'lucide-react';
import { kpiStats, riskUnits } from '../data/mockData';
import { Button, SegmentedButtons } from './ui/Button';

export default function DashboardView({ onNavigate }) {
  const [riskFilter, setRiskFilter] = useState('Tất cả');

  const filteredUnits =
    riskFilter === 'Tất cả'
      ? riskUnits
      : riskUnits.filter((u) => u.level === riskFilter);

  const getBadgeStyle = (level) => {
    if (level === 'Cao') return 'bg-red-100 text-red-800 border-red-200';
    if (level === 'Trung bình') return 'bg-amber-100 text-amber-800 border-amber-200';
    return 'bg-emerald-100 text-emerald-800 border-emerald-200';
  };

  const getIcon = (id) => {
    if (id === 'conclusion-rate') return <CheckCircle2 className="w-5 h-5 text-emerald-600" />;
    if (id === 'recovery-rate') return <TrendingUp className="w-5 h-5 text-blue-700" />;
    if (id === 'active-teams') return <Users className="w-5 h-5 text-amber-600" />;
    return <AlertTriangle className="w-5 h-5 text-red-600" />;
  };

  return (
    <div className="space-y-6">
      {/* Banner định hướng NQ 32-NQ/TW */}
      <div className="bg-gradient-to-r from-[#0F2942] to-[#1B436B] text-white rounded-xl p-5 shadow-sm flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-white/15 text-xs font-medium mb-2">
            <ShieldAlert className="w-3.5 h-3.5 text-amber-300" />
            Quản trị dựa trên dữ liệu & rủi ro (Nghị quyết 32-NQ/TW)
          </div>
          <h2 className="text-lg font-semibold">
            Trung tâm Chỉ huy & Tổng hợp Dữ liệu — Phòng 1
          </h2>
          <p className="text-sm text-slate-200 mt-1">
            Theo dõi chất lượng kết luận, tiến độ khắc phục sau thanh tra và cảnh báo rủi ro toàn lực lượng theo thời gian thực.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5 shrink-0">
          <Button
            variant="danger"
            size="lg"
            onClick={() => onNavigate('post-inspection')}
          >
            Xử lý quá hạn (02)
            <ArrowRight className="w-4 h-4" />
          </Button>
          <Button
            variant="banner-outlined"
            size="lg"
            onClick={() => onNavigate('reporting')}
          >
            Tổng hợp báo cáo tuần
          </Button>
        </div>
      </div>

      {/* 4 Thẻ KPI */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {kpiStats.map((item) => (
          <div
            key={item.id}
            className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs hover:shadow-sm transition"
          >
            <div className="flex items-start justify-between gap-2">
              <span className="text-xs font-medium text-slate-500 uppercase tracking-wide">
                {item.label}
              </span>
              <div className="p-2 rounded-lg bg-slate-50">{getIcon(item.id)}</div>
            </div>
            <div className="mt-2 text-2xl font-bold text-slate-900">{item.value}</div>
            <div className="mt-1 text-xs font-medium text-slate-700">{item.delta}</div>
            <div className="mt-2 pt-2 border-t border-slate-100 text-[11px] text-slate-500">
              {item.note}
            </div>
          </div>
        ))}
      </div>

      {/* Bản đồ rủi ro đơn vị */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              Cảnh báo rủi ro sớm theo đơn vị (Risk Radar)
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Phân tích tự động từ dữ liệu đơn thư, tiến độ kết luận và báo cáo định kỳ — hỗ trợ Phòng 1 tham mưu thanh tra có trọng tâm, trọng điểm.
            </p>
          </div>
          <SegmentedButtons
            options={['Tất cả', 'Cao', 'Trung bình', 'Thấp']}
            value={riskFilter}
            onChange={setRiskFilter}
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 text-xs font-semibold text-slate-600 border-b border-slate-200">
                <th className="py-3 px-4">Đơn vị / Địa bàn</th>
                <th className="py-3 px-4">Lĩnh vực trọng điểm</th>
                <th className="py-3 px-4 text-center">Điểm rủi ro</th>
                <th className="py-3 px-4 text-center">Mức độ</th>
                <th className="py-3 px-4">Cơ sở cảnh báo tự động</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filteredUnits.map((u) => (
                <tr key={u.id} className="hover:bg-slate-50/70">
                  <td className="py-3.5 px-4 font-medium text-slate-900">{u.unit}</td>
                  <td className="py-3.5 px-4 text-slate-600">{u.domain}</td>
                  <td className="py-3.5 px-4 text-center">
                    <span className="font-bold text-slate-900">{u.riskScore}</span>
                    <span className="text-xs text-slate-400">/100</span>
                  </td>
                  <td className="py-3.5 px-4 text-center">
                    <span
                      className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold border ${getBadgeStyle(
                        u.level
                      )}`}
                    >
                      {u.level}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-xs text-slate-600 max-w-md">{u.reason}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
