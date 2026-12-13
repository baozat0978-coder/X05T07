import React, { useState, useMemo } from 'react';
import {
  CalendarDays,
  AlertCircle,
  Plus,
  CheckCircle,
  Search,
  Check,
  RotateCcw,
  KeyRound,
  FileSpreadsheet,
  Printer,
  Filter,
} from 'lucide-react';
import { useApp } from '../context/AuthContext';
import { Button } from './ui/Button';
import PkiSignModal from './ui/PkiSignModal';
import { exportToExcelCsv, exportOfficialPdf } from '../utils/exportUtils';

const existingOtherTeams = {
  'Cơ sở Đào tạo K': 'Đoàn Kiểm tra Điều lệnh (18/12 - 22/12/2026)',
  'Công an tỉnh M': 'Đoàn Kiểm toán tài chính nội bộ (12/12 - 20/12/2026)',
};

function extractYear(dateStr = '') {
  const match = dateStr.match(/\b(20\d{2})\b/);
  return match ? match[1] : '2026';
}

export default function PlanningView() {
  const { plans, setPlans, permissions, addLog, systemConfig, currentUser } = useApp();
  const [title, setTitle] = useState('');
  const [leadUnit, setLeadUnit] = useState('Phòng 2 / Thanh tra Bộ');
  const [targetUnit, setTargetUnit] = useState('Công an tỉnh M');
  const [startDate, setStartDate] = useState('15/12/2026');
  const [endDate, setEndDate] = useState('28/12/2026');

  // Bộ lọc đa tiêu chí thông minh
  const [search, setSearch] = useState('');
  const [yearFilter, setYearFilter] = useState('Tất cả');
  const [unitFilter, setUnitFilter] = useState('Tất cả');
  const [statusFilter, setStatusFilter] = useState('Tất cả');

  // Modal ký số PKI khi phê duyệt kế hoạch
  const [pendingSignPlan, setPendingSignPlan] = useState(null);

  const detectedOverlap = existingOtherTeams[targetUnit] || null;

  const uniqueUnits = useMemo(
    () => Array.from(new Set(plans.map((p) => p.targetUnit))),
    [plans]
  );

  const handleAddPlan = (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    const initialStatus = detectedOverlap
      ? 'Chờ điều phối (Trùng lịch)'
      : permissions.canApprovePlan || !systemConfig.requireLeaderApproval
      ? 'Đã phê duyệt'
      : 'Chờ Lãnh đạo duyệt';

    const newPlan = {
      id: `KH-2026-${String(plans.length + 1).padStart(2, '0')}`,
      title: title.trim(),
      leadUnit,
      targetUnit,
      startDate,
      endDate,
      status: initialStatus,
      overlapWith: detectedOverlap,
    };
    setPlans([newPlan, ...plans]);
    addLog(`Đề xuất kế hoạch ${newPlan.id} (${newPlan.targetUnit}) — ${initialStatus}`, currentUser, {
      category: 'planning',
      targetCode: newPlan.id,
      detail: detectedOverlap
        ? `Hệ thống cảnh báo trùng lịch với ${detectedOverlap}.`
        : `Đơn vị chủ trì: ${leadUnit} (${startDate} – ${endDate}).`,
    });
    setTitle('');
  };

  const applyPlanDecision = (id, status, signatureMeta = null) => {
    setPlans((prev) =>
      prev.map((p) =>
        p.id === id
          ? {
              ...p,
              status,
              pkiSignature: signatureMeta || p.pkiSignature,
            }
          : p
      )
    );
    addLog(
      `${status === 'Đã phê duyệt' ? 'Phê duyệt' : 'Yêu cầu chỉnh sửa'} kế hoạch ${id}${
        signatureMeta ? ' (Ký số PKI Token)' : ''
      }`,
      currentUser,
      {
        category: 'planning',
        targetCode: id,
        detail: signatureMeta
          ? `Chứng thư ${signatureMeta.serial} • Mã kiểm chứng ${signatureMeta.hash}.`
          : `Chuyển trạng thái sang "${status}".`,
        signedByPki: Boolean(signatureMeta),
        sigHash: signatureMeta?.hash || '',
      }
    );
  };

  const handleRequestApprove = (plan) => {
    if (systemConfig.requirePkiSign) {
      setPendingSignPlan(plan);
    } else {
      applyPlanDecision(plan.id, 'Đã phê duyệt');
    }
  };

  const filteredPlans = plans.filter((p) => {
    const q = search.trim().toLowerCase();
    const matchSearch =
      !q ||
      p.id.toLowerCase().includes(q) ||
      p.title.toLowerCase().includes(q) ||
      p.targetUnit.toLowerCase().includes(q) ||
      p.leadUnit.toLowerCase().includes(q);
    const matchYear = yearFilter === 'Tất cả' || extractYear(p.startDate) === yearFilter;
    const matchUnit = unitFilter === 'Tất cả' || p.targetUnit === unitFilter;
    const matchStatus =
      statusFilter === 'Tất cả' ||
      (statusFilter === 'Có trùng lịch' && Boolean(p.overlapWith)) ||
      (statusFilter === 'Đã phê duyệt' && p.status === 'Đã phê duyệt') ||
      (statusFilter === 'Chờ xử lý' && p.status !== 'Đã phê duyệt');
    return matchSearch && matchYear && matchUnit && matchStatus;
  });

  const handleExportExcel = () => {
    exportToExcelCsv({
      filename: 'ke-hoach-thanh-tra-x05.csv',
      headers: [
        'Mã kế hoạch',
        'Nội dung cuộc thanh tra',
        'Đơn vị chủ trì',
        'Đơn vị được thanh tra',
        'Từ ngày',
        'Đến ngày',
        'Trạng thái',
        'Cảnh báo trùng lịch',
        'Ký số PKI',
      ],
      rows: filteredPlans.map((p) => [
        p.id,
        p.title,
        p.leadUnit,
        p.targetUnit,
        p.startDate,
        p.endDate,
        p.status,
        p.overlapWith || 'Không trùng',
        p.pkiSignature ? `${p.pkiSignature.serial} (${p.pkiSignature.hash})` : 'Chưa ký số',
      ]),
    });
    addLog(`Xuất Excel danh sách Kế hoạch thanh tra (${filteredPlans.length} mục)`, currentUser, {
      category: 'planning',
      targetCode: 'KH-XLS',
      detail: `Bộ lọc: Năm=${yearFilter}, Đơn vị=${unitFilter}, Trạng thái=${statusFilter}.`,
    });
  };

  const handleExportPdf = () => {
    const latestSig = filteredPlans.find((p) => p.pkiSignature)?.pkiSignature || null;
    exportOfficialPdf({
      docCode: 'Số: 26/KH-X05-P1',
      title: 'KẾ HOẠCH ĐIỀU PHỐI THANH TRA TOÀN LỰC LƯỢNG',
      subtitle: `Danh sách trích xuất (${filteredPlans.length} cuộc thanh tra — Lọc năm: ${yearFilter})`,
      tableHeaders: [
        'Mã',
        'Nội dung cuộc thanh tra',
        'Đơn vị chủ trì',
        'Đối tượng thanh tra',
        'Thời gian',
        'Trạng thái / Trùng lịch',
      ],
      tableRows: filteredPlans.map((p) => [
        p.id,
        p.title,
        p.leadUnit,
        p.targetUnit,
        `${p.startDate} – ${p.endDate}`,
        p.overlapWith ? `${p.status} (Trùng: ${p.overlapWith})` : p.status,
      ]),
      signerName: currentUser?.fullName || 'Thượng tá Trần Minh Đức',
      signerTitle: currentUser?.title?.toUpperCase() || 'TRƯỞNG PHÒNG 1 (TỔNG HỢP)',
      pkiSignature: latestSig,
    });
    addLog('Xuất PDF Kế hoạch điều phối thanh tra chuẩn thể thức CAND', currentUser, {
      category: 'planning',
      targetCode: 'KH-PDF',
    });
  };

  return (
    <div className="space-y-8">
      {/* Form lập kế hoạch + kiểm tra chồng chéo */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
        <div className="flex items-center gap-2.5 mb-5">
          <CalendarDays className="w-5 h-5 text-[#0F2942]" />
          <h3 className="text-lg font-bold text-slate-900">
            Tham mưu Kế hoạch Thanh tra & Kiểm tra Chống chồng chéo
          </h3>
        </div>

        <form onSubmit={handleAddPlan} className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Nội dung cuộc thanh tra
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="VD: Thanh tra chuyên đề quản lý dữ liệu dân cư..."
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F2942]"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Đơn vị chủ trì
            </label>
            <select
              value={leadUnit}
              onChange={(e) => setLeadUnit(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white"
            >
              <option>Phòng 2 / Thanh tra Bộ</option>
              <option>Phòng 3 / Thanh tra Bộ</option>
              <option>Phòng 4 / Thanh tra Bộ</option>
              <option>Thanh tra Công an tỉnh</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Đơn vị được thanh tra
            </label>
            <select
              value={targetUnit}
              onChange={(e) => setTargetUnit(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white"
            >
              <option>Công an tỉnh M</option>
              <option>Cơ sở Đào tạo K</option>
              <option>Đơn vị Hậu cần – Kỹ thuật B</option>
              <option>Cục Nghiệp vụ C</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Từ ngày</label>
            <input
              type="text"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Đến ngày</label>
            <input
              type="text"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <div className="md:col-span-2 pt-1">
            <Button
              type="submit"
              variant="primary"
              size="md"
              hasLeadingIcon
              className="w-full sm:w-auto"
            >
              <Plus className="w-4 h-4" />
              Thêm vào Kế hoạch điều phối
            </Button>
          </div>
        </form>

        {/* Cảnh báo chống chồng chéo thời gian thực */}
        {detectedOverlap ? (
          <div className="mt-5 p-4 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-3 text-sm text-amber-950 leading-relaxed">
            <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold">Cảnh báo chồng chéo tự động:</span> Tại{' '}
              <strong>{targetUnit}</strong> đang có lịch của{' '}
              <strong>{detectedOverlap}</strong>. Phòng 1 cần điều chỉnh thời gian hoặc ghép đoàn kiểm tra liên ngành theo tinh thần NQ 32-NQ/TW.
            </div>
          </div>
        ) : (
          <div className="mt-5 p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center gap-2.5 text-sm text-emerald-900">
            <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0" />
            <span>
              Không phát hiện trùng lịch thanh tra, kiểm tra, kiểm toán tại{' '}
              <strong>{targetUnit}</strong> trong khoảng thời gian này.
            </span>
          </div>
        )}
      </div>

      {/* Bảng danh sách kế hoạch + Bộ lọc đa tiêu chí + Xuất báo cáo */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-6 border-b border-slate-200 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <h3 className="text-lg font-bold text-slate-900">
              Điều phối Kế hoạch Thanh tra toàn lực lượng ({filteredPlans.length})
            </h3>
            <div className="flex flex-wrap items-center gap-2.5">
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

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[220px] max-w-sm">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm mã, nội dung, đơn vị..."
                className="w-full pl-10 pr-3.5 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 text-sm">
              <Filter className="w-4 h-4 text-slate-400" />
              <select
                value={yearFilter}
                onChange={(e) => setYearFilter(e.target.value)}
                aria-label="Lọc theo năm"
                className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="Tất cả">Tất cả năm</option>
                <option value="2026">Năm 2026</option>
                <option value="2027">Năm 2027</option>
              </select>

              <select
                value={unitFilter}
                onChange={(e) => setUnitFilter(e.target.value)}
                aria-label="Lọc theo đơn vị"
                className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="Tất cả">Tất cả đơn vị</option>
                {uniqueUnits.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                aria-label="Lọc theo trạng thái"
                className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="Tất cả">Tất cả trạng thái</option>
                <option value="Có trùng lịch">Có cảnh báo trùng lịch</option>
                <option value="Đã phê duyệt">Đã phê duyệt</option>
                <option value="Chờ xử lý">Chờ duyệt / đang triển khai</option>
              </select>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 text-[0.8125rem] font-semibold text-slate-700 border-b border-slate-200">
                <th className="py-3.5 px-5">Mã</th>
                <th className="py-3.5 px-5">Nội dung cuộc thanh tra</th>
                <th className="py-3.5 px-5">Chủ trì / Đối tượng</th>
                <th className="py-3.5 px-5">Thời gian</th>
                <th className="py-3.5 px-5">Trạng thái & Cảnh báo</th>
                <th className="py-3.5 px-5 text-right">Phê duyệt (PKI / Lãnh đạo)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filteredPlans.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-sm text-slate-600">
                    Không tìm thấy kế hoạch nào khớp bộ lọc.
                  </td>
                </tr>
              ) : (
                filteredPlans.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/70">
                    <td className="py-4 px-5 font-mono text-[0.8125rem] tabular-nums font-semibold text-slate-700 whitespace-nowrap">
                      {p.id}
                    </td>
                    <td className="py-4 px-5 font-semibold text-slate-900 text-[0.9375rem] leading-snug max-w-sm">
                      {p.title}
                    </td>
                    <td className="py-4 px-5 text-sm space-y-0.5">
                      <div className="font-medium text-slate-900">{p.leadUnit}</div>
                      <div className="text-slate-600">→ {p.targetUnit}</div>
                    </td>
                    <td className="py-4 px-5 text-sm tabular-nums text-slate-700 whitespace-nowrap">
                      {p.startDate} – {p.endDate}
                    </td>
                    <td className="py-4 px-5">
                      <span
                        className={`inline-block px-3 py-1 rounded-full text-[0.8125rem] font-semibold ${
                          p.overlapWith || p.status.includes('Chờ') || p.status.includes('chỉnh sửa')
                            ? 'bg-amber-100 text-amber-900'
                            : 'bg-blue-50 text-blue-800'
                        }`}
                      >
                        {p.status}
                      </span>
                      {p.overlapWith && (
                        <div className="text-[0.8125rem] text-amber-800 mt-1.5 leading-snug">
                          Trùng: {p.overlapWith}
                        </div>
                      )}
                      {p.pkiSignature && (
                        <div className="mt-1.5 inline-flex items-center gap-1 px-2.5 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-800">
                          <KeyRound className="w-3.5 h-3.5 text-emerald-700" />
                          <span className="font-mono tabular-nums">PKI: {p.pkiSignature.hash}</span>
                        </div>
                      )}
                    </td>
                    <td className="py-4 px-5 text-right">
                      {permissions.canApprovePlan ? (
                        p.status !== 'Đã phê duyệt' ? (
                          <div className="inline-flex items-center gap-2">
                            <Button
                              variant="success"
                              size="sm"
                              hasLeadingIcon
                              onClick={() => handleRequestApprove(p)}
                            >
                              {systemConfig.requirePkiSign ? (
                                <KeyRound className="w-4 h-4" />
                              ) : (
                                <Check className="w-4 h-4" />
                              )}
                              {systemConfig.requirePkiSign ? 'Ký duyệt PKI' : 'Phê duyệt'}
                            </Button>
                            <Button
                              variant="warning-outlined"
                              size="sm"
                              hasLeadingIcon
                              onClick={() => applyPlanDecision(p.id, 'Yêu cầu chỉnh sửa')}
                            >
                              <RotateCcw className="w-4 h-4" />
                              Sửa
                            </Button>
                          </div>
                        ) : (
                          <span className="text-sm font-semibold text-emerald-700">Đã duyệt</span>
                        )
                      ) : (
                        <span className="text-[0.8125rem] text-slate-500">
                          {p.status === 'Đã phê duyệt' ? 'Đã duyệt' : 'Chờ Lãnh đạo duyệt'}
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal ký số PKI Token khi phê duyệt kế hoạch */}
      <PkiSignModal
        open={Boolean(pendingSignPlan)}
        title="Ký số PKI phê duyệt Kế hoạch Thanh tra"
        documentLabel={
          pendingSignPlan
            ? `${pendingSignPlan.id} — ${pendingSignPlan.title} (${pendingSignPlan.targetUnit})`
            : ''
        }
        signer={currentUser}
        onCancel={() => setPendingSignPlan(null)}
        onConfirm={(signatureMeta) => {
          if (pendingSignPlan) {
            applyPlanDecision(pendingSignPlan.id, 'Đã phê duyệt', signatureMeta);
          }
          setPendingSignPlan(null);
        }}
      />
    </div>
  );
}
