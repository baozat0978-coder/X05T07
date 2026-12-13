import React, { useState, useMemo } from 'react';
import {
  Clock,
  BellRing,
  CheckCircle2,
  FileText,
  Lock,
  KeyRound,
  Search,
  Filter,
  FileSpreadsheet,
  Printer,
} from 'lucide-react';
import { useApp } from '../context/AuthContext';
import { Button, SegmentedButtons } from './ui/Button';
import PkiSignModal from './ui/PkiSignModal';
import { exportToExcelCsv, exportOfficialPdf } from '../utils/exportUtils';

export default function PostInspectionView() {
  const {
    conclusions: items,
    setConclusions: setItems,
    permissions,
    addLog,
    systemConfig,
    currentUser,
  } = useApp();

  const [statusFilter, setStatusFilter] = useState('Tất cả');
  const [unitFilter, setUnitFilter] = useState('Tất cả');
  const [search, setSearch] = useState('');
  const [notifiedId, setNotifiedId] = useState(null);
  const [pendingSignConclusion, setPendingSignConclusion] = useState(null);

  const uniqueUnits = useMemo(
    () => Array.from(new Set(items.map((i) => i.targetUnit))),
    [items]
  );

  const filtered = items.filter((item) => {
    const matchStatus = statusFilter === 'Tất cả' || item.status === statusFilter;
    const matchUnit = unitFilter === 'Tất cả' || item.targetUnit === unitFilter;
    const q = search.trim().toLowerCase();
    const matchSearch =
      !q ||
      item.id.toLowerCase().includes(q) ||
      item.docNo.toLowerCase().includes(q) ||
      item.recommendation.toLowerCase().includes(q) ||
      item.targetUnit.toLowerCase().includes(q);
    return matchStatus && matchUnit && matchSearch;
  });

  const applyMarkDone = (id, signatureMeta = null) => {
    if (!permissions.canCompleteConclusion) return;
    const target = items.find((i) => i.id === id);
    setItems((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...item,
              status: 'Đã hoàn thành',
              progress: 100,
              daysLeft: 0,
              pkiSignature: signatureMeta || item.pkiSignature,
            }
          : item
      )
    );
    addLog(
      `Xác nhận hoàn thành 100% kết luận ${id} (${target?.targetUnit})${
        signatureMeta ? ' — Ký số PKI' : ''
      }`,
      currentUser,
      {
        category: 'conclusion',
        targetCode: id,
        detail: signatureMeta
          ? `Ký số chốt hồ sơ hậu thanh tra • Chứng thư ${signatureMeta.serial} (${signatureMeta.hash}).`
          : `Đóng kiến nghị hậu thanh tra tại ${target?.targetUnit}.`,
        signedByPki: Boolean(signatureMeta),
        sigHash: signatureMeta?.hash || '',
      }
    );
  };

  const handleRequestComplete = (item) => {
    if (!permissions.canCompleteConclusion) return;
    if (systemConfig.requirePkiSign) {
      setPendingSignConclusion(item);
    } else {
      applyMarkDone(item.id, null);
    }
  };

  const handleSendReminder = (id) => {
    if (!permissions.canSendReminder) return;
    const target = items.find((i) => i.id === id);
    setNotifiedId(id);
    addLog(`Gửi văn bản đôn đốc ${id} tới ${target?.targetUnit}`, currentUser, {
      category: 'conclusion',
      targetCode: id,
      detail: `Đôn đốc thực hiện kiến nghị (Hạn chót: ${target?.deadline}, tiến độ hiện tại: ${target?.progress}%).`,
    });
    setTimeout(() => setNotifiedId(null), 2500);
  };

  const handleExportExcel = () => {
    exportToExcelCsv({
      filename: 'theo-doi-don-doc-ket-luan-thanh-tra-x05.csv',
      headers: [
        'Mã KL',
        'Số hiệu kết luận',
        'Nội dung kiến nghị',
        'Đơn vị thực hiện',
        'Hạn chót',
        'Trạng thái',
        'Tiến độ (%)',
        'Minh chứng',
        'Chữ ký số PKI',
      ],
      rows: filtered.map((item) => [
        item.id,
        item.docNo,
        item.recommendation,
        item.targetUnit,
        item.deadline,
        item.status,
        `${item.progress}%`,
        item.evidence,
        item.pkiSignature ? `${item.pkiSignature.serial} (${item.pkiSignature.hash})` : '—',
      ]),
    });
    addLog(`Xuất Excel bảng theo dõi kết luận thanh tra (${filtered.length} mục)`, currentUser, {
      category: 'conclusion',
      targetCode: 'KL-XLS',
      detail: `Lọc trạng thái="${statusFilter}", đơn vị="${unitFilter}".`,
    });
  };

  const handleExportPdf = () => {
    const latestSig = filtered.find((i) => i.pkiSignature)?.pkiSignature || null;
    exportOfficialPdf({
      docCode: 'Số: 105/TB-X05-P1',
      title: 'BẢNG THEO DÕI, ĐÔN ĐỐC THỰC HIỆN KẾT LUẬN THANH TRA',
      subtitle: `Phạm vi trích xuất: ${filtered.length} kiến nghị (Trạng thái: ${statusFilter})`,
      tableHeaders: [
        'Số hiệu',
        'Đơn vị thực hiện',
        'Nội dung kiến nghị',
        'Hạn chót',
        'Tiến độ',
        'Trạng thái',
      ],
      tableRows: filtered.map((item) => [
        item.id,
        item.targetUnit,
        item.recommendation,
        item.deadline,
        `${item.progress}%`,
        item.status,
      ]),
      signerName: currentUser?.fullName || 'Thượng tá Trần Minh Đức',
      signerTitle: currentUser?.title?.toUpperCase() || 'TRƯỞNG PHÒNG 1 (TỔNG HỢP)',
      pkiSignature: latestSig,
    });
    addLog('Xuất PDF Bảng theo dõi, đôn đốc kết luận chuẩn thể thức CAND', currentUser, {
      category: 'conclusion',
      targetCode: 'KL-PDF',
    });
  };

  const getStatusBadge = (status) => {
    if (status === 'Quá hạn') return 'bg-red-100 text-red-800 border-red-200';
    if (status === 'Sắp đến hạn') return 'bg-amber-100 text-amber-800 border-amber-200';
    return 'bg-emerald-100 text-emerald-800 border-emerald-200';
  };

  return (
    <div className="space-y-8">
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-5">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <Clock className="w-5 h-5 text-[#0F2942]" />
              <h3 className="text-lg font-bold text-slate-900">
                Theo dõi & Đôn đốc Thực hiện Kết luận Thanh tra (Hậu thanh tra)
              </h3>
            </div>
            <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
              Số hóa từng kiến nghị kèm chủ thể, thời hạn và minh chứng — hỗ trợ ký số PKI chốt hoàn thành và xuất báo cáo chuẩn CAND.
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

        {/* Bộ lọc đa tiêu chí */}
        <div className="flex flex-wrap items-center gap-3 pt-3 border-t border-slate-100">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm số hiệu, nội dung kiến nghị..."
              className="w-full pl-10 pr-3.5 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <SegmentedButtons
            options={['Tất cả', 'Quá hạn', 'Sắp đến hạn', 'Đã hoàn thành']}
            value={statusFilter}
            onChange={setStatusFilter}
          />

          <div className="inline-flex items-center gap-2 text-sm">
            <Filter className="w-4 h-4 text-slate-400" />
            <select
              value={unitFilter}
              onChange={(e) => setUnitFilter(e.target.value)}
              aria-label="Lọc theo đơn vị thực hiện"
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              <option value="Tất cả">Tất cả đơn vị</option>
              {uniqueUnits.map((u) => (
                <option key={u} value={u}>
                  {u}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="space-y-4">
        {filtered.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-600">
            Không có kiến nghị hậu thanh tra nào khớp bộ lọc hiện tại.
          </div>
        ) : (
          filtered.map((item) => (
            <div
              key={item.id}
              className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs hover:shadow-sm transition flex flex-col lg:flex-row lg:items-center justify-between gap-5"
            >
              <div className="space-y-2.5 flex-1">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="font-mono text-[0.8125rem] tabular-nums font-bold text-slate-700">
                    {item.docNo}
                  </span>
                  <span
                    className={`px-3 py-0.5 rounded-full text-[0.8125rem] tabular-nums font-semibold border ${getStatusBadge(
                      item.status
                    )}`}
                  >
                    {item.status}
                    {item.daysLeft < 0 && ` (${Math.abs(item.daysLeft)} ngày)`}
                    {item.daysLeft > 0 && ` (còn ${item.daysLeft} ngày)`}
                  </span>
                  <span className="text-[0.8125rem] tabular-nums text-slate-600">
                    • Hạn chót: <strong>{item.deadline}</strong>
                  </span>
                  {item.pkiSignature && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800">
                      <KeyRound className="w-3.5 h-3.5 text-emerald-700" />
                      Đã ký số PKI (<span className="font-mono">{item.pkiSignature.hash}</span>)
                    </span>
                  )}
                </div>

                <h4 className="text-base font-semibold text-slate-900 leading-snug">
                  {item.recommendation}
                </h4>

                <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-sm text-slate-700">
                  <span>
                    Đơn vị thực hiện: <strong className="text-slate-900">{item.targetUnit}</strong>
                  </span>
                  <span className="flex items-center gap-1.5">
                    <FileText className="w-4 h-4 text-slate-400" />
                    Minh chứng: {item.evidence}
                  </span>
                </div>

                {/* Thanh tiến độ */}
                <div className="pt-1.5 max-w-lg">
                  <div className="flex justify-between text-[0.8125rem] text-slate-600 mb-1.5">
                    <span>Tiến độ khắc phục</span>
                    <span className="font-semibold tabular-nums text-slate-800">{item.progress}%</span>
                  </div>
                  <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        item.progress === 100
                          ? 'bg-emerald-500'
                          : item.status === 'Quá hạn'
                          ? 'bg-red-500'
                          : 'bg-amber-500'
                      }`}
                      style={{ width: `${item.progress}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* Nút hành động theo phân quyền */}
              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                {item.status !== 'Đã hoàn thành' && (
                  <>
                    {permissions.canSendReminder && (
                      <Button
                        variant="warning-outlined"
                        size="sm"
                        hasLeadingIcon
                        onClick={() => handleSendReminder(item.id)}
                      >
                        <BellRing className="w-4 h-4" />
                        {notifiedId === item.id ? 'Đã gửi văn bản đôn đốc!' : 'Gửi đôn đốc'}
                      </Button>
                    )}
                    {permissions.canCompleteConclusion ? (
                      <Button
                        variant="success"
                        size="sm"
                        hasLeadingIcon
                        onClick={() => handleRequestComplete(item)}
                      >
                        {systemConfig.requirePkiSign ? (
                          <KeyRound className="w-4 h-4" />
                        ) : (
                          <CheckCircle2 className="w-4 h-4" />
                        )}
                        {systemConfig.requirePkiSign
                          ? 'Ký PKI xác nhận hoàn thành'
                          : 'Xác nhận hoàn thành'}
                      </Button>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-3 py-2 rounded-[4px] bg-slate-100 text-[0.8125rem] font-medium text-slate-600">
                        <Lock className="w-3.5 h-3.5" />
                        Chốt hoàn thành: Lãnh đạo phòng
                      </span>
                    )}
                  </>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Modal ký số PKI chốt hoàn thành kết luận */}
      <PkiSignModal
        open={Boolean(pendingSignConclusion)}
        title="Ký số PKI xác nhận hoàn thành Kết luận"
        documentLabel={
          pendingSignConclusion
            ? `${pendingSignConclusion.docNo} — ${pendingSignConclusion.targetUnit}`
            : ''
        }
        signer={currentUser}
        onCancel={() => setPendingSignConclusion(null)}
        onConfirm={(signatureMeta) => {
          if (pendingSignConclusion) {
            applyMarkDone(pendingSignConclusion.id, signatureMeta);
          }
          setPendingSignConclusion(null);
        }}
      />
    </div>
  );
}
