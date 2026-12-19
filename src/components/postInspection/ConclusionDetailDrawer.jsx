import React, { useState, useEffect } from 'react';
import {
  X,
  BellRing,
  CheckCircle2,
  CalendarPlus,
  FileText,
  History,
  Send,
  Paperclip,
  AlertCircle,
} from 'lucide-react';
import { formatDateTime, parseViDate, formatViDate } from '../../utils/date';
import { Button, IconButton } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { OverlayPortal } from '../ui/OverlayPortal';
import { FileUploadZone, formatFileSize, detectFileType } from '../ui/FileUploadZone';

/**
 * Slide-over detail drawer for a post-inspection conclusion:
 * progress adjustment, evidence upload, reminder dispatch, deadline extension with reason, and audit history.
 */
export default function ConclusionDetailDrawer({
  conclusion,
  onClose,
  onUpdate,
  permissions,
  currentUser,
  addLog,
  registerBlobUrl,
}) {
  const [progress, setProgress] = useState(0);
  const [noteText, setNoteText] = useState('');
  const [evidenceFile, setEvidenceFile] = useState(null);
  const [extendDate, setExtendDate] = useState('');
  const [extendReason, setExtendReason] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (conclusion) {
      setProgress(conclusion.progress ?? 0);
      setNoteText('');
      setEvidenceFile(null);
      const next = new Date();
      next.setDate(next.getDate() + 7);
      setExtendDate(formatViDate(next));
      setExtendReason('');
      setErrorMsg('');
    }
  }, [conclusion]);

  if (!conclusion) return null;

  const history = conclusion.history || [];
  const evidences = conclusion.evidences || [];

  const appendEvent = (action, extraPatch = {}) => {
    const event = {
      id: `EV-${Date.now()}`,
      time: formatDateTime(),
      actor: currentUser?.fullName || 'Cán bộ Phòng 1',
      action,
    };
    onUpdate(conclusion.id, {
      ...extraPatch,
      history: [event, ...history],
    });
  };

  const handleSaveProgress = () => {
    const status =
      progress >= 100 && permissions.canCompleteConclusion
        ? 'Đã hoàn thành'
        : conclusion.status;
    appendEvent(`Cập nhật tiến độ thực hiện lên ${progress}%`, {
      progress,
      status,
      daysLeft: status === 'Đã hoàn thành' ? 0 : conclusion.daysLeft,
    });
    addLog(`Cập nhật tiến độ ${conclusion.id} (${conclusion.targetUnit}) → ${progress}%`);
  };

  const handleSendNoteOrReminder = () => {
    const text = noteText.trim();
    if (!text) {
      setErrorMsg('Vui lòng nhập nội dung đôn đốc hoặc ghi chú thẩm định.');
      return;
    }
    setErrorMsg('');
    appendEvent(`Đôn đốc / Ghi chú: ${text}`);
    addLog(`Gửi đôn đốc/ghi chú ${conclusion.id}: ${text}`);
    setNoteText('');
  };

  const handleUploadEvidence = () => {
    if (!evidenceFile) return;
    const url = URL.createObjectURL(evidenceFile);
    registerBlobUrl?.(url);
    const meta = {
      id: `MF-${Date.now()}`,
      name: evidenceFile.name,
      type: detectFileType(evidenceFile.name),
      size: formatFileSize(evidenceFile.size),
      uploadedAt: formatDateTime(),
      uploadedBy: currentUser?.fullName || 'Cán bộ Phòng 1',
    };
    appendEvent(`Đính kèm minh chứng: ${meta.name} (${meta.size})`, {
      evidences: [meta, ...evidences],
      evidence: `Đã đính kèm ${evidences.length + 1} minh chứng (${meta.name})`,
    });
    addLog(`Tải minh chứng "${meta.name}" cho kết luận ${conclusion.id}`);
    setEvidenceFile(null);
  };

  const handleExtendDeadline = (e) => {
    e.preventDefault();
    if (!parseViDate(extendDate)) {
      setErrorMsg('Ngày gia hạn không đúng định dạng DD/MM/YYYY.');
      return;
    }
    if (!extendReason.trim()) {
      setErrorMsg('Vui lòng nhập lý do gia hạn trước khi lưu.');
      return;
    }
    setErrorMsg('');
    appendEvent(`Gia hạn đến ${extendDate.trim()} — Lý do: ${extendReason.trim()}`, {
      deadline: extendDate.trim(),
      status: conclusion.status === 'Quá hạn' ? 'Sắp đến hạn' : conclusion.status,
      daysLeft: 7,
    });
    addLog(`Gia hạn kết luận ${conclusion.id} đến ${extendDate.trim()}`);
    setExtendReason('');
  };

  const statusTone =
    conclusion.status === 'Quá hạn'
      ? 'danger'
      : conclusion.status === 'Sắp đến hạn'
      ? 'warning'
      : 'success';

  return (
    <OverlayPortal open={Boolean(conclusion)} onClose={onClose} align="right">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="conclusion-drawer-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-xl bg-surface h-[100dvh] shadow-2xl border-l border-line flex flex-col animate-drawer overflow-hidden"
      >
        {/* Header */}
        <div className="emerald-gradient-surface text-white px-5 py-4 flex items-start justify-between gap-3 shrink-0">
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs text-gold-light font-semibold">
                {conclusion.id}
              </span>
              <Badge tone="command">{conclusion.status}</Badge>
            </div>
            <h3 id="conclusion-drawer-title" className="text-base font-bold text-white leading-snug">
              {conclusion.targetUnit}
            </h3>
            <p className="text-xs text-emerald-100/85 font-mono">
              {conclusion.docNo.replace(' (Mô phỏng)', '')} • Hạn {conclusion.deadline}
            </p>
          </div>
          <IconButton
            onClick={onClose}
            aria-label="Đóng ngăn chi tiết kết luận"
            className="text-white/80 hover:text-white hover:bg-white/15 shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </IconButton>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          <div className="rounded-xl bg-surface-subtle border border-line p-4 space-y-1.5">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
              Nội dung kiến nghị
            </div>
            <p className="text-sm font-semibold text-ink leading-relaxed">
              {conclusion.recommendation}
            </p>
            <div className="pt-1 flex items-center gap-2 text-xs text-ink-secondary">
              <Badge tone={statusTone}>{conclusion.status}</Badge>
              <span>Minh chứng hiện tại: {conclusion.evidence}</span>
            </div>
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="rounded-xl bg-danger-soft border border-danger-border p-3 text-xs text-danger-strong flex items-center gap-2 font-medium"
            >
              <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Tiến độ */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <label htmlFor="conclusion-progress" className="text-xs font-bold text-ink">
                Cập nhật tiến độ thực hiện
              </label>
              <span className="font-mono text-sm font-bold text-brand-ink tabular-nums">
                {progress}%
              </span>
            </div>
            <input
              id="conclusion-progress"
              type="range"
              min={0}
              max={100}
              step={5}
              value={progress}
              onChange={(e) => setProgress(Number(e.target.value))}
              className="w-full accent-[#0E6E35] cursor-pointer"
            />
            <div className="flex justify-end">
              <Button size="sm" variant="primary" hasLeadingIcon onClick={handleSaveProgress}>
                <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                Lưu tiến độ
              </Button>
            </div>
          </div>

          {/* Gửi đôn đốc / ghi chú thẩm định */}
          <div className="pt-4 border-t border-line-subtle space-y-2.5">
            <label htmlFor="conclusion-note" className="text-xs font-bold text-ink flex items-center gap-1.5">
              <BellRing className="w-3.5 h-3.5 text-warning" aria-hidden="true" />
              Gửi đôn đốc / Ghi chú thẩm định
            </label>
            <textarea
              id="conclusion-note"
              rows={2}
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
              placeholder="VD: Yêu cầu báo cáo bổ sung biên bản nghiệm thu trước 16:00 thứ Sáu..."
              className="w-full px-3 py-2 text-xs bg-surface border border-line-strong rounded-xl text-ink placeholder:text-ink-muted focus:outline-none focus:ring-2 focus:ring-brand/25 focus:border-brand"
            />
            <div className="flex justify-end">
              <Button
                size="sm"
                variant="warning-outlined"
                hasLeadingIcon
                onClick={handleSendNoteOrReminder}
              >
                <Send className="w-3.5 h-3.5" aria-hidden="true" />
                Ghi nhận đôn đốc
              </Button>
            </div>
          </div>

          {/* Đính kèm minh chứng */}
          <div className="pt-4 border-t border-line-subtle space-y-3">
            <div className="text-xs font-bold text-ink flex items-center gap-1.5">
              <Paperclip className="w-3.5 h-3.5 text-brand-ink" aria-hidden="true" />
              Hồ sơ minh chứng khắc phục ({evidences.length})
            </div>
            <FileUploadZone
              file={evidenceFile}
              onFileChange={setEvidenceFile}
              hint="Biên bản, quyết định, báo cáo khắc phục (PDF, DOCX, ảnh)"
            />
            {evidenceFile && (
              <div className="flex justify-end">
                <Button size="sm" variant="primary" onClick={handleUploadEvidence}>
                  Lưu minh chứng
                </Button>
              </div>
            )}
            {evidences.length > 0 && (
              <ul className="space-y-2">
                {evidences.map((ev) => (
                  <li
                    key={ev.id}
                    className="rounded-lg bg-surface-subtle border border-line px-3 py-2 flex items-center justify-between gap-2 text-xs"
                  >
                    <span className="inline-flex items-center gap-2 min-w-0">
                      <FileText className="w-3.5 h-3.5 text-brand-ink shrink-0" aria-hidden="true" />
                      <span className="font-medium text-ink truncate">{ev.name}</span>
                    </span>
                    <span className="font-mono text-[10.5px] text-ink-muted shrink-0">
                      {ev.type} • {ev.size}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Gia hạn có lý do */}
          <form onSubmit={handleExtendDeadline} className="pt-4 border-t border-line-subtle space-y-2.5">
            <div className="text-xs font-bold text-ink flex items-center gap-1.5">
              <CalendarPlus className="w-3.5 h-3.5 text-brand-ink" aria-hidden="true" />
              Gia hạn thời hạn thực hiện
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <input
                type="text"
                aria-label="Hạn mới (DD/MM/YYYY)"
                value={extendDate}
                onChange={(e) => setExtendDate(e.target.value)}
                placeholder="DD/MM/YYYY"
                className="h-9 px-3 text-xs font-mono bg-surface border border-line-strong rounded-lg text-ink"
              />
              <input
                type="text"
                aria-label="Lý do gia hạn"
                value={extendReason}
                onChange={(e) => setExtendReason(e.target.value)}
                placeholder="Lý do gia hạn bắt buộc..."
                className="sm:col-span-2 h-9 px-3 text-xs bg-surface border border-line-strong rounded-lg text-ink"
              />
            </div>
            <div className="flex justify-end">
              <Button type="submit" size="sm" variant="outlined">
                Xác nhận gia hạn
              </Button>
            </div>
          </form>

          {/* Lịch sử xử lý */}
          <div className="pt-4 border-t border-line-subtle space-y-3">
            <div className="text-xs font-bold text-ink flex items-center gap-1.5">
              <History className="w-3.5 h-3.5 text-ink-secondary" aria-hidden="true" />
              Lịch sử đôn đốc &amp; cập nhật ({history.length})
            </div>
            {history.length === 0 ? (
              <p className="text-xs text-ink-muted italic">
                Chưa có sự kiện nào được ghi nhận trong phiên này.
              </p>
            ) : (
              <ol className="relative pl-4 space-y-3 before:content-[''] before:absolute before:left-[4px] before:top-1.5 before:bottom-1.5 before:w-px before:bg-line">
                {history.map((h) => (
                  <li key={h.id} className="relative text-xs">
                    <span
                      className="absolute -left-[16px] top-1.5 w-2 h-2 rounded-full bg-surface border-2 border-brand"
                      aria-hidden="true"
                    />
                    <div className="font-medium text-ink">{h.action}</div>
                    <div className="text-[11px] text-ink-muted font-mono mt-0.5">
                      {h.actor} • {h.time}
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 bg-surface-subtle border-t border-line flex justify-end shrink-0">
          <Button variant="outlined" size="md" onClick={onClose}>
            Đóng ngăn chi tiết
          </Button>
        </div>
      </div>
    </OverlayPortal>
  );
}
