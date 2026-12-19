import React, { useState, useRef } from 'react';
import {
  FileSpreadsheet,
  FileText,
  CheckSquare,
  AlertTriangle,
  Printer,
  Stamp,
  Lock,
  ArrowRight,
  Download,
  X,
  ChevronRight,
  CalendarClock,
  UserCheck,
  ShieldCheck,
  CheckCircle2,
} from 'lucide-react';
import { unitReports } from '../data/mockData';
import { useApp } from '../context/AuthContext';
import { useToast } from '../hooks/useToast';
import { triggerBlobDownload } from '../utils/format';
import { useExecutiveEntrance } from '../utils/motion';
import {
  buildUnitReportBody,
  buildOfficialHeaderHtml,
  buildOfficialFooterHtml,
  wrapWordDocument,
  buildUnitCsv,
} from '../utils/reportExport';
import { Button, IconButton } from './ui/Button';
import { OverlayPortal } from './ui/OverlayPortal';

export default function ReportingView() {
  const { permissions, addLog, systemConfig, signWeeklyReport } = useApp();
  const [generated, setGenerated] = useState(false);
  const [verified, setVerified] = useState(false);
  const pageRef = useRef(null);
  useExecutiveEntrance(pageRef, []);
  const [published, setPublished] = useState(false);
  const [signatureSeal, setSignatureSeal] = useState(null);
  const [selectedReport, setSelectedReport] = useState(null);
  const [toastMsg, showToast] = useToast(3000);

  const totalInspections = unitReports.reduce((acc, r) => acc + r.inspections, 0);
  const totalPetitions = unitReports.reduce((acc, r) => acc + r.petitionsHandled, 0);
  const submittedCount = unitReports.filter((r) => r.status === 'Đã nộp').length;

  const handleExportUnitDoc = (report) => {
    const fileName = `BaoCao_${report.id}_Tuan49.doc`;
    const body =
      buildOfficialHeaderHtml({
        docNumber: `Số: ${report.id}/BC-X05-P1`,
        title: `BÁO CÁO TÌNH HÌNH CÔNG TÁC — ${report.period}`,
        subtitle: report.unit,
      }) +
      buildUnitReportBody(report) +
      buildOfficialFooterHtml({});
    const docHtml = wrapWordDocument(`Báo cáo ${report.unit}`, body);
    triggerBlobDownload(docHtml, fileName, 'application/msword;charset=utf-8');
    addLog(`Xuất báo cáo Word (${fileName}) cho ${report.unit}`);
    showToast(`Đã xuất "${fileName}".`);
  };

  const handleExportUnitCsv = (report) => {
    const fileName = `DauViec_${report.id}_Tuan49.csv`;
    triggerBlobDownload(buildUnitCsv(report), fileName, 'text/csv;charset=utf-8');
    addLog(`Xuất bảng công việc CSV (${fileName}) cho ${report.unit}`);
    showToast(`Đã xuất "${fileName}".`);
  };

  const handleExportConsolidatedDoc = () => {
    const summaryBody = `
      ${buildOfficialHeaderHtml({
        docNumber: 'Số: 49/BC-X05-P1',
        title: 'BÁO CÁO TỔNG HỢP CÔNG TÁC TUẦN 49 / 2026',
        subtitle: 'Phân hệ tổng hợp điều hành — Phòng 1 (Thanh tra Bộ)',
      })}
      <section style="margin-bottom:18px;">
        <p><strong>Tổng số cuộc thanh tra:</strong> ${totalInspections} &nbsp;|&nbsp; <strong>Đơn thư đã xử lý:</strong> ${totalPetitions}</p>
        <p><strong>1. Thanh tra chuyên đề:</strong> Triển khai ${totalInspections} cuộc; trọng tâm an toàn thông tin (Phòng 3) và tài sản công (Phòng 4).</p>
        <p><strong>2. Tiếp dân &amp; KNTC:</strong> Giải quyết ${totalPetitions} đơn thư; nổi lên nhóm kiến nghị về quy trình xử phạt hành chính (BC-01).</p>
        <p><strong>3. Kiến nghị điều hành:</strong> Đôn đốc Công an tỉnh M nộp báo cáo trước 16:00 và xử lý dứt điểm kiến nghị quá hạn.</p>
      </section>
      <hr/>
      ${unitReports.map((r) => buildUnitReportBody(r)).join('<hr/>')}
      ${buildOfficialFooterHtml({})}`;
    const combinedHtml = wrapWordDocument('Dự thảo Báo cáo Tuần 49/2026', summaryBody);
    const fileName = 'DuThao_BaoCao_Tuan49_2026.doc';
    triggerBlobDownload(combinedHtml, fileName, 'application/msword;charset=utf-8');
    addLog('Xuất tệp Dự thảo Báo cáo Tuần 49/2026');
    showToast(`Đã xuất "${fileName}".`);
  };

  return (
    <div ref={pageRef} className="space-y-6">
      <div data-gsap="reveal" className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-brand-ink">
            <span className="w-4 h-[1.5px] bg-brand" aria-hidden="true" />
            Tổng hợp định kỳ
          </div>
          <h1 className="text-2xl sm:text-[28px] font-bold text-ink tracking-tight leading-tight">
            Tổng hợp Báo cáo Tuần 49
          </h1>
          <p className="text-[13px] text-ink-muted tabular-nums">
            Đã nộp {submittedCount}/{unitReports.length} đơn vị
          </p>
        </div>

        <Button
          variant="primary"
          size="md"
          hasLeadingIcon
          onClick={() => {
            setGenerated(true);
            setVerified(false);
            setPublished(false);
            addLog('Tổng hợp dự thảo Báo cáo Tuần 49/2026');
          }}
        >
          <FileSpreadsheet className="w-4 h-4 text-emerald-100" />
          {generated ? 'Tổng hợp lại báo cáo' : 'Tổng hợp báo cáo'}
          <ArrowRight className="w-3.5 h-3.5 opacity-80" />
        </Button>
      </div>

      {toastMsg && (
        <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-success-soft border border-success-border text-success-ink text-xs font-medium">
          <CheckCircle2 className="w-3.5 h-3.5 text-success-ink shrink-0" />
          {toastMsg}
        </div>
      )}

      {/* Tiến độ nộp báo cáo — Click vào từng thẻ để mở báo cáo chi tiết + xuất */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {unitReports.map((r) => {
          const isDone = r.status === 'Đã nộp';
          const ongoingCount = r.ongoingTasks?.length || 0;
          return (
            <div
              key={r.id}
              role="button"
              tabIndex={0}
              onClick={() => setSelectedReport(r)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setSelectedReport(r);
                }
              }}
              className="group card-elevated card-elevated-hover rounded-2xl p-4 sm:p-5 space-y-3 flex flex-col justify-between min-w-0 cursor-pointer text-left hover:border-[#0E6E35]/45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E6E35]/35"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-sm font-bold text-ink break-words group-hover:text-brand-ink transition-colors">
                    {r.unit}
                  </div>
                  <div className="font-mono text-[11px] text-ink-muted mt-0.5">
                    {r.submittedAt}
                  </div>
                </div>
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border shrink-0 ${
                    isDone
                      ? 'bg-success-soft text-success-ink border-success-border'
                      : 'bg-warning-soft text-warning-ink border-warning-border'
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      isDone ? 'bg-success-dot' : 'bg-warning-dot'
                    }`}
                  />
                  {r.status}
                </span>
              </div>

              <p className="text-xs text-ink-secondary leading-relaxed">{r.highlight}</p>

              <div className="pt-3 border-t border-line-subtle space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 text-xs">
                  <div>
                    <span className="text-ink-muted">Cuộc TT: </span>
                    <strong className="font-mono text-ink tabular-nums">{r.inspections}</strong>
                  </div>
                  <div>
                    <span className="text-ink-muted">Đơn thư: </span>
                    <strong className="font-mono text-ink tabular-nums">{r.petitionsHandled}</strong>
                  </div>
                  <div>
                    <span className="text-ink-muted">Đúng hạn: </span>
                    <strong className="font-mono text-ink tabular-nums">{r.onTimeRate}</strong>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 text-[11.5px] font-semibold text-brand-ink">
                  <span>{ongoingCount} đầu công việc đang tiến hành</span>
                  <span className="inline-flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
                    Xem báo cáo &amp; xuất
                    <ChevronRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Bản thảo văn bản báo cáo tổng hợp */}
      {generated && (
        <div className="card-elevated rounded-2xl overflow-hidden animate-enter">
          <div className="emerald-gradient-surface text-white px-4 py-3.5 sm:px-6 sm:py-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <FileText className="w-4 h-4 text-emerald-100" />
              <span className="text-sm font-bold">Dự thảo Báo cáo Tuần 49 / 2026</span>
            </div>
            <div className="flex flex-wrap items-center gap-2 no-print">
              <Button
                variant="banner-outlined"
                size="sm"
                hasLeadingIcon
                onClick={handleExportConsolidatedDoc}
              >
                <Download className="w-3.5 h-3.5" />
                Xuất báo cáo
              </Button>
              <Button
                variant="banner-outlined"
                size="sm"
                hasLeadingIcon
                onClick={() => window.print()}
              >
                <Printer className="w-3.5 h-3.5" />
                In bản thảo
              </Button>
            </div>
          </div>

          <div className="p-4 sm:p-6 space-y-5 sm:space-y-6">
            {/* 3 Con số nổi bật */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 rounded-xl bg-brand-soft border border-brand-border">
                <div className="text-xs text-success-ink font-medium">Cuộc thanh tra</div>
                <div className="text-3xl font-extrabold text-success-ink mt-1 tabular-nums">
                  {totalInspections}
                </div>
              </div>
              <div className="p-4 rounded-xl bg-brand-soft border border-success-border">
                <div className="text-xs text-success-ink font-medium">Đơn thư đã xử lý</div>
                <div className="text-3xl font-extrabold text-success-ink mt-1 tabular-nums">
                  {totalPetitions}
                </div>
              </div>
              <div className="p-4 rounded-xl bg-warning-soft border border-warning-border">
                <div className="text-xs text-warning-ink font-semibold flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 text-warning-ink" />
                  Lưu ý trọng tâm
                </div>
                <div className="text-xs text-warning-ink mt-1.5 font-medium">
                  Công an tỉnh M chưa chốt báo cáo (02 vụ việc tồn).
                </div>
              </div>
            </div>

            {/* Nội dung ngắn gọn, sắc nét */}
            <div className="space-y-3 text-[13px] text-ink leading-relaxed max-w-4xl">
              <p>
                <strong>1. Thanh tra chuyên đề:</strong> Triển khai {totalInspections} cuộc; trọng tâm an toàn thông tin (Phòng 3) và tài sản công (Phòng 4).
              </p>
              <p>
                <strong>2. Tiếp dân &amp; KNTC:</strong> Giải quyết {totalPetitions} đơn thư; nổi lên nhóm kiến nghị về quy trình xử phạt hành chính (<em>BC-01</em>).
              </p>
              <p>
                <strong>3. Kiến nghị điều hành:</strong> Đôn đốc Công an tỉnh M nộp báo cáo trước 16:00 và xử lý dứt điểm 02 kiến nghị quá hạn.
              </p>
            </div>

            {/* Xác nhận & Ký phát hành */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-line-subtle no-print">
              <span className="text-xs text-ink-muted">
                Yêu cầu kiểm chứng số liệu gốc trước khi Lãnh đạo ký phát hành.
              </span>
              <div className="flex flex-wrap items-center gap-2">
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
                  {verified ? 'Đã kiểm chứng' : 'Xác nhận kiểm chứng'}
                </Button>

                {permissions.canPublishReport ? (
                  <Button
                    variant={published ? 'success' : 'primary'}
                    size="md"
                    hasLeadingIcon
                    disabled={systemConfig.requireHumanVerification && !verified}
                    onClick={async () => {
                      const seal = await signWeeklyReport('Tuần 49 / 2026', {
                        totalInspections,
                        totalPetitions,
                        submittedCount,
                      });
                      setSignatureSeal(seal);
                      setPublished(true);
                      showToast('Đã ký phát hành điện tử Báo cáo Tuần 49/2026.');
                    }}
                  >
                    <Stamp className="w-4 h-4" />
                    {published ? 'Đã ký phát hành' : 'Ký phát hành'}
                  </Button>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-surface-subtle border border-line text-xs font-medium text-ink-muted">
                    <Lock className="w-3.5 h-3.5" />
                    Lãnh đạo ký duyệt
                  </span>
                )}
              </div>
            </div>

            {published && signatureSeal && (
              <div className="rounded-xl bg-success-soft border border-success-border px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="inline-flex items-center gap-2 text-success-ink font-semibold">
                  <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Đã đóng dấu xác thực: {signatureSeal.signedBy} • {signatureSeal.signedAt}</span>
                </div>
                <span className="font-mono text-[11px] text-ink-muted tabular-nums">
                  SHA-256: {signatureSeal.digest.slice(0, 20)}…
                </span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal Báo cáo chi tiết đơn vị: các đầu công việc đang tiến hành & Chức năng Xuất */}
      <OverlayPortal open={Boolean(selectedReport)} onClose={() => setSelectedReport(null)}>
        {selectedReport && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="unit-report-title"
            className="bg-surface rounded-2xl border border-line shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden animate-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="emerald-gradient-surface text-white px-4 py-3.5 sm:px-6 sm:py-4 flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-[11px] text-emerald-100 font-semibold uppercase tracking-wider">
                  <span>{selectedReport.id}</span>
                  <span>•</span>
                  <span>{selectedReport.period}</span>
                </div>
                <h3 id="unit-report-title" className="text-base sm:text-lg font-bold text-white mt-0.5 break-words">
                  {selectedReport.unit}
                </h3>
                <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-emerald-50/90">
                  <span className="inline-flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-200" />
                    Phụ trách: {selectedReport.leaderInCharge || 'Lãnh đạo Phòng 1'}
                  </span>
                  <span className="font-mono text-[11px] text-emerald-100">
                    • {selectedReport.submittedAt}
                  </span>
                </div>
              </div>
              <IconButton
                onClick={() => setSelectedReport(null)}
                aria-label="Đóng báo cáo đơn vị"
                className="text-white/80 hover:text-white hover:bg-white/15 shrink-0"
              >
                <X className="w-4 h-4" />
              </IconButton>
            </div>

            <div className="p-4 sm:p-6 overflow-y-auto space-y-5 flex-1">
              {/* Tóm tắt số liệu đơn vị */}
              <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
                <div className="p-3 sm:p-3.5 rounded-xl bg-brand-soft border border-brand-border">
                  <div className="text-[11px] text-brand-ink font-medium">Cuộc thanh tra</div>
                  <div className="font-mono text-xl sm:text-2xl font-extrabold text-ink tabular-nums mt-0.5">
                    {selectedReport.inspections}
                  </div>
                </div>
                <div className="p-3 sm:p-3.5 rounded-xl bg-surface-subtle border border-line">
                  <div className="text-[11px] text-ink-muted font-medium">Đơn thư xử lý</div>
                  <div className="font-mono text-xl sm:text-2xl font-extrabold text-ink tabular-nums mt-0.5">
                    {selectedReport.petitionsHandled}
                  </div>
                </div>
                <div className="p-3 sm:p-3.5 rounded-xl bg-surface-subtle border border-line">
                  <div className="text-[11px] text-ink-muted font-medium">Đúng hạn</div>
                  <div className="font-mono text-xl sm:text-2xl font-extrabold text-brand-ink tabular-nums mt-0.5">
                    {selectedReport.onTimeRate}
                  </div>
                </div>
              </div>

              {/* Nhận xét trọng tâm */}
              <div className="rounded-xl bg-surface-subtle border border-line p-3.5 text-xs text-ink-secondary leading-relaxed">
                <span className="font-bold text-ink">Tóm tắt báo cáo: </span>
                {selectedReport.highlight}
              </div>

              {/* Danh sách các đầu công việc đang tiến hành */}
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-sm font-bold text-ink">
                    Các đầu công việc đang tiến hành ({selectedReport.ongoingTasks?.length || 0})
                  </h4>
                </div>

                <div className="space-y-2.5">
                  {(selectedReport.ongoingTasks || []).map((task) => {
                    const isOverdue = task.status === 'Quá hạn';
                    return (
                      <div
                        key={task.code}
                        className={`rounded-xl border p-3.5 space-y-2.5 ${
                          isOverdue
                            ? 'bg-danger-soft border-danger-border'
                            : 'bg-surface border-line'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-[11px] font-bold text-brand-ink">
                              {task.code}
                            </span>
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-semibold border ${
                                isOverdue
                                  ? 'bg-danger-soft text-danger-strong border-danger-border'
                                  : 'bg-success-soft text-success-ink border-success-border'
                              }`}
                            >
                              {task.status}
                            </span>
                          </div>
                          <span className="inline-flex items-center gap-1 font-mono text-[11px] text-ink-muted">
                            <CalendarClock className="w-3 h-3 text-ink-muted" />
                            Hạn: {task.deadline}
                          </span>
                        </div>

                        <div className="text-[13px] font-semibold text-ink leading-snug">
                          {task.title}
                        </div>

                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1 text-xs">
                          <div className="inline-flex items-center gap-1.5 text-ink-secondary">
                            <UserCheck className="w-3.5 h-3.5 text-ink-muted shrink-0" />
                            <span className="font-semibold text-ink">{task.officer}</span>
                            <span className="text-ink-muted">• {task.position}</span>
                          </div>

                          <div className="flex items-center gap-2 sm:w-44">
                            <div className="flex-1 h-1.5 bg-surface-muted rounded-full overflow-hidden">
                              <div
                                className={`h-full rounded-full ${
                                  isOverdue ? 'bg-[#B91C1C]' : 'bg-[#0E6E35]'
                                }`}
                                style={{ width: `${task.progress}%` }}
                              />
                            </div>
                            <span className="font-mono text-[11px] font-bold text-ink tabular-nums w-9 text-right">
                              {task.progress}%
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="px-4 py-3 sm:px-6 sm:py-3.5 bg-surface-subtle border-t border-line-subtle flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant="primary"
                  size="sm"
                  hasLeadingIcon
                  onClick={() => handleExportUnitDoc(selectedReport)}
                >
                  <Download className="w-3.5 h-3.5" />
                  Xuất Word (.doc)
                </Button>
                <Button
                  variant="outlined"
                  size="sm"
                  hasLeadingIcon
                  onClick={() => handleExportUnitCsv(selectedReport)}
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  Xuất Excel (.csv)
                </Button>
              </div>

              <Button variant="outlined" size="sm" onClick={() => setSelectedReport(null)}>
                Đóng
              </Button>
            </div>
          </div>
        )}
      </OverlayPortal>
    </div>
  );
}
