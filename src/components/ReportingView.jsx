import React, { useState } from 'react';
import {
  FileSpreadsheet,
  Sparkles,
  CheckSquare,
  AlertTriangle,
  Printer,
  Stamp,
  Lock,
  KeyRound,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { unitReports } from '../data/mockData';
import { useApp } from '../context/AuthContext';
import { Button, SegmentedButtons } from './ui/Button';
import PkiSignModal from './ui/PkiSignModal';
import { exportToExcelCsv, exportOfficialPdf } from '../utils/exportUtils';

export default function ReportingView() {
  const { permissions, addLog, systemConfig, currentUser } = useApp();
  const [generated, setGenerated] = useState(false);
  const [verified, setVerified] = useState(false);
  const [published, setPublished] = useState(false);
  const [reportSignature, setReportSignature] = useState(null);
  const [pkiModalOpen, setPkiModalOpen] = useState(false);

  const [statusFilter, setStatusFilter] = useState('Tất cả');
  const [search, setSearch] = useState('');

  const filteredReports = unitReports.filter((r) => {
    const matchStatus = statusFilter === 'Tất cả' || r.status === statusFilter;
    const q = search.trim().toLowerCase();
    const matchQuery =
      !q ||
      r.unit.toLowerCase().includes(q) ||
      r.highlight.toLowerCase().includes(q);
    return matchStatus && matchQuery;
  });

  const totalInspections = unitReports.reduce((acc, r) => acc + r.inspections, 0);
  const totalPetitions = unitReports.reduce((acc, r) => acc + r.petitionsHandled, 0);
  const submittedCount = unitReports.filter((r) => r.status === 'Đã nộp').length;

  const handlePublishConfirm = (signatureMeta = null) => {
    setPublished(true);
    setReportSignature(signatureMeta);
    addLog(
      `Ký duyệt phát hành chính thức Báo cáo Tuần 49/2026${
        signatureMeta ? ' (PKI Token VGCA)' : ''
      }`,
      currentUser,
      {
        category: 'reporting',
        targetCode: 'BC-T49/2026',
        detail: signatureMeta
          ? `Đã ký số bởi ${signatureMeta.signer} • Chứng thư ${signatureMeta.serial} • ${signatureMeta.hash}.`
          : 'Phát hành báo cáo sau khi kiểm chứng số liệu gốc.',
        signedByPki: Boolean(signatureMeta),
        sigHash: signatureMeta?.hash || '',
      }
    );
  };

  const handleExportExcel = () => {
    exportToExcelCsv({
      filename: 'tong-hop-bao-cao-tuan-49-2026.csv',
      headers: [
        'Mã BC',
        'Đơn vị gửi',
        'Kỳ báo cáo',
        'Thời gian nộp',
        'Số cuộc thanh tra',
        'Đơn thư giải quyết',
        'Tỷ lệ đúng hạn',
        'Trạng thái',
        'Điểm nổi bật',
      ],
      rows: filteredReports.map((r) => [
        r.id,
        r.unit,
        r.period,
        r.submittedAt,
        r.inspections,
        r.petitionsHandled,
        r.onTimeRate,
        r.status,
        r.highlight,
      ]),
    });
    addLog('Xuất Excel bảng tổng hợp số liệu Báo cáo Tuần 49/2026', currentUser, {
      category: 'reporting',
      targetCode: 'BC-T49-XLS',
      detail: `Trích xuất ${filteredReports.length} đơn vị (lọc: ${statusFilter}).`,
    });
  };

  const handleExportOfficialPdf = () => {
    exportOfficialPdf({
      docCode: 'Số: 49/BC-X05-P1',
      title: 'BÁO CÁO TỔNG HỢP CÔNG TÁC THANH TRA TUẦN 49/2026',
      subtitle: 'Kính gửi: Lãnh đạo Thanh tra Bộ Công an (X05)',
      summaryItems: [
        {
          label: 'Tổng số cuộc thanh tra',
          value: `${totalInspections} cuộc`,
          note: 'Tổng hợp từ BC-01 đến BC-04',
        },
        {
          label: 'Đơn thư đã giải quyết',
          value: `${totalPetitions} đơn`,
          note: 'Phòng 2 & Thanh tra địa phương',
        },
        {
          label: 'Tiến độ nộp báo cáo',
          value: `${submittedCount}/${unitReports.length} đơn vị`,
          note: 'Đôn đốc Thanh tra Công an tỉnh M',
        },
      ],
      paragraphs: [
        `1. Về công tác thanh tra: Trong tuần 49/2026, toàn lực lượng triển khai ${totalInspections} cuộc thanh tra theo kế hoạch; trọng tâm là thanh tra chuyên đề an toàn thông tin, bảo mật dữ liệu (Phòng 3) và quản lý tài sản công (Phòng 4).`,
        `2. Về tiếp công dân, giải quyết KNTC: Đã giải quyết ${totalPetitions} đơn thư; nổi lên nhóm kiến nghị liên quan đến quy trình xử phạt hành chính tại cơ sở (trích từ BC-01).`,
        '3. Đề xuất của Phòng 1: Đôn đốc Thanh tra Công an tỉnh M hoàn thành chốt báo cáo trước 16:00 và xử lý dứt điểm 02 kiến nghị quá hạn theo Nghị quyết 32-NQ/TW.',
      ],
      tableHeaders: [
        'Đơn vị gửi',
        'Thời gian nộp',
        'Số cuộc TT',
        'Đơn thư',
        'Trạng thái',
        'Nội dung nổi bật',
      ],
      tableRows: unitReports.map((r) => [
        r.unit,
        r.submittedAt,
        String(r.inspections),
        String(r.petitionsHandled),
        r.status,
        r.highlight,
      ]),
      signerName: reportSignature?.signer || currentUser?.fullName || 'Thượng tá Trần Minh Đức',
      signerTitle: 'TRƯỞNG PHÒNG 1 (TỔNG HỢP)',
      pkiSignature: reportSignature,
    });
    addLog('Xuất bản in PDF Báo cáo Tuần 49/2026 chuẩn thể thức CAND', currentUser, {
      category: 'reporting',
      targetCode: 'BC-T49-PDF',
      signedByPki: Boolean(reportSignature),
      sigHash: reportSignature?.hash || '',
    });
  };

  return (
    <div className="space-y-8">
      {/* Thanh công cụ tổng hợp */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <FileSpreadsheet className="w-5 h-5 text-[#0F2942]" />
            <h3 className="text-lg font-bold text-slate-900">
              Trung tâm Tổng hợp Số liệu & Báo cáo Thông minh (Tuần 49 / 2026)
            </h3>
          </div>
          <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
            Tự động tổng hợp từ biểu mẫu trực tuyến của các phòng nghiệp vụ và thanh tra địa phương, hỗ trợ xuất Excel / PDF chuẩn thể thức CAND.
          </p>
        </div>

        <Button
          variant="primary"
          size="lg"
          hasLeadingIcon
          onClick={() => {
            setGenerated(true);
            setVerified(false);
            setPublished(false);
            setReportSignature(null);
            addLog('Tổng hợp dự thảo Báo cáo Tuần 49/2026', currentUser, {
              category: 'reporting',
              targetCode: 'BC-T49/2026',
              detail: `Tổng hợp tự động từ ${unitReports.length} báo cáo thành phần.`,
            });
          }}
          className="shrink-0"
        >
          <Sparkles className="w-4 h-4 text-amber-300" />
          Tổng hợp Báo cáo tự động (1-Click)
        </Button>
      </div>

      {/* Bảng báo cáo thành phần + Bộ lọc + Xuất Excel */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-6 border-b border-slate-200 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h4 className="text-base sm:text-lg font-bold text-slate-900">
                Tiến độ nộp báo cáo định kỳ về Phòng 1
              </h4>
              <span className="text-sm tabular-nums text-slate-600 mt-0.5 inline-block">
                Đã nộp: <strong>{submittedCount}/{unitReports.length}</strong> đơn vị
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <Button variant="outlined" size="sm" hasLeadingIcon onClick={handleExportExcel}>
                <FileSpreadsheet className="w-4 h-4 text-emerald-700" />
                Xuất Excel
              </Button>
              <Button variant="outlined" size="sm" hasLeadingIcon onClick={handleExportOfficialPdf}>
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
                placeholder="Tìm đơn vị gửi, nội dung nổi bật..."
                className="w-full pl-10 pr-3.5 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <SegmentedButtons
              options={['Tất cả', 'Đã nộp', 'Chờ nộp']}
              value={statusFilter}
              onChange={setStatusFilter}
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 text-[0.8125rem] font-semibold text-slate-700 border-b border-slate-200">
                <th className="py-3.5 px-5">Đơn vị gửi</th>
                <th className="py-3.5 px-5">Thời gian nộp</th>
                <th className="py-3.5 px-5 text-center">Số cuộc TT</th>
                <th className="py-3.5 px-5 text-center">Đơn thư giải quyết</th>
                <th className="py-3.5 px-5 text-center">Trạng thái</th>
                <th className="py-3.5 px-5">Điểm nổi bật trích xuất</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filteredReports.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50/70">
                  <td className="py-4 px-5 font-semibold text-slate-900 text-[0.9375rem]">{r.unit}</td>
                  <td className="py-4 px-5 text-sm tabular-nums text-slate-700 whitespace-nowrap">{r.submittedAt}</td>
                  <td className="py-4 px-5 text-center font-bold tabular-nums text-slate-900">{r.inspections}</td>
                  <td className="py-4 px-5 text-center font-bold tabular-nums text-slate-900">{r.petitionsHandled}</td>
                  <td className="py-4 px-5 text-center">
                    <span
                      className={`inline-block px-3 py-1 rounded-full text-[0.8125rem] font-semibold ${
                        r.status === 'Đã nộp'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-amber-100 text-amber-900'
                      }`}
                    >
                      {r.status}
                    </span>
                  </td>
                  <td className="py-4 px-5 text-sm text-slate-700 leading-relaxed max-w-md">{r.highlight}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Bản thảo báo cáo tự động sinh ra */}
      {generated && (
        <div className="bg-white rounded-2xl border-2 border-[#0F2942]/20 p-6 shadow-sm space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-200 pb-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0F2942] bg-blue-50 px-3 py-1.5 rounded-lg">
                <Sparkles className="w-4 h-4" />
                Dự thảo Báo cáo Tổng hợp Tuần 49/2026 (AI hỗ trợ có kiểm soát)
              </span>
              {reportSignature && (
                <span className="inline-flex items-center gap-1.5 text-[0.8125rem] font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-lg">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  Đã ký số PKI ({reportSignature.hash})
                </span>
              )}
            </div>
            <Button
              variant="outlined"
              size="sm"
              hasLeadingIcon
              onClick={handleExportOfficialPdf}
              className="self-start"
            >
              <Printer className="w-4 h-4" />
              Xuất PDF chuẩn thể thức CAND
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
              <div className="text-[0.8125rem] font-medium text-slate-600">Tổng số cuộc thanh tra trong tuần</div>
              <div className="text-2xl sm:text-3xl font-bold tabular-nums text-slate-900 mt-1.5">{totalInspections} cuộc</div>
              <div className="text-[0.8125rem] text-slate-600 mt-1">Nguồn: BC-01 → BC-04</div>
            </div>
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
              <div className="text-[0.8125rem] font-medium text-slate-600">Tổng đơn thư đã xử lý</div>
              <div className="text-2xl sm:text-3xl font-bold tabular-nums text-slate-900 mt-1.5">{totalPetitions} đơn</div>
              <div className="text-[0.8125rem] text-slate-600 mt-1">Nguồn: Phòng 2 & Thanh tra tỉnh M</div>
            </div>
            <div className="md:col-span-2 p-4 rounded-xl bg-amber-50 border border-amber-200">
              <div className="text-sm text-amber-900 font-semibold flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4" />
                Cảnh báo bất thường cần lưu ý
              </div>
              <div className="text-sm text-amber-950 mt-1 leading-relaxed">
                Thanh tra Công an tỉnh M chưa chốt báo cáo chính thức và có 02 vụ việc tồn đọng.
              </div>
            </div>
          </div>

          <div className="p-5 rounded-xl bg-slate-50 text-[0.9375rem] text-slate-800 space-y-3 leading-7">
            <p className="font-bold text-slate-900">Tóm tắt nhận định tổng hợp (gợi ý trình Lãnh đạo):</p>
            <p>
              1. <strong>Về công tác thanh tra:</strong> Trong tuần 49, toàn lực lượng triển khai {totalInspections} cuộc thanh tra theo kế hoạch; trọng tâm là thanh tra chuyên đề an toàn thông tin, bảo mật dữ liệu (Phòng 3) và quản lý tài sản công (Phòng 4).
            </p>
            <p>
              2. <strong>Về tiếp công dân, giải quyết KNTC:</strong> Đã giải quyết {totalPetitions} đơn thư; nổi lên nhóm kiến nghị liên quan đến quy trình xử phạt hành chính tại cơ sở (trích từ <em>BC-01</em>).
            </p>
            <p>
              3. <strong>Đề xuất của Phòng 1:</strong> Đôn đốc Thanh tra Công an tỉnh M hoàn thành báo cáo trước 16:00 và xử lý dứt điểm 02 kiến nghị quá hạn.
            </p>
          </div>

          {reportSignature && (
            <div className="p-4 rounded-xl bg-red-50/60 border border-red-200 text-sm text-red-900 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="font-bold flex items-center gap-1.5">
                  <KeyRound className="w-4 h-4 text-red-700" />
                  XÁC THỰC CHỮ KÝ SỐ BAN CƠ YẾU CHÍNH PHỦ (VGCA)
                </div>
                <div>
                  Người ký: <strong>{reportSignature.signer}</strong> • Chứng thư:{' '}
                  <span className="font-mono">{reportSignature.serial}</span>
                </div>
              </div>
              <div className="text-[0.8125rem] font-mono tabular-nums text-red-800 sm:text-right">
                <div>{reportSignature.signedAt}</div>
                <div>{reportSignature.hash}</div>
              </div>
            </div>
          )}

          {/* Nút kiểm chứng & Ký duyệt phát hành theo phân quyền */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pt-4 border-t border-slate-200">
            <p className="text-[0.8125rem] text-slate-600 leading-relaxed">
              * Tuân thủ Nghị quyết 32-NQ/TW: Kết quả tổng hợp tự động chỉ dùng hỗ trợ, phải được cán bộ kiểm chứng bằng tài liệu gốc trước khi Lãnh đạo phòng ký số PKI phát hành.
            </p>
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <Button
                variant={verified ? 'success' : 'dark'}
                size="md"
                hasLeadingIcon
                onClick={() => {
                  const next = !verified;
                  setVerified(next);
                  if (!next) {
                    setPublished(false);
                    setReportSignature(null);
                  }
                  if (next) {
                    addLog('Xác nhận đã kiểm chứng số liệu gốc Báo cáo Tuần 49', currentUser, {
                      category: 'reporting',
                      targetCode: 'BC-T49/2026',
                      detail: 'Đã đối soát số liệu gốc từ 04 đơn vị báo cáo thành phần.',
                    });
                  }
                }}
              >
                <CheckSquare className="w-4 h-4" />
                {verified ? 'Đã kiểm chứng số liệu gốc' : 'Xác nhận đã kiểm chứng'}
              </Button>

              {permissions.canPublishReport ? (
                <Button
                  variant={published ? 'success' : 'primary'}
                  size="md"
                  hasLeadingIcon
                  disabled={published || (systemConfig.requireHumanVerification && !verified)}
                  onClick={() => {
                    if (systemConfig.requirePkiSign) {
                      setPkiModalOpen(true);
                    } else {
                      handlePublishConfirm(null);
                    }
                  }}
                >
                  {systemConfig.requirePkiSign && !published ? (
                    <KeyRound className="w-4 h-4 text-amber-300" />
                  ) : (
                    <Stamp className="w-4 h-4" />
                  )}
                  {published
                    ? 'Đã ký phát hành'
                    : systemConfig.requirePkiSign
                    ? 'Ký số PKI phát hành'
                    : 'Ký duyệt phát hành'}
                </Button>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-3 py-2 rounded-[4px] bg-slate-100 text-[0.8125rem] font-medium text-slate-600">
                  <Lock className="w-3.5 h-3.5" />
                  Ký phát hành: Lãnh đạo phòng
                </span>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal ký số PKI phát hành Báo cáo Tuần */}
      <PkiSignModal
        open={pkiModalOpen}
        title="Ký số PKI phát hành Báo cáo Tuần"
        documentLabel="Báo cáo Tổng hợp Công tác Thanh tra Tuần 49/2026 (Số: 49/BC-X05-P1)"
        signer={currentUser}
        onCancel={() => setPkiModalOpen(false)}
        onConfirm={(signatureMeta) => {
          setPkiModalOpen(false);
          handlePublishConfirm(signatureMeta);
        }}
      />
    </div>
  );
}
