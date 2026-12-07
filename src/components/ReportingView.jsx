import React, { useState } from 'react';
import { FileSpreadsheet, Sparkles, CheckSquare, AlertTriangle, Printer, Stamp, Lock } from 'lucide-react';
import { unitReports } from '../data/mockData';
import { useApp } from '../context/AuthContext';
import { Button } from './ui/Button';

export default function ReportingView() {
  const { permissions, addLog, systemConfig } = useApp();
  const [generated, setGenerated] = useState(false);
  const [verified, setVerified] = useState(false);
  const [published, setPublished] = useState(false);

  const totalInspections = unitReports.reduce((acc, r) => acc + r.inspections, 0);
  const totalPetitions = unitReports.reduce((acc, r) => acc + r.petitionsHandled, 0);

  return (
    <div className="space-y-6">
      {/* Thanh công cụ tổng hợp */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="w-5 h-5 text-[#0F2942]" />
            <h3 className="text-base font-semibold text-slate-900">
              Trung tâm Tổng hợp Số liệu & Báo cáo Thông minh (Tuần 49 / 2026)
            </h3>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Tự động tổng hợp từ biểu mẫu trực tuyến của các phòng nghiệp vụ và thanh tra địa phương, kèm trợ lý AI có kiểm chứng nguồn.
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
            addLog('Tổng hợp dự thảo Báo cáo Tuần 49/2026');
          }}
          className="shrink-0"
        >
          <Sparkles className="w-4 h-4 text-amber-300" />
          Tổng hợp Báo cáo tự động (1-Click)
        </Button>
      </div>

      {/* Bảng báo cáo thành phần */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex items-center justify-between">
          <h4 className="text-sm font-semibold text-slate-900">
            Tiến độ nộp báo cáo định kỳ về Phòng 1
          </h4>
          <span className="text-xs text-slate-500">
            Đã nộp: <strong>3/4</strong> đơn vị
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 text-xs font-semibold text-slate-600 border-b border-slate-200">
                <th className="py-3 px-4">Đơn vị gửi</th>
                <th className="py-3 px-4">Thời gian nộp</th>
                <th className="py-3 px-4 text-center">Số cuộc TT</th>
                <th className="py-3 px-4 text-center">Đơn thư giải quyết</th>
                <th className="py-3 px-4 text-center">Trạng thái</th>
                <th className="py-3 px-4">Điểm nổi bật trích xuất</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {unitReports.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50/70">
                  <td className="py-3 px-4 font-medium text-slate-900">{r.unit}</td>
                  <td className="py-3 px-4 text-xs text-slate-600">{r.submittedAt}</td>
                  <td className="py-3 px-4 text-center font-semibold">{r.inspections}</td>
                  <td className="py-3 px-4 text-center font-semibold">{r.petitionsHandled}</td>
                  <td className="py-3 px-4 text-center">
                    <span
                      className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        r.status === 'Đã nộp'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {r.status}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-600 max-w-md">{r.highlight}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Bản thảo báo cáo tự động sinh ra */}
      {generated && (
        <div className="bg-white rounded-xl border-2 border-[#0F2942]/20 p-5 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-200 pb-3">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F2942] bg-blue-50 px-2.5 py-1 rounded-md">
                <Sparkles className="w-3.5 h-3.5" />
                Dự thảo Báo cáo Tổng hợp Tuần 49/2026 (AI hỗ trợ có kiểm soát)
              </span>
            </div>
            <Button
              variant="outlined"
              size="sm"
              hasLeadingIcon
              onClick={() => window.print()}
              className="self-start"
            >
              <Printer className="w-3.5 h-3.5" />
              In / Xuất bản thảo
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-sm">
            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
              <div className="text-xs text-slate-500">Tổng số cuộc thanh tra trong tuần</div>
              <div className="text-xl font-bold text-slate-900 mt-1">{totalInspections} cuộc</div>
              <div className="text-[11px] text-slate-500 mt-0.5">Nguồn: BC-01 → BC-04</div>
            </div>
            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
              <div className="text-xs text-slate-500">Tổng đơn thư đã xử lý</div>
              <div className="text-xl font-bold text-slate-900 mt-1">{totalPetitions} đơn</div>
              <div className="text-[11px] text-slate-500 mt-0.5">Nguồn: Phòng 2 & Thanh tra tỉnh M</div>
            </div>
            <div className="p-3 rounded-lg bg-amber-50 border border-amber-200">
              <div className="text-xs text-amber-800 font-medium flex items-center gap-1">
                <AlertTriangle className="w-3.5 h-3.5" />
                Cảnh báo bất thường cần lưu ý
              </div>
              <div className="text-xs text-amber-900 mt-1">
                Thanh tra Công an tỉnh M chưa chốt báo cáo chính thức và có 02 vụ việc tồn đọng.
              </div>
            </div>
          </div>

          <div className="p-4 rounded-lg bg-slate-50 text-sm text-slate-800 space-y-2 leading-relaxed">
            <p className="font-semibold">Tóm tắt nhận định tổng hợp (gợi ý trình Lãnh đạo):</p>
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

          {/* Nút kiểm chứng & Ký duyệt phát hành theo phân quyền */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-3 border-t border-slate-200">
            <p className="text-xs text-slate-500">
              * Tuân thủ Nghị quyết 32-NQ/TW: Kết quả tổng hợp tự động chỉ dùng hỗ trợ, phải được cán bộ kiểm chứng bằng tài liệu gốc trước khi Lãnh đạo phòng ký phát hành.
            </p>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <Button
                variant={verified ? 'success' : 'dark'}
                size="md"
                hasLeadingIcon
                onClick={() => {
                  const next = !verified;
                  setVerified(next);
                  if (!next) setPublished(false);
                  if (next) addLog('Xác nhận đã kiểm chứng số liệu gốc Báo cáo Tuần 49');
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
                  disabled={systemConfig.requireHumanVerification && !verified}
                  onClick={() => {
                    setPublished(true);
                    addLog('Ký duyệt phát hành chính thức Báo cáo Tuần 49/2026');
                  }}
                >
                  <Stamp className="w-4 h-4" />
                  {published ? 'Đã ký phát hành' : 'Ký duyệt phát hành'}
                </Button>
              ) : (
                <span className="inline-flex items-center gap-1 px-2.5 py-2 rounded-[4px] bg-slate-100 text-[11px] font-medium text-slate-500">
                  <Lock className="w-3.5 h-3.5" />
                  Ký phát hành: Lãnh đạo phòng
                </span>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
