import React, { useState } from 'react';
import { CalendarDays, AlertCircle, Plus, CheckCircle, Search, Check, RotateCcw } from 'lucide-react';
import { useApp } from '../context/AuthContext';
import { Button } from './ui/Button';

const existingOtherTeams = {
  'Cơ sở Đào tạo K': 'Đoàn Kiểm tra Điều lệnh (18/12 - 22/12/2026)',
  'Công an tỉnh M': 'Đoàn Kiểm toán tài chính nội bộ (12/12 - 20/12/2026)',
};

export default function PlanningView() {
  const { plans, setPlans, permissions, addLog, systemConfig } = useApp();
  const [title, setTitle] = useState('');
  const [leadUnit, setLeadUnit] = useState('Phòng 2 / Thanh tra Bộ');
  const [targetUnit, setTargetUnit] = useState('Công an tỉnh M');
  const [startDate, setStartDate] = useState('15/12/2026');
  const [endDate, setEndDate] = useState('28/12/2026');
  const [search, setSearch] = useState('');

  const detectedOverlap = existingOtherTeams[targetUnit] || null;

  const handleAddPlan = (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    const initialStatus = detectedOverlap
      ? 'Chờ điều phối (Trùng lịch)'
      : permissions.canApprovePlan || !systemConfig.requireLeaderApproval
      ? 'Đã phê duyệt'
      : 'Chờ Lãnh đạo duyệt';

    const newPlan = {
      id: `KH-2026-0${plans.length + 1}`,
      title: title.trim(),
      leadUnit,
      targetUnit,
      startDate,
      endDate,
      status: initialStatus,
      overlapWith: detectedOverlap,
    };
    setPlans([newPlan, ...plans]);
    addLog(`Đề xuất kế hoạch ${newPlan.id} (${newPlan.targetUnit}) — ${initialStatus}`);
    setTitle('');
  };

  const handlePlanDecision = (id, status) => {
    setPlans((prev) => prev.map((p) => (p.id === id ? { ...p, status } : p)));
    addLog(`${status === 'Đã phê duyệt' ? 'Phê duyệt' : 'Yêu cầu chỉnh sửa'} kế hoạch ${id}`);
  };

  const filteredPlans = plans.filter(
    (p) =>
      p.title.toLowerCase().includes(search.toLowerCase()) ||
      p.targetUnit.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Form lập kế hoạch + kiểm tra chồng chéo */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
        <div className="flex items-center gap-2 mb-4">
          <CalendarDays className="w-5 h-5 text-[#0F2942]" />
          <h3 className="text-base font-semibold text-slate-900">
            Tham mưu Kế hoạch Thanh tra & Kiểm tra Chống chồng chéo
          </h3>
        </div>

        <form onSubmit={handleAddPlan} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="lg:col-span-2">
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Nội dung cuộc thanh tra
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="VD: Thanh tra chuyên đề quản lý dữ liệu dân cư..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F2942]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Đơn vị chủ trì
            </label>
            <select
              value={leadUnit}
              onChange={(e) => setLeadUnit(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              <option>Phòng 2 / Thanh tra Bộ</option>
              <option>Phòng 3 / Thanh tra Bộ</option>
              <option>Phòng 4 / Thanh tra Bộ</option>
              <option>Thanh tra Công an tỉnh</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Đơn vị được thanh tra
            </label>
            <select
              value={targetUnit}
              onChange={(e) => setTargetUnit(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              <option>Công an tỉnh M</option>
              <option>Cơ sở Đào tạo K</option>
              <option>Đơn vị Hậu cần – Kỹ thuật B</option>
              <option>Cục Nghiệp vụ C</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Từ ngày</label>
            <input
              type="text"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Đến ngày</label>
            <input
              type="text"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <div className="lg:col-span-2 flex items-end">
            <Button
              type="submit"
              variant="primary"
              size="md"
              hasLeadingIcon
              className="w-full md:w-auto"
            >
              <Plus className="w-4 h-4" />
              Thêm vào Kế hoạch điều phối
            </Button>
          </div>
        </form>

        {/* Cảnh báo chống chồng chéo thời gian thực */}
        {detectedOverlap ? (
          <div className="mt-4 p-3 rounded-lg bg-amber-50 border border-amber-200 flex items-start gap-2.5 text-xs text-amber-900">
            <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold">Cảnh báo chồng chéo tự động:</span> Tại{' '}
              <strong>{targetUnit}</strong> đang có lịch của{' '}
              <strong>{detectedOverlap}</strong>. Phòng 1 cần điều chỉnh thời gian hoặc ghép đoàn kiểm tra liên ngành theo tinh thần NQ 32-NQ/TW.
            </div>
          </div>
        ) : (
          <div className="mt-4 p-3 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center gap-2 text-xs text-emerald-800">
            <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>
              Không phát hiện trùng lịch thanh tra, kiểm tra, kiểm toán tại{' '}
              <strong>{targetUnit}</strong> trong khoảng thời gian này.
            </span>
          </div>
        )}
      </div>

      {/* Bảng danh sách kế hoạch */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <h3 className="text-base font-semibold text-slate-900">
            Điều phối Kế hoạch Thanh tra toàn lực lượng ({filteredPlans.length})
          </h3>
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm tên cuộc, đơn vị..."
              className="w-full pl-9 pr-3 py-1.5 text-sm border border-slate-300 rounded-lg"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 text-xs font-semibold text-slate-600 border-b border-slate-200">
                <th className="py-3 px-4">Mã</th>
                <th className="py-3 px-4">Nội dung cuộc thanh tra</th>
                <th className="py-3 px-4">Chủ trì / Đối tượng</th>
                <th className="py-3 px-4">Thời gian</th>
                <th className="py-3 px-4">Trạng thái & Cảnh báo</th>
                <th className="py-3 px-4 text-right">Phê duyệt (Lãnh đạo)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filteredPlans.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50/70">
                  <td className="py-3.5 px-4 font-mono text-xs font-semibold text-slate-600">
                    {p.id}
                  </td>
                  <td className="py-3.5 px-4 font-medium text-slate-900 max-w-sm">
                    {p.title}
                  </td>
                  <td className="py-3.5 px-4 text-xs">
                    <div className="font-medium text-slate-800">{p.leadUnit}</div>
                    <div className="text-slate-500">→ {p.targetUnit}</div>
                  </td>
                  <td className="py-3.5 px-4 text-xs text-slate-600">
                    {p.startDate} – {p.endDate}
                  </td>
                  <td className="py-3.5 px-4">
                    <span
                      className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        p.overlapWith || p.status.includes('Chờ') || p.status.includes('chỉnh sửa')
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-blue-50 text-blue-800'
                      }`}
                    >
                      {p.status}
                    </span>
                    {p.overlapWith && (
                      <div className="text-[11px] text-amber-700 mt-1">
                        Trùng: {p.overlapWith}
                      </div>
                    )}
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    {permissions.canApprovePlan ? (
                      p.status !== 'Đã phê duyệt' ? (
                        <div className="inline-flex items-center gap-1.5">
                          <Button
                            variant="success"
                            size="sm"
                            hasLeadingIcon
                            onClick={() => handlePlanDecision(p.id, 'Đã phê duyệt')}
                          >
                            <Check className="w-3.5 h-3.5" />
                            Phê duyệt
                          </Button>
                          <Button
                            variant="warning-outlined"
                            size="sm"
                            hasLeadingIcon
                            onClick={() => handlePlanDecision(p.id, 'Yêu cầu chỉnh sửa')}
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            Sửa
                          </Button>
                        </div>
                      ) : (
                        <span className="text-xs font-medium text-emerald-700">Đã duyệt</span>
                      )
                    ) : (
                      <span className="text-[11px] text-slate-400">
                        {p.status === 'Đã phê duyệt' ? 'Đã duyệt' : 'Chờ Lãnh đạo duyệt'}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
