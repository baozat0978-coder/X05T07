import React, { useState } from 'react';
import { Plus, X, AlertCircle } from 'lucide-react';
import { UNIT_OPTIONS, OFFICER_OPTIONS, SUPERVISOR_OPTIONS } from '../../data/mockData';
import { parseViDate, formatDateTime, formatViDate } from '../../utils/date';
import { Button, IconButton } from '../ui/Button';
import { OverlayPortal } from '../ui/OverlayPortal';
import { FileUploadZone, detectFileType, formatFileSize } from '../ui/FileUploadZone';

const inputCls =
  'w-full h-9 px-3 text-[13px] bg-surface border border-line rounded-lg text-ink placeholder:text-ink-muted focus:outline-none focus:ring-2 focus:ring-[#0E6E35]/20 focus:border-[#0E6E35] transition';

/**
 * Self-contained modal form for creating a new bulletin task.
 * Keeps keystroke state isolated from the 3 Kanban columns.
 */
export default function CreateTaskModal({
  open,
  onClose,
  nextId,
  onCreate,
  registerBlobUrl,
}) {
  const defaultDeadline = (() => {
    const d = new Date();
    d.setDate(d.getDate() + 5);
    return formatViDate(d);
  })();
  const todayStr = formatViDate(new Date());

  const [formTitle, setFormTitle] = useState('');
  const [formContent, setFormContent] = useState('');
  const [formPriority, setFormPriority] = useState('Quan trọng');
  const [formStatus, setFormStatus] = useState('Chưa xử lý');
  const [formLeadUnit, setFormLeadUnit] = useState(UNIT_OPTIONS[0]);
  const [formAssignee, setFormAssignee] = useState(OFFICER_OPTIONS[0].name);
  const [formAssigneePosition, setFormAssigneePosition] = useState(OFFICER_OPTIONS[0].position);
  const [formSupervisorIdx, setFormSupervisorIdx] = useState(0);
  const [formCoordinating, setFormCoordinating] = useState('Phòng 2, Tổ Thư ký');
  const [formDeadline, setFormDeadline] = useState(defaultDeadline);
  const [formDocCode, setFormDocCode] = useState('');
  const [formDocDate, setFormDocDate] = useState(todayStr);
  const [formDocIssuer, setFormDocIssuer] = useState('Thanh tra Bộ (Phòng 1)');
  const [formDocAbstract, setFormDocAbstract] = useState('');
  const [formUploadedFile, setFormUploadedFile] = useState(null);
  const [formAttachmentName, setFormAttachmentName] = useState('');
  const [formError, setFormError] = useState('');

  const handleSelectAttachment = (file) => {
    setFormUploadedFile(file);
    if (file) {
      setFormAttachmentName(file.name);
    }
  };

  const handleAssigneeChange = (officerName) => {
    setFormAssignee(officerName);
    const match = OFFICER_OPTIONS.find((o) => o.name === officerName);
    if (match) {
      setFormAssigneePosition(match.position);
    }
  };

  const handleClose = () => {
    setFormError('');
    onClose();
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formTitle.trim() || !formDocCode.trim() || !formDocAbstract.trim()) {
      setFormError('Vui lòng nhập Tiêu đề, Số ký hiệu văn bản và Trích yếu.');
      return;
    }
    if (!parseViDate(formDeadline)) {
      setFormError('Hạn hoàn thành chưa hợp lệ. Vui lòng nhập đúng định dạng DD/MM/YYYY.');
      return;
    }
    if (formDocDate.trim() && !parseViDate(formDocDate)) {
      setFormError('Ngày ban hành chưa hợp lệ. Vui lòng nhập đúng định dạng DD/MM/YYYY.');
      return;
    }

    const attachName =
      formAttachmentName.trim() ||
      `${formDocCode.trim().replace(/[^a-zA-Z0-9_-]/g, '_')}.pdf`;

    const attachFileUrl = formUploadedFile ? URL.createObjectURL(formUploadedFile) : null;
    if (attachFileUrl && registerBlobUrl) registerBlobUrl(attachFileUrl);

    const attachType = formUploadedFile
      ? detectFileType(formUploadedFile.name)
      : detectFileType(attachName);
    const attachSize = formUploadedFile ? formatFileSize(formUploadedFile.size) : '350 KB';
    const chosenSupervisor = SUPERVISOR_OPTIONS[formSupervisorIdx] || SUPERVISOR_OPTIONS[0];

    onCreate({
      id: nextId,
      title: formTitle.trim(),
      content:
        formContent.trim() ||
        'Thực hiện theo nội dung văn bản đính kèm và báo cáo kết quả về Phòng 1.',
      priority: formPriority,
      status: formStatus,
      createdAt: formatDateTime(),
      deadline: formDeadline.trim(),
      leadUnit: formLeadUnit,
      assignee: formAssignee,
      assigneePosition: formAssigneePosition.trim() || 'Cán bộ Phòng 1',
      supervisor: chosenSupervisor.name,
      supervisorRole: chosenSupervisor.role,
      coordinatingUnits: formCoordinating.trim() || 'Các phòng liên quan',
      document: {
        code: formDocCode.trim(),
        issueDate: formDocDate.trim() || todayStr,
        issuer: formDocIssuer.trim() || 'Thanh tra Bộ (Phòng 1)',
        abstract: formDocAbstract.trim(),
        summary: formContent.trim() || formDocAbstract.trim(),
        attachments: [
          { name: attachName, size: attachSize, type: attachType, fileUrl: attachFileUrl },
        ],
      },
    });

    setFormTitle('');
    setFormContent('');
    setFormDocCode('');
    setFormDocAbstract('');
    setFormUploadedFile(null);
    setFormAttachmentName('');
    setFormError('');
    onClose();
  };

  return (
    <OverlayPortal open={open} onClose={handleClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-task-title"
        className="bg-surface rounded-xl border border-line shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden animate-modal"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 py-3.5 sm:px-6 sm:py-4 border-b border-line-subtle flex items-center justify-between gap-3">
          <h3 id="create-task-title" className="text-sm sm:text-base font-bold text-ink">
            Giao việc / Đăng thông báo
          </h3>
          <IconButton
            onClick={handleClose}
            aria-label="Đóng"
            className="text-ink-muted hover:text-ink shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </IconButton>
        </div>

        <form onSubmit={handleSubmit} className="p-4 sm:p-6 overflow-y-auto space-y-5">
          {formError && (
            <div
              role="alert"
              className="p-3 rounded-lg bg-danger-soft border border-danger-border text-xs text-danger-strong flex items-center gap-2 font-medium"
            >
              <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{formError}</span>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            <div className="md:col-span-2">
              <label htmlFor="task-title" className="block text-xs font-medium text-ink-secondary mb-1">
                Tiêu đề công việc *
              </label>
              <input
                id="task-title"
                type="text"
                value={formTitle}
                onChange={(e) => setFormTitle(e.target.value)}
                placeholder="VD: Rà soát tiến độ giải quyết kiến nghị tồn đọng..."
                className={inputCls}
              />
            </div>

            <div className="md:col-span-2">
              <label htmlFor="task-content" className="block text-xs font-medium text-ink-secondary mb-1">
                Yêu cầu thực hiện
              </label>
              <textarea
                id="task-content"
                rows={2}
                value={formContent}
                onChange={(e) => setFormContent(e.target.value)}
                placeholder="Mô tả ngắn yêu cầu và mốc báo cáo..."
                className="w-full px-3 py-2 text-[13px] bg-surface border border-line rounded-lg text-ink placeholder:text-ink-muted focus:outline-none focus:ring-2 focus:ring-[#0E6E35]/20 focus:border-[#0E6E35]"
              />
            </div>

            <div>
              <label htmlFor="task-priority" className="block text-xs font-medium text-ink-secondary mb-1">
                Mức độ
              </label>
              <select
                id="task-priority"
                value={formPriority}
                onChange={(e) => setFormPriority(e.target.value)}
                className={inputCls}
              >
                <option value="Khẩn">Khẩn</option>
                <option value="Quan trọng">Quan trọng</option>
                <option value="Định kỳ">Định kỳ</option>
              </select>
            </div>

            <div>
              <label htmlFor="task-status" className="block text-xs font-medium text-ink-secondary mb-1">
                Trạng thái
              </label>
              <select
                id="task-status"
                value={formStatus}
                onChange={(e) => setFormStatus(e.target.value)}
                className={inputCls}
              >
                <option value="Chưa xử lý">Chưa xử lý</option>
                <option value="Đang thực hiện">Đang thực hiện</option>
                <option value="Hoàn thành">Hoàn thành</option>
              </select>
            </div>

            <div>
              <label htmlFor="task-unit" className="block text-xs font-medium text-ink-secondary mb-1">
                Đơn vị chủ trì
              </label>
              <select
                id="task-unit"
                value={formLeadUnit}
                onChange={(e) => setFormLeadUnit(e.target.value)}
                className={inputCls}
              >
                {UNIT_OPTIONS.map((u) => (
                  <option key={u} value={u}>{u}</option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="task-assignee" className="block text-xs font-medium text-ink-secondary mb-1">
                Cán bộ thực hiện
              </label>
              <select
                id="task-assignee"
                value={formAssignee}
                onChange={(e) => handleAssigneeChange(e.target.value)}
                className={inputCls}
              >
                {OFFICER_OPTIONS.map((o) => (
                  <option key={o.name} value={o.name}>{o.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="task-position" className="block text-xs font-medium text-ink-secondary mb-1">
                Chức vụ cán bộ
              </label>
              <input
                id="task-position"
                type="text"
                value={formAssigneePosition}
                onChange={(e) => setFormAssigneePosition(e.target.value)}
                className={inputCls}
              />
            </div>

            <div>
              <label htmlFor="task-supervisor" className="block text-xs font-medium text-ink-secondary mb-1">
                Lãnh đạo phụ trách (Trưởng / Phó phòng)
              </label>
              <select
                id="task-supervisor"
                value={formSupervisorIdx}
                onChange={(e) => setFormSupervisorIdx(Number(e.target.value))}
                className={inputCls}
              >
                {SUPERVISOR_OPTIONS.map((s, idx) => (
                  <option key={s.name} value={idx}>
                    {s.role}: {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="task-coord" className="block text-xs font-medium text-ink-secondary mb-1">
                Đơn vị phối hợp
              </label>
              <input
                id="task-coord"
                type="text"
                value={formCoordinating}
                onChange={(e) => setFormCoordinating(e.target.value)}
                className={inputCls}
              />
            </div>

            <div>
              <label htmlFor="task-deadline" className="block text-xs font-medium text-ink-secondary mb-1">
                Hạn hoàn thành (DD/MM/YYYY)
              </label>
              <input
                id="task-deadline"
                type="text"
                value={formDeadline}
                onChange={(e) => setFormDeadline(e.target.value)}
                className={`${inputCls} font-mono`}
              />
            </div>
          </div>

          <div className="pt-3 border-t border-line-subtle grid grid-cols-1 md:grid-cols-3 gap-3.5">
            <div>
              <label htmlFor="task-doc-code" className="block text-xs font-medium text-ink-secondary mb-1">
                Số văn bản *
              </label>
              <input
                id="task-doc-code"
                type="text"
                value={formDocCode}
                onChange={(e) => setFormDocCode(e.target.value)}
                placeholder="CV số 132/X05-P1"
                className={inputCls}
              />
            </div>
            <div>
              <label htmlFor="task-doc-date" className="block text-xs font-medium text-ink-secondary mb-1">
                Ngày ban hành
              </label>
              <input
                id="task-doc-date"
                type="text"
                value={formDocDate}
                onChange={(e) => setFormDocDate(e.target.value)}
                className={`${inputCls} font-mono`}
              />
            </div>
            <div>
              <label htmlFor="task-doc-issuer" className="block text-xs font-medium text-ink-secondary mb-1">
                Cơ quan
              </label>
              <input
                id="task-doc-issuer"
                type="text"
                value={formDocIssuer}
                onChange={(e) => setFormDocIssuer(e.target.value)}
                className={inputCls}
              />
            </div>
            <div className="md:col-span-3">
              <label htmlFor="task-doc-abstract" className="block text-xs font-medium text-ink-secondary mb-1">
                Trích yếu văn bản *
              </label>
              <input
                id="task-doc-abstract"
                type="text"
                value={formDocAbstract}
                onChange={(e) => setFormDocAbstract(e.target.value)}
                placeholder="V/v đôn đốc tổng hợp số liệu..."
                className={inputCls}
              />
            </div>
            <div className="md:col-span-3">
              <span className="block text-xs font-medium text-ink-secondary mb-1.5">
                Tải tệp đính kèm lên
              </span>
              <FileUploadZone file={formUploadedFile} onFileChange={handleSelectAttachment} />
            </div>
            <div className="md:col-span-3">
              <label htmlFor="task-attach-name" className="block text-xs font-medium text-ink-secondary mb-1">
                Tên tệp hiển thị
              </label>
              <input
                id="task-attach-name"
                type="text"
                value={formAttachmentName}
                onChange={(e) => setFormAttachmentName(e.target.value)}
                placeholder="CV_132.pdf"
                className={inputCls}
              />
            </div>
          </div>

          <div className="pt-4 border-t border-line-subtle flex flex-wrap justify-end gap-2">
            <Button variant="outlined" size="md" onClick={handleClose}>
              Hủy
            </Button>
            <Button type="submit" variant="primary" size="md" hasLeadingIcon>
              <Plus className="w-4 h-4" aria-hidden="true" />
              Đăng lên Bảng tin
            </Button>
          </div>
        </form>
      </div>
    </OverlayPortal>
  );
}
